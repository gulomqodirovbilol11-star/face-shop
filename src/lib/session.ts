import crypto from "crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "fs_auth";
export const GUEST_COOKIE_NAME = "fs_guest";

export interface AuthTokenPayload {
  userId: string;
  authMethod: "demo" | "passkey";
  exp: number; // unix seconds
}

const globalForSecret = globalThis as unknown as {
  __fsFallbackSecret?: string;
};

function getSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (!globalForSecret.__fsFallbackSecret) {
    globalForSecret.__fsFallbackSecret = crypto.randomBytes(32).toString("hex");
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[FACE_SHOP] SESSION_SECRET sozlanmagan — vaqtinchalik kalit ishlatilmoqda. Production uchun env o'zgaruvchisini qo'shing."
      );
    }
  }
  return globalForSecret.__fsFallbackSecret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, "base64").toString("utf8");
}

function sign(data: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(data)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function createAuthToken(
  payload: Omit<AuthTokenPayload, "exp">,
  ttlSeconds: number = 60 * 60 * 24 * 7,
  secretOverride?: string
): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = sign(body, secretOverride ?? getSecret());
  return `${body}.${signature}`;
}

export function verifyAuthToken(
  token: string | undefined | null,
  secretOverride?: string
): AuthTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [body, providedSig] = parts;
  if (!body || !providedSig) return null;

  const expectedSig = sign(body, secretOverride ?? getSecret());
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);

  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as AuthTokenPayload;
    if (!parsed.userId || !parsed.authMethod || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthSession(): Promise<AuthTokenPayload | null> {
  const store = await cookies();
  const token = store.get(AUTH_COOKIE_NAME)?.value;
  return verifyAuthToken(token);
}

export async function setAuthCookie(payload: Omit<AuthTokenPayload, "exp">): Promise<void> {
  const store = await cookies();
  const token = createAuthToken(payload);
  store.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie(): Promise<void> {
  const store = await cookies();
  store.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getOrCreateGuestSessionKey(): Promise<string> {
  const store = await cookies();
  const existing = store.get(GUEST_COOKIE_NAME)?.value;
  if (existing && /^[a-zA-Z0-9_-]{16,64}$/.test(existing)) {
    return existing;
  }
  const fresh = crypto.randomBytes(24).toString("base64url");
  store.set(GUEST_COOKIE_NAME, fresh, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return fresh;
}

export async function getSessionScope(): Promise<{
  sessionKey: string;
  userId: string | null;
  authMethod: "demo" | "passkey" | null;
}> {
  const auth = await getAuthSession();
  const guestKey = await getOrCreateGuestSessionKey();
  return {
    sessionKey: auth ? `user:${auth.userId}` : `guest:${guestKey}`,
    userId: auth?.userId ?? null,
    authMethod: auth?.authMethod ?? null,
  };
}
