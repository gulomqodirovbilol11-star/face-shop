"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import type { ProductDTO } from "@/types/shop";
import { useShop } from "@/components/providers/shop-provider";
import { ProductCard } from "@/components/shop/product-card";

export default function FavoritesPage() {
  const { favoriteIds } = useShop();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/favorites", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { favorites?: ProductDTO[] }) => {
        if (active) setProducts(data.favorites ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [favoriteIds]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
      <div>
        <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
          Tanlanganlar
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Sevimlilar{" "}
          <span className="font-mono-tech text-lg text-[var(--ink-muted)]">
            ({products.length})
          </span>
        </h1>
      </div>

      {loading ? (
        <div className="bento-card p-10 text-center text-sm text-[var(--ink-muted)]">
          Yuklanmoqda...
        </div>
      ) : products.length === 0 ? (
        <div className="bento-card flex flex-col items-center justify-center py-14 px-4 text-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-500">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold">Sevimli mahsulotlar yo&apos;q</h2>
          <p className="max-w-sm text-sm text-[var(--ink-muted)]">
            Yoqqan mahsulot kartasidagi yurakcha tugmasini bosib shu yerda saqlang.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--teal)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)]"
          >
            Katalogni ko&apos;rish <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
