import { NextResponse } from "next/server";
import { getSessionScope } from "@/lib/session";
import { listFavorites } from "@/lib/repo";
import { handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const { sessionKey } = await getSessionScope();
    return NextResponse.json(await listFavorites(sessionKey));
  } catch (err) {
    return handleApiError(err);
  }
}
