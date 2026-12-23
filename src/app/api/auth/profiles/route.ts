import { NextResponse } from "next/server";
import { listDemoProfiles } from "@/lib/auth-repo";
import { handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const profiles = await listDemoProfiles();
    return NextResponse.json({ profiles });
  } catch (err) {
    return handleApiError(err);
  }
}
