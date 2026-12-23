import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/session";
import { deletePasskeyById } from "@/lib/auth-repo";
import { apiError, handleApiError } from "@/lib/api-response";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth) return apiError("Avval profilga kiring", 401, "UNAUTHORIZED");
    const { id } = await context.params;
    const ok = await deletePasskeyById(id, auth.userId);
    if (!ok) return apiError("Passkey topilmadi", 404, "NOT_FOUND");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
