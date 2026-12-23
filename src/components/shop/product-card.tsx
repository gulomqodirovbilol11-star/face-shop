"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Star, Hand } from "lucide-react";
import type { ProductDTO } from "@/types/shop";
import { cn, formatUzs } from "@/lib/format";
import { useShop } from "@/components/providers/shop-provider";

interface ProductCardProps {
  product: ProductDTO;
  isSelectedByGesture?: boolean;
  onSelect?: () => void;
}

export function ProductCard({
  product,
  isSelectedByGesture = false,
  onSelect,
}: ProductCardProps) {
  const { favoriteIds, toggleFavorite, addToCart } = useShop();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [adding, setAdding] = useState(false);

  const isFavorite = favoriteIds.includes(product.id);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 7, y: px * 7 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const handleAdd = async () => {
    setAdding(true);
    await addToCart(product, 1);
    setAdding(false);
  };

  return (
    <article
      data-product-slug={product.slug}
      onMouseEnter={onSelect}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition:
          tilt.x === 0 && tilt.y === 0
            ? "transform 300ms ease, box-shadow 200ms ease, border-color 180ms ease"
            : "transform 80ms linear",
      }}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-[var(--surface)] shadow-sm min-w-0",
        isSelectedByGesture
          ? "border-[var(--teal)] ring-2 ring-[var(--teal)]/45 shadow-lg shadow-teal-900/15"
          : "border-[var(--border)] hover:border-[var(--teal)]/50 hover:shadow-md"
      )}
    >
      {/* Gesture focus indicator */}
      {isSelectedByGesture && (
        <span className="absolute left-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-[var(--teal)] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white shadow">
          <Hand className="h-3 w-3" />
          Tanlangan
        </span>
      )}

      {/* Badge */}
      {!isSelectedByGesture && product.badge && (
        <span className="absolute left-2.5 top-2.5 z-20 rounded-full bg-[#0b132b] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wide text-teal-300 dark:bg-teal-500/20 dark:text-teal-200 dark:border dark:border-teal-400/30">
          {product.badge}
        </span>
      )}

      {/* Favorite button */}
      <button
        type="button"
        onClick={() => void toggleFavorite(product)}
        aria-label={
          isFavorite ? "Sevimlilardan olib tashlash" : "Sevimlilarga qo'shish"
        }
        className={cn(
          "absolute right-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-transform active:scale-90",
          isFavorite
            ? "border-rose-200 bg-rose-500 text-white"
            : "border-white/50 bg-white/80 text-slate-700 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-200"
        )}
      >
        <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
      </button>

      {/* Studio SVG Image */}
      <Link
        href={`/products/${product.slug}`}
        className="block relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-muted)]"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </Link>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4 min-w-0">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span className="truncate font-medium">{product.category}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-mono-tech font-semibold text-amber-600 dark:text-amber-400">
            <Star className="h-3 w-3 fill-current" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mb-2 line-clamp-2 text-sm font-bold leading-snug text-[var(--ink)] hover:text-[var(--teal)] transition-colors sm:text-[15px]"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-2 space-y-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-mono-tech text-base font-extrabold text-[var(--ink)] sm:text-lg">
              {formatUzs(product.priceUzs)}
            </span>
            {product.oldPriceUzs && (
              <span className="font-mono-tech text-xs text-[var(--ink-muted)] line-through">
                {formatUzs(product.oldPriceUzs)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={adding}
            onClick={() => void handleAdd()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--teal)] px-3 py-2.5 text-xs font-bold text-white transition-all hover:bg-[var(--teal-hover)] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="truncate">
              {adding ? "Qo'shilmoqda..." : "Savatga qo'shish"}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
