import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck, Star, Truck } from "lucide-react";
import { getProductBySlug } from "@/lib/repo";
import { formatUzs } from "@/lib/format";
import { ProductDetailActions } from "@/components/shop/product-detail-actions";
import { ProductCard } from "@/components/shop/product-card";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, related } = await getProductBySlug(slug);
  if (!product) notFound();

  const discountPct =
    product.oldPriceUzs && product.oldPriceUzs > product.priceUzs
      ? Math.round((1 - product.priceUzs / product.oldPriceUzs) * 100)
      : null;

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 space-y-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--teal)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Katalogga qaytish
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Image Panel */}
        <div className="lg:col-span-6">
          <div className="bento-card overflow-hidden p-2 sm:p-4">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
        </div>

        {/* Info Panel */}
        <div className="lg:col-span-6 space-y-5 min-w-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 font-mono-tech text-xs font-bold text-[var(--teal)]">
                {product.category}
              </span>
              {product.badge && (
                <span className="rounded-full bg-[#0b132b] px-3 py-1 font-mono-tech text-xs font-bold text-teal-300">
                  {product.badge}
                </span>
              )}
              <span className="inline-flex items-center gap-1 font-mono-tech text-xs font-bold text-amber-600 dark:text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                {product.rating.toFixed(1)} ({product.reviewCount} baho)
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {product.name}
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed sm:text-base">
              {product.description}
            </p>
          </div>

          {/* Price Box */}
          <div className="bento-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-tech text-2xl font-extrabold sm:text-3xl">
                {formatUzs(product.priceUzs)}
              </span>
              {product.oldPriceUzs && (
                <span className="font-mono-tech text-sm text-[var(--ink-muted)] line-through">
                  {formatUzs(product.oldPriceUzs)}
                </span>
              )}
              {discountPct && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-tech text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  -{discountPct}%
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Omborda mavjud: {product.stock} dona</span>
            </div>

            <ProductDetailActions product={product} />

            <div className="grid grid-cols-1 gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-muted)] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[var(--teal)] shrink-0" />
                <span>500 000 so&apos;mdan bepul yetkazish</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--teal)] shrink-0" />
                <span>12 oy rasmiy demo kafolat</span>
              </div>
            </div>
          </div>

          {/* Tech Specs Grid */}
          <div className="bento-card p-4 sm:p-5">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
              Texnik xususiyatlar
            </h2>
            <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.entries(product.specs).map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                >
                  <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {key}
                  </dt>
                  <dd className="font-mono-tech text-xs font-bold text-[var(--ink)] sm:text-sm">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold tracking-tight">
            O&apos;xshash mahsulotlar
          </h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
