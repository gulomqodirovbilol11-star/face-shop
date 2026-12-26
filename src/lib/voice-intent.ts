import { z } from "zod";
import type { ProductDTO } from "@/types/shop";

export const voiceActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("add_to_cart"),
    productSlug: z.string().min(1),
    quantity: z.number().int().min(1).max(20).default(1),
  }),
  z.object({
    type: z.literal("remove_from_cart"),
    productSlug: z.string().min(1),
  }),
  z.object({
    type: z.literal("toggle_favorite"),
    productSlug: z.string().min(1),
  }),
  z.object({
    type: z.literal("select_product"),
    productSlug: z.string().min(1),
  }),
  z.object({
    type: z.literal("search_products"),
    query: z.string().min(1).max(80),
  }),
  z.object({ type: z.literal("open_cart") }),
  z.object({ type: z.literal("open_favorites") }),
  z.object({ type: z.literal("open_profile") }),
  z.object({ type: z.literal("open_home") }),
  z.object({ type: z.literal("open_entry_modal") }),
  z.object({ type: z.literal("prompt_checkout_confirm") }),
  z.object({ type: z.literal("confirm_checkout") }),
  z.object({ type: z.literal("cancel_checkout") }),
  z.object({ type: z.literal("clear_cart") }),
]);

export type VoiceAction = z.infer<typeof voiceActionSchema>;

export const voiceCommandPayloadSchema = z.object({
  transcript: z.string().max(500),
  actions: z.array(voiceActionSchema).max(6),
  replyUz: z.string().max(400),
});

export const voiceCommandResponseSchema = voiceCommandPayloadSchema.extend({
  source: z.enum(["gemini", "fallback"]),
});

export type VoiceCommandResponse = z.infer<typeof voiceCommandResponseSchema>;

export const voiceTextRequestSchema = z.object({
  text: z.string().trim().min(1, "Buyruq matni bo'sh bo'lmasin").max(500),
  awaitingOrderConfirm: z.boolean().optional().default(false),
});

export const voiceTtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(400),
});

const UZ_NUMBER_WORDS: Record<string, number> = {
  bir: 1,
  bitta: 1,
  one: 1,
  один: 1,
  одна: 1,
  ikki: 2,
  ikkita: 2,
  two: 2,
  два: 2,
  две: 2,
  uch: 3,
  uchta: 3,
  three: 3,
  три: 3,
  tort: 4,
  tortta: 4,
  four: 4,
  четыре: 4,
  besh: 5,
  beshta: 5,
  five: 5,
  пять: 5,
};

const PRODUCT_ALIAS_KEYWORDS: Array<{ slugHint: string; aliases: string[] }> = [
  {
    slugHint: "airbuds",
    aliases: ["airbud", "airbuds", "ayrbads", "erbuds", "earbud", "earbuds", "tws", "airpod", "airpods", "эйрбадс", "аирподс", "neo"],
  },
  {
    slugHint: "studio-quloqchin",
    aliases: ["studio", "anc", "naushnik", "наушник", "headphone", "headphones", "quloqchin", "quloqchinlar"],
  },
  {
    slugHint: "mikrofon",
    aliases: ["mikrofon", "mic", "microphone", "микрофон", "pulse"],
  },
  {
    slugHint: "klaviatura",
    aliases: ["klaviatura", "keyboard", "клавиатур", "mexanik", "apex", "rgb"],
  },
  {
    slugHint: "sichqoncha",
    aliases: ["sichqoncha", "mishka", "mouse", "мыш", "ultralight"],
  },
  {
    slugHint: "monitor",
    aliases: ["monitor", "монитор", "ekran", "display"],
  },
  {
    slugHint: "kamera",
    aliases: ["kamera", "webcam", "veb", "камера"],
  },
  {
    slugHint: "ssd",
    aliases: ["ssd", "xotira", "disk", "ссд", "диск"],
  },
  {
    slugHint: "power",
    aliases: ["powerbank", "power", "poverbank", "zaryadka", "quvvatlagich", "повербанк"],
  },
  {
    slugHint: "kabel",
    aliases: ["kabel", "cable", "sim", "кабель"],
  },
  {
    slugHint: "soat",
    aliases: ["soat", "watch", "smartwatch", "часы"],
  },
];

export function normalizeUzText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[‘’`ʻʼ']/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function matchProductFromText(
  normalizedText: string,
  products: ProductDTO[]
): ProductDTO | null {
  if (!normalizedText || products.length === 0) return null;
  const tokens = normalizedText.split(" ").filter((t) => t.length >= 2);

  let best: { product: ProductDTO; score: number } | null = null;

  for (const product of products) {
    const slugNorm = normalizeUzText(product.slug.replace(/-/g, " "));
    const nameNorm = normalizeUzText(product.name);
    const catNorm = normalizeUzText(product.category);
    const nameTokens = nameNorm.split(" ").filter((t) => t.length >= 2);
    const slugTokens = slugNorm.split(" ").filter((t) => t.length >= 2);

    let score = 0;

    // Exact full name or slug substring match
    if (normalizedText.includes(nameNorm)) score += 120;
    if (normalizedText.includes(slugNorm)) score += 100;

    // Token overlap + fuzzy matching
    for (const token of tokens) {
      if (token.length < 3) continue;
      if (nameTokens.includes(token) || slugTokens.includes(token)) {
        score += 35;
      } else if (nameNorm.includes(token) || slugNorm.includes(token)) {
        score += 20;
      } else {
        for (const nt of [...nameTokens, ...slugTokens]) {
          if (nt.length < 4) continue;
          const dist = levenshtein(token, nt);
          if (dist <= 1 || (nt.length >= 6 && dist <= 2)) {
            score += 22;
            break;
          }
        }
      }
      if (catNorm.includes(token)) {
        score += 6;
      }
    }

    // Alias hints (e.g. "airbuds" / "ayrbads" -> AirBuds Neo Wireless)
    for (const group of PRODUCT_ALIAS_KEYWORDS) {
      const productMatchesGroup =
        product.slug.toLowerCase().includes(group.slugHint) ||
        nameNorm.includes(group.slugHint);
      if (!productMatchesGroup) continue;
      for (const alias of group.aliases) {
        if (normalizedText.includes(alias)) {
          score += alias === "airbuds" || alias === "airbud" ? 45 : 30;
          break;
        }
      }
    }

    if (score >= 22 && (!best || score > best.score)) {
      best = { product, score };
    }
  }

  return best ? best.product : null;
}

function extractQuantity(normalizedText: string): number {
  const numMatch = normalizedText.match(/\b([1-9]|1[0-9]|20)\s*(ta|dona|pcs|шт)?\b/);
  if (numMatch) {
    return Math.min(20, Math.max(1, Number(numMatch[1])));
  }
  const words = normalizedText.split(" ");
  for (const w of words) {
    if (UZ_NUMBER_WORDS[w] !== undefined) {
      return UZ_NUMBER_WORDS[w];
    }
  }
  return 1;
}

function hasAny(text: string, patterns: string[]): boolean {
  return patterns.some((p) => text.includes(p));
}

/**
 * Pure rule-based + fuzzy fallback parser for Uzbek, Russian, and English commands.
 * Guarantees order confirmation ALWAYS requires explicit second step (never auto-orders on initial request).
 */
export function parseVoiceCommandFallback(
  rawTranscript: string,
  products: ProductDTO[],
  options?: { awaitingOrderConfirm?: boolean }
): VoiceCommandResponse {
  const transcript = rawTranscript.trim();
  const text = normalizeUzText(transcript);
  const actions: VoiceAction[] = [];

  if (!text) {
    return {
      transcript,
      actions: [],
      replyUz: "Ovoz eshitilmadi. Iltimos, qaytadan urinib ko'ring.",
      source: "fallback",
    };
  }

  // 1. Handle explicit second-step confirmation when waiting on /cart
  if (options?.awaitingOrderConfirm) {
    const isCancel = hasAny(text, [
      "yoq",
      "bekor",
      "kerakmas",
      "kerak emas",
      "qilma",
      "otmen",
      "отмен",
      "нет",
      "cancel",
      "stop",
    ]);
    const isConfirm =
      !isCancel &&
      hasAny(text, [
        "ha ",
        "tasdiq",
        "albatta",
        "roziman",
        "maql",
        "maqul",
        "yes",
        "confirm",
        "ok",
        "да",
        "подтверж",
      ]);

    if (isCancel) {
      return {
        transcript,
        actions: [{ type: "cancel_checkout" }],
        replyUz: "Buyurtma bekor qilindi. Savatingiz saqlanib qoldi.",
        source: "fallback",
      };
    }
    if (isConfirm || text === "ha") {
      return {
        transcript,
        actions: [{ type: "confirm_checkout" }],
        replyUz: "Yaxshi, demo buyurtma rasmiylashtirilmoqda.",
        source: "fallback",
      };
    }
  }

  // 2. Detect intent keywords
  const isNegatedOrder = hasAny(text, [
    "buyurtma qilma",
    "zakaz qilma",
    "rasmiylashtirma",
    "dont order",
    "do not order",
    "не заказывай",
    "не оформляй",
  ]);
  const wantsOrder =
    !isNegatedOrder &&
    hasAny(text, ["buyurtma", "zakaz", "rasmiylashtir", "order", "checkout", "заказ", "оформ"]);
  const wantsClearCart = hasAny(text, [
    "savatni toza",
    "korzinani toza",
    "hammasini ochir",
    "clear cart",
    "очисти корзин",
  ]);
  const wantsRemove =
    !wantsClearCart &&
    hasAny(text, ["ochir", "olib tashla", "chiqarib tashla", "remove", "delete", "удали", "убери"]);
  const wantsFavorite = hasAny(text, [
    "sevimli",
    "saralangan",
    "yoqdi",
    "like",
    "favorite",
    "избран",
  ]);
  const wantsAdd = hasAny(text, [
    "qosh",
    "sol",
    "tashla",
    "olmoqchi",
    "olay",
    "kerak",
    "add",
    "добав",
    "положи",
    "в корзин",
  ]);
  const wantsCartOpen = hasAny(text, [
    "savatni och",
    "korzinani och",
    "savatga ot",
    "korzinaga ot",
    "open cart",
    "открой корзин",
    "savatni korsat",
  ]);
  const wantsProfile = hasAny(text, ["profil", "profile", "akkaunt", "kabinet", "профил"]);
  const wantsEntry = hasAny(text, ["kirish", "login", "sign in", "войти"]);
  const wantsHome = hasAny(text, ["bosh sahifa", "katalog", "home", "каталог", "главн"]);
  const wantsSearch = hasAny(text, ["qidir", "top", "korsat", "search", "find", "найди", "покажи"]);

  const matchedProduct = matchProductFromText(text, products);
  const quantity = extractQuantity(text);

  if (wantsClearCart) {
    actions.push({ type: "clear_cart" });
    return {
      transcript,
      actions,
      replyUz: "Savat tozalanmoqda.",
      source: "fallback",
    };
  }

  if (wantsRemove && matchedProduct) {
    actions.push({ type: "remove_from_cart", productSlug: matchedProduct.slug });
    return {
      transcript,
      actions,
      replyUz: `${matchedProduct.name} savatdan olib tashlanmoqda.`,
      source: "fallback",
    };
  }

  if (wantsFavorite) {
    if (matchedProduct) {
      actions.push({ type: "toggle_favorite", productSlug: matchedProduct.slug });
      return {
        transcript,
        actions,
        replyUz: `${matchedProduct.name} sevimlilar ro'yxatida yangilanmoqda.`,
        source: "fallback",
      };
    }
    actions.push({ type: "open_favorites" });
    return {
      transcript,
      actions,
      replyUz: "Sevimlilar sahifasi ochilmoqda.",
      source: "fallback",
    };
  }

  if (matchedProduct && (wantsAdd || wantsOrder || hasAny(text, ["savat", "korzin", "cart"]))) {
    actions.push({
      type: "add_to_cart",
      productSlug: matchedProduct.slug,
      quantity,
    });
    if (wantsOrder) {
      actions.push({ type: "open_cart" });
      actions.push({ type: "prompt_checkout_confirm" });
      return {
        transcript,
        actions,
        replyUz: `${matchedProduct.name} (${quantity} dona) savatga qo'shildi. Savat sahifasiga o'tib, demo buyurtmani tasdiqlashingizni so'rayman.`,
        source: "fallback",
      };
    }
    return {
      transcript,
      actions,
      replyUz: `${matchedProduct.name} (${quantity} dona) savatga qo'shildi.`,
      source: "fallback",
    };
  }

  if (wantsOrder) {
    actions.push({ type: "open_cart" });
    actions.push({ type: "prompt_checkout_confirm" });
    return {
      transcript,
      actions,
      replyUz: "Savat ochildi. Demo buyurtmani tasdiqlaysizmi?",
      source: "fallback",
    };
  }

  if (wantsCartOpen || (hasAny(text, ["savat", "korzin", "cart"]) && !matchedProduct)) {
    actions.push({ type: "open_cart" });
    return {
      transcript,
      actions,
      replyUz: "Savat sahifasi ochilmoqda.",
      source: "fallback",
    };
  }

  if (wantsProfile) {
    actions.push({ type: "open_profile" });
    return { transcript, actions, replyUz: "Profil sahifasi ochilmoqda.", source: "fallback" };
  }

  if (wantsEntry) {
    actions.push({ type: "open_entry_modal" });
    return { transcript, actions, replyUz: "Kirish oynasi ochildi.", source: "fallback" };
  }

  if (wantsHome && !matchedProduct) {
    actions.push({ type: "open_home" });
    return { transcript, actions, replyUz: "Katalogga o'tilmoqda.", source: "fallback" };
  }

  if (matchedProduct) {
    actions.push({ type: "select_product", productSlug: matchedProduct.slug });
    return {
      transcript,
      actions,
      replyUz: `${matchedProduct.name} topildi.`,
      source: "fallback",
    };
  }

  if (wantsSearch) {
    const cleaned = text
      .replace(/\b(qidir|qidirib ber|top|topib ber|korsat|search|find|найди|покажи|menga)\b/g, "")
      .trim();
    if (cleaned.length >= 2) {
      actions.push({ type: "search_products", query: cleaned });
      return {
        transcript,
        actions,
        replyUz: `"${cleaned}" bo'yicha qidirilmoqda.`,
        source: "fallback",
      };
    }
  }

  return {
    transcript,
    actions: [],
    replyUz:
      "Buyruqni aniq tushunmadim. Masalan: \"AirBuds ni korzinaga qo'shib buyurtma qil\" deb ayting.",
    source: "fallback",
  };
}

/**
 * Validates and sanitizes LLM output against real catalog slugs.
 * Never trusts hallucinated product IDs/slugs or unverified actions.
 */
export function sanitizeVoiceResult(
  raw: unknown,
  products: ProductDTO[],
  source: "gemini" | "fallback"
): VoiceCommandResponse | null {
  const parsed = voiceCommandPayloadSchema.safeParse(raw);
  if (!parsed.success) return null;

  const validSlugs = new Set(products.map((p) => p.slug));
  const safeActions: VoiceAction[] = [];

  for (const action of parsed.data.actions) {
    if (
      action.type === "add_to_cart" ||
      action.type === "remove_from_cart" ||
      action.type === "toggle_favorite" ||
      action.type === "select_product"
    ) {
      if (validSlugs.has(action.productSlug)) {
        safeActions.push(action);
      } else {
        const fuzzy = matchProductFromText(normalizeUzText(action.productSlug), products);
        if (fuzzy) {
          safeActions.push({ ...action, productSlug: fuzzy.slug });
        }
      }
    } else {
      safeActions.push(action);
    }
  }

  return {
    transcript: parsed.data.transcript,
    actions: safeActions,
    replyUz: parsed.data.replyUz,
    source,
  };
}

export function buildCatalogPromptSummary(products: ProductDTO[]): string {
  return products
    .map((p) => `- slug: "${p.slug}" | name: "${p.name}" | category: "${p.category}" | priceUzs: ${p.priceUzs}`)
    .join("\n");
}

/**
 * Wraps raw signed 16-bit little-endian PCM bytes in a standard RIFF/WAVE header
 * so all modern browsers can play Gemini TTS output natively.
 */
export function pcm16ToWav(
  pcmBytes: Uint8Array,
  sampleRate: number = 24000,
  numChannels: number = 1
): Uint8Array {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const wav = new Uint8Array(44 + pcmBytes.byteLength);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, pcmBytes.byteLength, true);
  wav.set(pcmBytes, 44);
  return wav;
}
