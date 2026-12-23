import { NextResponse } from "next/server";
import { countProducts } from "@/lib/repo";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  try {
    const productCount = await countProducts();
    return NextResponse.json({
      status: "ok",
      service: "FACE SHOP API",
      database: isSupabaseConfigured() ? "supabase" : "sqlite",
      productCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[HEALTH]", err);
    return NextResponse.json(
      { status: "error", error: "Ma'lumotlar bazasiga ulanib bo'lmadi" },
      { status: 503 }
    );
  }
}
