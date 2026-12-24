import { describe, expect, it } from "vitest";
import { calculateDeliveryUzs, formatUzs, parseSpecsJson } from "../src/lib/format";
import { createAuthToken, verifyAuthToken } from "../src/lib/session";
import {
  checkoutOrderSchema,
  demoLoginSchema,
  webauthnLoginVerifySchema,
  webauthnRegisterVerifySchema,
} from "../src/lib/validation";

const TEST_SECRET = "unit-test-hmac-secret-at-least-32-chars-long";

describe("format helpers", () => {
  it("formats UZS prices cleanly with spaces", () => {
    expect(formatUzs(0)).toBe("0 so'm");
    expect(formatUzs(99000)).toBe("99 000 so'm");
    expect(formatUzs(3290000)).toBe("3 290 000 so'm");
    expect(formatUzs(-1500)).toBe("0 so'm");
  });

  it("calculates free delivery over 500 000 so'm", () => {
    expect(calculateDeliveryUzs(0)).toBe(0);
    expect(calculateDeliveryUzs(199000)).toBe(25000);
    expect(calculateDeliveryUzs(500000)).toBe(0);
    expect(calculateDeliveryUzs(900000)).toBe(0);
  });

  it("safely parses specs JSON", () => {
    expect(parseSpecsJson('{"Batareya":"45 soat"}')).toEqual({
      Batareya: "45 soat",
    });
    expect(parseSpecsJson("invalid-json")).toEqual({});
  });
});

describe("session HMAC token security", () => {
  it("creates and verifies valid signed token", () => {
    const token = createAuthToken(
      { userId: "user_123", authMethod: "passkey" },
      300,
      TEST_SECRET
    );
    const verified = verifyAuthToken(token, TEST_SECRET);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe("user_123");
    expect(verified?.authMethod).toBe("passkey");
  });

  it("rejects tampered tokens and wrong secret", () => {
    const token = createAuthToken(
      { userId: "user_123", authMethod: "demo" },
      300,
      TEST_SECRET
    );
    expect(verifyAuthToken(`${token}x`, TEST_SECRET)).toBeNull();
    expect(verifyAuthToken(token, "wrong-secret-key-00000000000000")).toBeNull();
    expect(verifyAuthToken("not-a-token", TEST_SECRET)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const expired = createAuthToken(
      { userId: "user_123", authMethod: "demo" },
      -10,
      TEST_SECRET
    );
    expect(verifyAuthToken(expired, TEST_SECRET)).toBeNull();
  });
});

describe("validation guardrails", () => {
  it("requires explicit user confirmation on checkout", () => {
    const rejected = checkoutOrderSchema.safeParse({
      customerName: "Demo Ali",
      customerEmail: "ali@example.com",
      confirmedByUser: false,
    });
    expect(rejected.success).toBe(false);

    const accepted = checkoutOrderSchema.safeParse({
      customerName: "Demo Ali",
      customerEmail: "ALI@EXAMPLE.COM",
      confirmedByUser: true,
    });
    expect(accepted.success).toBe(true);
    if (accepted.success) {
      expect(accepted.data.customerEmail).toBe("ali@example.com");
    }
  });

  it("normalizes demo login email and rejects invalid input", () => {
    const bad = demoLoginSchema.safeParse({ name: "A", email: "not-email" });
    expect(bad.success).toBe(false);

    const good = demoLoginSchema.safeParse({
      name: "  Bilol  ",
      email: "  BILOL@EXAMPLE.COM ",
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.name).toBe("Bilol");
      expect(good.data.email).toBe("bilol@example.com");
    }
  });

  it("validates WebAuthn verify payloads strictly", () => {
    expect(
      webauthnRegisterVerifySchema.safeParse({
        email: "ali@example.com",
        response: { id: "abc" },
      }).success
    ).toBe(false);

    const regGood = webauthnRegisterVerifySchema.safeParse({
      email: "  ALI@EXAMPLE.COM ",
      deviceName: "Laptop",
      response: {
        id: "cred-1",
        rawId: "cred-1",
        type: "public-key",
        response: { clientDataJSON: "abc", attestationObject: "def" },
      },
    });
    expect(regGood.success).toBe(true);
    if (regGood.success) {
      expect(regGood.data.email).toBe("ali@example.com");
    }

    expect(
      webauthnLoginVerifySchema.safeParse({
        response: { id: "", rawId: "", type: "other", response: {} },
      }).success
    ).toBe(false);

    expect(
      webauthnLoginVerifySchema.safeParse({
        challenge: "challenge-123",
        response: {
          id: "cred-1",
          rawId: "cred-1",
          type: "public-key",
          response: { clientDataJSON: "abc", authenticatorData: "def", signature: "ghi" },
        },
      }).success
    ).toBe(true);
  });
});
