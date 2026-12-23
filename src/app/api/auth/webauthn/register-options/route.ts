import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import type { AuthenticatorTransport } from "@simplewebauthn/server";
import { getWebAuthnConfig } from "@/lib/webauthn";
import {
  listPasskeysForUser,
  saveWebAuthnChallenge,
  upsertUserByEmail,
} from "@/lib/auth-repo";
import { webauthnRegisterOptionsSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = webauthnRegisterOptionsSchema.parse(body);
    const { rpName, rpID } = getWebAuthnConfig(request);

    const user = await upsertUserByEmail(data.name, data.email);
    const passkeys = await listPasskeysForUser(user.id);

    const excludeCredentials = passkeys.map((pk) => {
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

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: user.email,
      userDisplayName: user.name,
      attestationType: "none",
      excludeCredentials,
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
    });

    await saveWebAuthnChallenge({
      challenge: options.challenge,
      userId: user.id,
      email: user.email,
      type: "registration",
    });

    return NextResponse.json({ options, userId: user.id });
  } catch (err) {
    return handleApiError(err);
  }
}
