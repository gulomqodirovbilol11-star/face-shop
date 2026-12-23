import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/session";
import { listUserPasskeys } from "@/lib/repo";
import { apiError, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await getAuthSession();
    if (!auth) return apiError("Avval profilga kiring", 401, "UNAUTHORIZED");
    const passkeys = await listUserPasskeys(auth.userId);
    return NextResponse.json({ passkeys });
  } catch (err) {
    return handleApiError(err);
  }
}
