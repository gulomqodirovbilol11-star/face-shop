import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import type { AuthenticatorTransport } from "@simplewebauthn/server";
import { getWebAuthnConfig } from "@/lib/webauthn";
import {
  findUserByEmail,
  listPasskeysForUser,
  saveWebAuthnChallenge,
} from "@/lib/auth-repo";
import { webauthnLoginOptionsSchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const data = webauthnLoginOptionsSchema.parse(body);
    const { rpID } = getWebAuthnConfig(request);

    let allowCredentials:
      | { id: string; transports?: AuthenticatorTransport[] }[]
      | undefined;
    let userId: string | null = null;

    if (data.email) {
      const user = await findUserByEmail(data.email);
      const passkeys = user ? await listPasskeysForUser(user.id) : [];
      if (!user || passkeys.length === 0) {
        return apiError(
          "Ushbu email uchun ro'yxatdan o'tgan Passkey topilmadi",
          404,
          "NO_PASSKEYS"
        );
      }
      userId = user.id;
      allowCredentials = passkeys.map((pk) => {
        let transports: AuthenticatorTransport[] | undefined;
        if (pk.transportsJson) {
          try {
            transports = JSON.parse(pk.transportsJson) as AuthenticatorTransport[];
          } catch {
            transports = undefined;
          }
        }
        return { id: pk.credentialId, transports };
      });
    }

    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "preferred",
      allowCredentials,
    });

    await saveWebAuthnChallenge({
      challenge: options.challenge,
      userId,
      email: data.email ?? null,
      type: "authentication",
    });

    return NextResponse.json({ options });
  } catch (err) {
    return handleApiError(err);
  }
}
