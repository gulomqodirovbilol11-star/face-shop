import { NextRequest, NextResponse } from "next/server";
import { getSessionScope } from "@/lib/session";
import { createOrderFromCart, listOrders } from "@/lib/repo";
import { checkoutOrderSchema } from "@/lib/validation";
import { apiError, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const { sessionKey, userId } = await getSessionScope();
    const orders = await listOrders(sessionKey, userId);
    return NextResponse.json({ orders });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = checkoutOrderSchema.parse(body);
    const { sessionKey, userId } = await getSessionScope();

    const order = await createOrderFromCart({
      sessionKey,
      userId,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      note: data.note,
    });
    if (!order) {
      return apiError("Savat bo'sh — avval mahsulot qo'shing", 400, "EMPTY_CART");
    }
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
