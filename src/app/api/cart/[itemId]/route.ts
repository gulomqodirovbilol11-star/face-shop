import { NextRequest, NextResponse } from "next/server";
import { getSessionScope } from "@/lib/session";
import { deleteCartItem, updateCartItemQty } from "@/lib/repo";
import { updateCartItemSchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await context.params;
    const body = await request.json();
    const data = updateCartItemSchema.parse(body);
    const { sessionKey } = await getSessionScope();

    const cart = await updateCartItemQty(sessionKey, itemId, data.quantity);
    if (!cart) {
      return apiError("Savat elementi topilmadi", 404, "NOT_FOUND");
    }
    return NextResponse.json(cart);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await context.params;
    const { sessionKey } = await getSessionScope();

    const cart = await deleteCartItem(sessionKey, itemId);
    if (!cart) {
      return apiError("Savat elementi topilmadi", 404, "NOT_FOUND");
    }
    return NextResponse.json(cart);
  } catch (err) {
    return handleApiError(err);
  }
}
