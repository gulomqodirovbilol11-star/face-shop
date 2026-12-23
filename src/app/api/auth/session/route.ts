import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/session";
import { findUserById, toSessionUserDTO } from "@/lib/auth-repo";
import { handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getAuthSession();
    if (!auth) return NextResponse.json({ user: null });
    const user = await findUserById(auth.userId);
    if (!user) return NextResponse.json({ user: null });
    return NextResponse.json({ user: toSessionUserDTO(user, auth.authMethod) });
  } catch (err) {
    return handleApiError(err);
  }
}
