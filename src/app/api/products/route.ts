import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@/lib/repo";
import { handleApiError } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const products = await listProducts({
      category: searchParams.get("category") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      sort: searchParams.get("sort") ?? "featured",
      featured: searchParams.get("featured") === "true",
    });

    return NextResponse.json({
      products,
      total: products.length,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
