import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { pcm16ToWav, voiceTtsRequestSchema } from "@/lib/voice-intent";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = voiceTtsRequestSchema.parse(body);

    const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
    if (!apiKey) {
      return NextResponse.json(
        { fallbackRequired: true, reason: "NO_API_KEY" },
        { headers: { "X-Voice-Fallback": "true" } }
      );
    }

    const model = process.env.GEMINI_TTS_MODEL?.trim() || "gemini-2.5-flash-preview-tts";
    const voiceName = process.env.GEMINI_TTS_VOICE?.trim() || "Kore";

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Quyidagi o'zbekcha matnni tabiiy va aniq o'qib bering:\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      console.warn("[VOICE/TTS] Gemini TTS HTTP error:", response.status);
      return NextResponse.json(
        { fallbackRequired: true, reason: "TTS_UNAVAILABLE" },
        { headers: { "X-Voice-Fallback": "true" } }
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) {
      return NextResponse.json(
        { fallbackRequired: true, reason: "EMPTY_TTS_AUDIO" },
        { headers: { "X-Voice-Fallback": "true" } }
      );
    }

    const rawBytes = Buffer.from(inline.data, "base64");
    const mime = (inline.mimeType || "").toLowerCase();

    let outputBytes: Uint8Array = rawBytes;
    let outputContentType = mime || "audio/wav";

    if (mime.includes("pcm") || mime.includes("l16")) {
      const rateMatch = mime.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
      outputBytes = pcm16ToWav(rawBytes, sampleRate, 1);
      outputContentType = "audio/wav";
    }

    return new NextResponse(Buffer.from(outputBytes), {
      status: 200,
      headers: {
        "Content-Type": outputContentType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
