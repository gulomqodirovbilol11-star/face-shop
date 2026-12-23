import type { NextRequest } from "next/server";

export function getWebAuthnConfig(request?: NextRequest): {
  rpName: string;
  rpID: string;
  origin: string;
} {
  const rpName = process.env.WEBAUTHN_RP_NAME || "FACE SHOP";
  const envOrigin = process.env.WEBAUTHN_ORIGIN;
  const envRpId = process.env.WEBAUTHN_RP_ID;

  if (envOrigin && envRpId) {
    return { rpName, rpID: envRpId, origin: envOrigin };
  }

  if (request) {
    const reqOrigin = request.headers.get("origin");
    const hostHeader = request.headers.get("host") || "localhost:3000";
    const hostname = hostHeader.split(":")[0] || "localhost";
    const proto =
      request.headers.get("x-forwarded-proto") ||
      (hostname === "localhost" || hostname === "127.0.0.1" ? "http" : "https");
    return {
      rpName,
      rpID: envRpId || hostname,
      origin: envOrigin || reqOrigin || `${proto}://${hostHeader}`,
    };
  }

  return {
    rpName,
    rpID: envRpId || "localhost",
    origin: envOrigin || "http://localhost:3000",
  };
}

export function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const buf = Buffer.from(normalized + pad, "base64");
  const ab = new ArrayBuffer(buf.byteLength);
  const view = new Uint8Array(ab);
  view.set(buf);
  return view;
}

export function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}
