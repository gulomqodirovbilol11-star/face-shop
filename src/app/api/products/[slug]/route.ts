import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/repo";
import { apiError, handleApiError } from "@/lib/api-response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { product, related } = await getProductBySlug(slug);
    if (!product) {
      return apiError("Mahsulot topilmadi", 404, "NOT_FOUND");
    }
    return NextResponse.json({ product, related });
  } catch (err) {
    return handleApiError(err);
  }
}
