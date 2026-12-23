import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/session";
import { handleApiError } from "@/lib/api-response";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
