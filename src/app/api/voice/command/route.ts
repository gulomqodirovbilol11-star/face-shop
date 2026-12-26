import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@/lib/repo";
import { apiError, handleApiError } from "@/lib/api-response";
import {
  buildCatalogPromptSummary,
  parseVoiceCommandFallback,
  sanitizeVoiceResult,
  voiceTextRequestSchema,
} from "@/lib/voice-intent";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_AUDIO_MIME = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/aac",
]);

function normalizeAudioMime(rawMime: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase() || "";
  if (ALLOWED_AUDIO_MIME.has(base)) return base;
  return "audio/webm";
}

function buildSystemInstruction(
  catalogSummary: string,
  awaitingOrderConfirm: boolean
): string {
  return `Siz FACE SHOP online texnika do'konining ovozli yordamchisisiz.
Foydalanuvchi o'zbek, rus yoki ingliz tilida gapirishi mumkin.

Katalogdagi MAVJUD mahsulotlar (faqat shu slug'lardan foydalaning):
${catalogSummary}

Joriy holat: awaitingOrderConfirm = ${awaitingOrderConfirm ? "true" : "false"}.

Qat'iy qoidalar:
1. Audio yoki matndan foydalanuvchi nima deganini "transcript" ga yozing.
2. "actions" ro'yxatini faqat quyidagi turlardan tuzing:
   - { "type": "add_to_cart", "productSlug": "<slug>", "quantity": <1..20> }
   - { "type": "remove_from_cart", "productSlug": "<slug>" }
   - { "type": "toggle_favorite", "productSlug": "<slug>" }
   - { "type": "select_product", "productSlug": "<slug>" }
   - { "type": "search_products", "query": "<matn>" }
   - { "type": "open_cart" }
   - { "type": "open_favorites" }
   - { "type": "open_profile" }
   - { "type": "open_home" }
   - { "type": "open_entry_modal" }
   - { "type": "prompt_checkout_confirm" }
   - { "type": "confirm_checkout" }
   - { "type": "cancel_checkout" }
   - { "type": "clear_cart" }
3. XAVFSIZLIK QOIDASI:
   - Agar foydalanuvchi "airbuds ni korzinaga qo'shib buyurtma qil" kabi ilk buyruq bersa, HECH QACHON "confirm_checkout" qaytarmang!
   - Uning o'rniga: add_to_cart -> open_cart -> prompt_checkout_confirm qaytaring.
   - "confirm_checkout" FAQAT awaitingOrderConfirm = true bo'lganda va foydalanuvchi aniq "ha", "tasdiqlayman", "yes" deganda qaytarilsin.
   - Inkor gaplarda ("buyurtma qilma") prompt_checkout_confirm qaytarmang!
4. "replyUz" da foydalanuvchiga o'qib beriladigan qisqa, muloyim o'zbekcha javob yozing (1-2 gap).
5. Javobni FAQAT toza JSON ko'rinishida qaytaring: {"transcript": string, "actions": [], "replyUz": string}`;
}

async function callGemini(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  text?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<unknown | null> {
  const parts: Array<Record<string, unknown>> = [];
  if (params.audioBase64 && params.audioMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.audioMimeType,
        data: params.audioBase64,
      },
    });
    parts.push({
      text: "Ushbu audioni eshitib, transcript, actions va replyUz JSON qaytaring.",
    });
  } else if (params.text) {
    parts.push({
      text: `Foydalanuvchi buyrug'i: "${params.text}". Transcript, actions va replyUz JSON qaytaring.`,
    });
  } else {
    return null;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": params.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: params.systemPrompt }],
      },
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    console.warn("[VOICE/COMMAND] Gemini HTTP error:", response.status);
    return null;
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    console.warn("[VOICE/COMMAND] Invalid JSON from Gemini");
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const products = await listProducts();
    const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

    // Mode 1: Audio multipart upload (Gemini 2-in-1 STT + Intent)
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const audio = form.get("audio");
      const awaitingOrderConfirm = form.get("awaitingOrderConfirm") === "true";

      if (!(audio instanceof Blob)) {
        return apiError("Audio fayl yuborilmadi", 400, "MISSING_AUDIO");
      }
      if (audio.size === 0) {
        return apiError("Audio fayl bo'sh", 400, "EMPTY_AUDIO");
      }
      if (audio.size > MAX_AUDIO_BYTES) {
        return apiError("Audio juda katta (maksimum 4 MB)", 413, "AUDIO_TOO_LARGE");
      }

      if (!apiKey) {
        return NextResponse.json({
          fallbackRequired: true,
          reason: "NO_API_KEY",
        });
      }

      const arrayBuf = await audio.arrayBuffer();
      const base64 = Buffer.from(arrayBuf).toString("base64");
      const mimeType = normalizeAudioMime(audio.type);
      const systemPrompt = buildSystemInstruction(
        buildCatalogPromptSummary(products),
        awaitingOrderConfirm
      );

      const rawJson = await callGemini({
        apiKey,
        model,
        systemPrompt,
        audioBase64: base64,
        audioMimeType: mimeType,
      });

      const sanitized = rawJson ? sanitizeVoiceResult(rawJson, products, "gemini") : null;
      if (!sanitized) {
        return NextResponse.json({
          fallbackRequired: true,
          reason: "GEMINI_UNAVAILABLE",
        });
      }

      // Security double-check: never allow confirm_checkout when not awaiting confirmation
      if (!awaitingOrderConfirm) {
        sanitized.actions = sanitized.actions.filter((a) => a.type !== "confirm_checkout");
      }

      return NextResponse.json(sanitized);
    }

    // Mode 2: Text intent parsing (used after browser SpeechRecognition or quick test input)
    const body = await request.json();
    const { text, awaitingOrderConfirm } = voiceTextRequestSchema.parse(body);

    if (apiKey) {
      const systemPrompt = buildSystemInstruction(
        buildCatalogPromptSummary(products),
        awaitingOrderConfirm
      );
      const rawJson = await callGemini({
        apiKey,
        model,
        systemPrompt,
        text,
      });
      const sanitized = rawJson ? sanitizeVoiceResult(rawJson, products, "gemini") : null;
      if (sanitized) {
        if (!awaitingOrderConfirm) {
          sanitized.actions = sanitized.actions.filter((a) => a.type !== "confirm_checkout");
        }
        return NextResponse.json(sanitized);
      }
    }

    const fallback = parseVoiceCommandFallback(text, products, { awaitingOrderConfirm });
    return NextResponse.json(fallback);
  } catch (err) {
    return handleApiError(err);
  }
}
