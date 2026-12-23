import { NextRequest, NextResponse } from "next/server";
import { getOrCreateGuestSessionKey, setAuthCookie } from "@/lib/session";
import { mergeGuestToUser, toSessionUserDTO, upsertUserByEmail } from "@/lib/auth-repo";
import { demoLoginSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = demoLoginSchema.parse(body);

    const user = await upsertUserByEmail(data.name, data.email);
    const guestKey = await getOrCreateGuestSessionKey();
    await mergeGuestToUser(guestKey, user.id);
    await setAuthCookie({ userId: user.id, authMethod: "demo" });

    return NextResponse.json({ user: toSessionUserDTO(user, "demo") });
  } catch (err) {
    return handleApiError(err);
  }
}
