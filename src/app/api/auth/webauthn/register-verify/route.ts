import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { getWebAuthnConfig, uint8ArrayToBase64Url } from "@/lib/webauthn";
import { setAuthCookie } from "@/lib/session";
import {
  consumeWebAuthnChallenge,
  findUserByEmail,
  listPasskeysForUser,
  toSessionUserDTO,
  upsertPasskey,
} from "@/lib/auth-repo";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      deviceName?: string;
      response?: RegistrationResponseJSON;
    };
    if (!body?.email || !body?.response) {
      return apiError("Ro'yxatdan o'tkazish ma'lumotlari to'liq emas", 400);
    }

    const email = body.email.trim().toLowerCase();
    const user = await findUserByEmail(email);
    if (!user) return apiError("Foydalanuvchi topilmadi", 404, "NOT_FOUND");

    const challenge = await consumeWebAuthnChallenge({
      type: "registration",
      userId: user.id,
    });
    if (!challenge) {
      return apiError(
        "Challenge muddati tugagan. Qayta urinib ko'ring.",
        400,
        "CHALLENGE_EXPIRED"
      );
    }

    const { origin, rpID } = getWebAuthnConfig(request);
    const verification = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return apiError("Passkey tasdiqlanmadi", 400, "WEBAUTHN_FAILED");
    }

    const { credential } = verification.registrationInfo;
    await upsertPasskey({
      userId: user.id,
      credentialId: credential.id,
      publicKey: uint8ArrayToBase64Url(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports,
      deviceName: body.deviceName?.trim() || "Qurilma Passkey",
    });

    const pks = await listPasskeysForUser(user.id);
    await setAuthCookie({ userId: user.id, authMethod: "passkey" });

    return NextResponse.json({
      verified: true,
      user: toSessionUserDTO({ ...user, passkeyCount: pks.length }, "passkey"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
