import { describe, expect, it } from "vitest";
import { FALLBACK_PRODUCTS } from "../src/lib/seed-catalog";
import {
  parseVoiceCommandFallback,
  pcm16ToWav,
  sanitizeVoiceResult,
} from "../src/lib/voice-intent";

describe("voice-intent fallback parser", () => {
  it("parses 'airbuds ni korzinaga qoshib buyurtma qil' into add_to_cart + open_cart + prompt_checkout_confirm", () => {
    const res = parseVoiceCommandFallback(
      "menga airbuds ni korzinaga qoshib buyurtma qil",
      FALLBACK_PRODUCTS
    );
    expect(res.source).toBe("fallback");
    expect(res.actions).toEqual([
      { type: "add_to_cart", productSlug: "tws-airbuds-neo", quantity: 1 },
      { type: "open_cart" },
      { type: "prompt_checkout_confirm" },
    ]);
    // Security: MUST NEVER emit confirm_checkout on initial command
    expect(res.actions.some((a) => a.type === "confirm_checkout")).toBe(false);
  });

  it("extracts quantity and respects negation ('buyurtma qilma')", () => {
    const res = parseVoiceCommandFallback(
      "2 ta airbuds savatga qo'sh, buyurtma qilma",
      FALLBACK_PRODUCTS
    );
    expect(res.actions).toEqual([
      { type: "add_to_cart", productSlug: "tws-airbuds-neo", quantity: 2 },
    ]);
  });

  it("handles second-step confirmation and cancellation only when awaitingOrderConfirm is true", () => {
    const notWaiting = parseVoiceCommandFallback("ha tasdiqlayman", FALLBACK_PRODUCTS, {
      awaitingOrderConfirm: false,
    });
    expect(notWaiting.actions.some((a) => a.type === "confirm_checkout")).toBe(false);

    const confirmed = parseVoiceCommandFallback("ha, tasdiqlayman", FALLBACK_PRODUCTS, {
      awaitingOrderConfirm: true,
    });
    expect(confirmed.actions).toEqual([{ type: "confirm_checkout" }]);

    const cancelled = parseVoiceCommandFallback("yo'q bekor qil", FALLBACK_PRODUCTS, {
      awaitingOrderConfirm: true,
    });
    expect(cancelled.actions).toEqual([{ type: "cancel_checkout" }]);
  });

  it("supports favorite, remove, and fuzzy typos", () => {
    const fav = parseVoiceCommandFallback("ayrbads sevimlilarga qo'sh", FALLBACK_PRODUCTS);
    expect(fav.actions).toEqual([
      { type: "toggle_favorite", productSlug: "tws-airbuds-neo" },
    ]);

    const rem = parseVoiceCommandFallback("airbuds ni savatdan o'chir", FALLBACK_PRODUCTS);
    expect(rem.actions).toEqual([
      { type: "remove_from_cart", productSlug: "tws-airbuds-neo" },
    ]);
  });
});

describe("sanitizeVoiceResult & pcm16ToWav", () => {
  it("drops hallucinated product slugs and keeps valid ones", () => {
    const clean = sanitizeVoiceResult(
      {
        transcript: "test",
        actions: [
          { type: "add_to_cart", productSlug: "nonexistent-ufo-999", quantity: 1 },
          { type: "add_to_cart", productSlug: "tws-airbuds-neo", quantity: 2 },
          { type: "open_cart" },
        ],
        replyUz: "Qo'shildi",
      },
      FALLBACK_PRODUCTS,
      "gemini"
    );
    expect(clean).not.toBeNull();
    expect(clean?.actions).toEqual([
      { type: "add_to_cart", productSlug: "tws-airbuds-neo", quantity: 2 },
      { type: "open_cart" },
    ]);
  });

  it("wraps PCM16 bytes in a valid 44-byte WAV header", () => {
    const pcm = new Uint8Array([0, 0, 1, 0, 2, 0, 3, 0]);
    const wav = pcm16ToWav(pcm, 24000, 1);
    expect(wav.byteLength).toBe(44 + pcm.byteLength);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(String.fromCharCode(...wav.slice(36, 40))).toBe("data");
  });
});
