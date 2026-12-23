import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
} from "@simplewebauthn/server";
import { base64UrlToUint8Array, getWebAuthnConfig } from "@/lib/webauthn";
import { setAuthCookie } from "@/lib/session";
import {
  consumeWebAuthnChallenge,
  findPasskeyByCredentialId,
  toSessionUserDTO,
  updatePasskeyCounter,
} from "@/lib/auth-repo";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      response?: AuthenticationResponseJSON;
      challenge?: string;
    };
    if (!body?.response?.id) {
      return apiError("Autentifikatsiya javobi noto'g'ri", 400);
    }

    const passkey = await findPasskeyByCredentialId(body.response.id);
    if (!passkey) {
      return apiError("Passkey bazadan topilmadi", 404, "PASSKEY_NOT_FOUND");
    }

    const challenge = await consumeWebAuthnChallenge({
      type: "authentication",
      userId: passkey.userId,
      challenge: body.challenge,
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
      response: body.response,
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
    await setAuthCookie({ userId: passkey.userId, authMethod: "passkey" });

    return NextResponse.json({
      verified: true,
      user: toSessionUserDTO(passkey.user, "passkey"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
