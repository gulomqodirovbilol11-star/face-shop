import { NextRequest, NextResponse } from "next/server";
import { getSessionScope } from "@/lib/session";
import { addCartItem, clearCartItems, getCart } from "@/lib/repo";
import { addToCartSchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const { sessionKey } = await getSessionScope();
    return NextResponse.json(await getCart(sessionKey));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = addToCartSchema.parse(body);
    const { sessionKey, userId } = await getSessionScope();

    const cart = await addCartItem(sessionKey, userId, data.productId, data.quantity);
    if (!cart) {
      return apiError("Mahsulot topilmadi", 404, "NOT_FOUND");
    }
    return NextResponse.json(cart, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const { sessionKey } = await getSessionScope();
    return NextResponse.json(await clearCartItems(sessionKey));
  } catch (err) {
    return handleApiError(err);
  }
}
