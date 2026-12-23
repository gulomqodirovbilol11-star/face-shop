"use client";

import { useState } from "react";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import type { ProductDTO } from "@/types/shop";
import { useShop } from "@/components/providers/shop-provider";
import { cn } from "@/lib/format";

export function ProductDetailActions({ product }: { product: ProductDTO }) {
  const { addToCart, toggleFavorite, favoriteIds } = useShop();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const isFavorite = favoriteIds.includes(product.id);

  const handleAdd = async () => {
    setAdding(true);
    await addToCart(product, quantity);
    setAdding(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Kamaytirish"
            className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-10 text-center font-mono-tech text-sm font-bold">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
            aria-label="Oshirish"
            className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={adding}
          onClick={() => void handleAdd()}
          className="flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--teal-hover)] disabled:opacity-60"
        >
          <ShoppingBag className="h-4 w-4" />
          {adding ? "Qo'shilmoqda..." : "Savatga qo'shish"}
        </button>

        <button
          type="button"
          onClick={() => void toggleFavorite(product)}
          aria-label="Sevimlilarga qo'shish"
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
            isFavorite
              ? "border-rose-300 bg-rose-500 text-white"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-rose-400 hover:text-rose-500"
          )}
        >
          <Heart className={cn("h-5 w-5", isFavorite && "fill-current")} />
        </button>
      </div>
    </div>
  );
}
