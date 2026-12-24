import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
} from "@simplewebauthn/server";
import { base64UrlToUint8Array, getWebAuthnConfig } from "@/lib/webauthn";
import { getOrCreateGuestSessionKey, setAuthCookie } from "@/lib/session";
import {
  consumeWebAuthnChallenge,
  findPasskeyByCredentialId,
  mergeGuestToUser,
  toSessionUserDTO,
  updatePasskeyCounter,
} from "@/lib/auth-repo";
import { webauthnLoginVerifySchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = webauthnLoginVerifySchema.parse(body);

    const passkey = await findPasskeyByCredentialId(data.response.id);
    if (!passkey) {
      return apiError("Passkey bazadan topilmadi", 404, "PASSKEY_NOT_FOUND");
    }

    const challenge = await consumeWebAuthnChallenge({
      type: "authentication",
      userId: passkey.userId,
      challenge: data.challenge,
    });
    if (!challenge) {
      return apiError(
        "Challenge muddati tugagan. Qayta urinib ko'ring.",
        400,
        "CHALLENGE_EXPIRED"
      );
    }

    let transports: AuthenticatorTransport[] | undefined;
    if (passkey.transportsJson) {
      try {
        transports = JSON.parse(passkey.transportsJson) as AuthenticatorTransport[];
      } catch {
        transports = undefined;
      }
    }

    const { origin, rpID } = getWebAuthnConfig(request);
    const verification = await verifyAuthenticationResponse({
      response: data.response as unknown as AuthenticationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: passkey.credentialId,
        publicKey: base64UrlToUint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports,
      },
      requireUserVerification: false,
    });

    if (!verification.verified) {
      return apiError("Passkey tekshiruvi muvaffaqiyatsiz", 401, "WEBAUTHN_FAILED");
    }

    await updatePasskeyCounter(passkey.id, verification.authenticationInfo.newCounter);
    const guestKey = await getOrCreateGuestSessionKey();
    await mergeGuestToUser(guestKey, passkey.userId);
    await setAuthCookie({ userId: passkey.userId, authMethod: "passkey" });

    return NextResponse.json({
      verified: true,
      user: toSessionUserDTO(passkey.user, "passkey"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
