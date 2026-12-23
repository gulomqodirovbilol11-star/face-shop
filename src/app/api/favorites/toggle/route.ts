import { NextRequest, NextResponse } from "next/server";
import { getSessionScope } from "@/lib/session";
import { toggleFavoriteItem } from "@/lib/repo";
import { toggleFavoriteSchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId } = toggleFavoriteSchema.parse(body);
    const { sessionKey, userId } = await getSessionScope();

    const result = await toggleFavoriteItem(sessionKey, userId, productId);
    if (!result) {
      return apiError("Mahsulot topilmadi", 404, "NOT_FOUND");
    }
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
