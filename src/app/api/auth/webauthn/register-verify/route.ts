import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { getWebAuthnConfig, uint8ArrayToBase64Url } from "@/lib/webauthn";
import {
  getAuthSession,
  getOrCreateGuestSessionKey,
  setAuthCookie,
} from "@/lib/session";
import {
  consumeWebAuthnChallenge,
  findPasskeyByCredentialId,
  findUserByEmail,
  listPasskeysForUser,
  mergeGuestToUser,
  toSessionUserDTO,
  upsertPasskey,
} from "@/lib/auth-repo";
import { webauthnRegisterVerifySchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = webauthnRegisterVerifySchema.parse(body);
    const auth = await getAuthSession();

    const user = await findUserByEmail(data.email);
    if (!user) return apiError("Foydalanuvchi topilmadi", 404, "NOT_FOUND");
    if (user.passkeyCount > 0 && auth?.userId !== user.id) {
      return apiError(
        "Ushbu email uchun Passkey allaqachon ulangan. Avval tizimga kiring.",
        403,
        "FORBIDDEN"
      );
    }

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
      response: data.response as unknown as RegistrationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return apiError("Passkey tasdiqlanmadi", 400, "WEBAUTHN_FAILED");
    }

    const { credential } = verification.registrationInfo;
    const existingCred = await findPasskeyByCredentialId(credential.id);
    if (existingCred && existingCred.userId !== user.id) {
      return apiError(
        "Ushbu Passkey boshqa profilga ulangan",
        409,
        "CREDENTIAL_CONFLICT"
      );
    }

    await upsertPasskey({
      userId: user.id,
      credentialId: credential.id,
      publicKey: uint8ArrayToBase64Url(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports,
      deviceName: data.deviceName || "Qurilma Passkey",
    });

    const pks = await listPasskeysForUser(user.id);
    const guestKey = await getOrCreateGuestSessionKey();
    await mergeGuestToUser(guestKey, user.id);
    await setAuthCookie({ userId: user.id, authMethod: "passkey" });

    return NextResponse.json({
      verified: true,
      user: toSessionUserDTO({ ...user, passkeyCount: pks.length }, "passkey"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
