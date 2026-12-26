"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  Fingerprint,
  Hand,
  Search,
  ShieldCheck,
  Sparkles,
  SlidersHorizontal,
} from "lucide-react";
import { CATEGORIES, type CategoryFilter, type ProductDTO } from "@/types/shop";
import { cn, formatUzs } from "@/lib/format";
import { useShop } from "@/components/providers/shop-provider";
import { useVision } from "@/components/providers/vision-provider";
import { ProductCard } from "./product-card";

interface HomeShowroomProps {
  initialProducts: ProductDTO[];
}

export function HomeShowroom({ initialProducts }: HomeShowroomProps) {
  const {
    user,
    searchQuery,
    setSearchQuery,
    selectedProductIndex,
    setSelectedProductIndex,
    setCatalogProducts,
  } = useShop();
  const { openEntryModal, startGestureControl, setHudExpanded, mode } =
    useVision();

  const [category, setCategory] = useState<CategoryFilter>("Barchasi");
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "rating">("featured");

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      const catOk = category === "Barchasi" || p.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    if (sort === "price_asc") {
      return [...list].sort((a, b) => a.priceUzs - b.priceUzs);
    }
    if (sort === "price_desc") {
      return [...list].sort((a, b) => b.priceUzs - a.priceUzs);
    }
    if (sort === "rating") {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return [...list].sort(
      (a, b) => Number(b.featured) - Number(a.featured) || b.rating - a.rating
    );
  }, [initialProducts, category, searchQuery, sort]);

  useEffect(() => {
    setCatalogProducts(filteredProducts);
    if (selectedProductIndex >= filteredProducts.length) {
      setSelectedProductIndex(0);
    }
  }, [filteredProducts, selectedProductIndex, setCatalogProducts, setSelectedProductIndex]);

  const spotlight = initialProducts.find((p) => p.featured) ?? initialProducts[0];

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 space-y-8 sm:space-y-10">
      {/* Greeting Banner when profile signed in */}
      {user && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--teal)]/35 bg-[var(--teal-soft)] px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--teal)] text-white font-bold">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <p className="font-semibold text-[var(--ink)] truncate">
              Xush kelibsiz, <span className="text-[var(--teal)]">{user.name}</span>!{" "}
              <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                ({user.authMethod === "passkey" ? "Passkey tasdiqlangan" : "Demo profil"})
              </span>
            </p>
          </div>
          <Link
            href="/profile"
            className="text-xs font-bold text-[var(--teal)] hover:underline whitespace-nowrap"
          >
            Profilni boshqarish →
          </Link>
        </motion.div>
      )}

      {/* BENTO NEO-TECH HERO GRID */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Main Hero Tile */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="tech-grid-bg relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8 lg:col-span-7 min-w-0"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--teal)]/15 blur-3xl" />

          <div className="relative space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--teal)]/30 bg-[var(--teal-soft)] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[var(--teal)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI • Computer Vision • WebAuthn</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight leading-[1.08] sm:text-4xl lg:text-5xl">
              Kelajak magaziniga{" "}
              <span className="text-[var(--teal)]">xush kelibsiz!</span>
            </h1>

            <p className="max-w-xl text-sm text-[var(--ink-muted)] leading-relaxed sm:text-base">
              Zamonaviy texnika va aksessuarlar do&apos;koni. Yuz mavjudligini
              tekshirish, haqiqiy Passkey/Face ID kirish, 9 ta qo&apos;l ishorasi
              va ovozli boshqaruv (STT/TTS) orqali teginmasdan xarid qilish.
            </p>
          </div>

          <div className="relative mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("katalog")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--teal)] px-5 py-3 text-sm font-bold text-white shadow-sm shadow-teal-900/20 hover:bg-[var(--teal-hover)] transition-colors"
            >
              <span>Katalogni ko&apos;rish</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={openEntryModal}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-sm font-bold text-[var(--ink)] hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
            >
              <Camera className="h-4 w-4" />
              <span>Kamerali kirish</span>
            </button>
          </div>

          <div className="relative mt-6 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-4 sm:gap-4">
            <div>
              <span className="block font-mono-tech text-lg font-extrabold text-[var(--teal)] sm:text-xl">
                {initialProducts.length}+
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Mahsulotlar
              </span>
            </div>
            <div>
              <span className="block font-mono-tech text-lg font-extrabold text-[var(--ink)] sm:text-xl">
                9 ta
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Qo&apos;l ishorasi
              </span>
            </div>
            <div>
              <span className="block font-mono-tech text-lg font-extrabold text-[var(--ink)] sm:text-xl">
                0 so&apos;m
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Pullik API yo&apos;q
              </span>
            </div>
          </div>
        </motion.div>

        {/* Right Bento Column */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {/* Featured Product Spotlight */}
          {spotlight && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="bento-card flex items-center gap-4 p-4 min-w-0"
            >
              <img
                src={spotlight.imageUrl}
                alt={spotlight.name}
                className="h-24 w-24 shrink-0 rounded-xl object-cover border border-[var(--border)] sm:h-28 sm:w-28"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <span className="inline-block rounded-full bg-[var(--teal-soft)] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase text-[var(--teal)]">
                  Top tanlov
                </span>
                <h2 className="truncate text-sm font-extrabold sm:text-base">
                  {spotlight.name}
                </h2>
                <p className="font-mono-tech text-base font-extrabold text-[var(--teal)]">
                  {formatUzs(spotlight.priceUzs)}
                </p>
                <Link
                  href={`/products/${spotlight.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink)] hover:text-[var(--teal)]"
                >
                  Batafsil <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </motion.div>
          )}

          {/* Vision Quick Control Bento Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.14 }}
            className="rounded-2xl border border-[#1e324f] bg-[#0b132b] p-5 text-slate-100 space-y-4 min-w-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-teal-400">
                  Vision Engine • 320×240
                </span>
                <h3 className="mt-1 text-base font-extrabold">
                  Qo&apos;l va yuz boshqaruvi
                </h3>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-bold",
                  mode !== "off"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                    : "bg-slate-800 text-slate-300"
                )}
              >
                {mode === "off" ? "TAYYOR" : mode.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">5 barmoq:</strong> Kirish oynasi
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">1 barmoq:</strong> Oldingi tovar
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">2 barmoq:</strong> Keyingi tovar
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">3 barmoq:</strong> Sevimli
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">Pinch:</strong> Savatga +1
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">👍 Bosh:</strong> Ovoz (STT)
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">🤘 Rock:</strong> Savatni ochish
              </div>
              <div className="rounded-xl bg-white/5 px-2.5 py-1.5 border border-white/10">
                <strong className="text-teal-300">Musht:</strong> Pauza
              </div>
              <div className="col-span-2 rounded-xl bg-rose-500/10 px-2.5 py-1.5 border border-rose-400/25">
                <strong className="text-rose-300">🖕 O&apos;rta barmoq:</strong> Sahifani yopish
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setHudExpanded(true);
                  void startGestureControl();
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-500 px-3 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-teal-400 transition-colors"
              >
                <Hand className="h-4 w-4" />
                <span>Ishoralarni yoqish</span>
              </button>
              <Link
                href="/profile"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors"
              >
                <Fingerprint className="h-4 w-4 text-teal-300" />
                <span>Passkey</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CATALOG SECTION */}
      <section id="katalog" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
              Texnika va aksessuarlar
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Katalog{" "}
              <span className="font-mono-tech text-lg font-bold text-[var(--ink-muted)]">
                ({filteredProducts.length})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile inline search */}
            <div className="relative flex-1 min-w-[180px] md:hidden">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Qidirish..."
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm focus:border-[var(--teal)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 h-10">
              <SlidersHorizontal className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
              <select
                value={sort}
                onChange={(e) =>
                  setSort(
                    e.target.value as
                      | "featured"
                      | "price_asc"
                      | "price_desc"
                      | "rating"
                  )
                }
                aria-label="Saralash"
                className="bg-transparent text-xs font-semibold text-[var(--ink)] focus:outline-none sm:text-sm"
              >
                <option value="featured" className="text-slate-900">
                  Tavsiya etilgan
                </option>
                <option value="price_asc" className="text-slate-900">
                  Arzondan qimmatga
                </option>
                <option value="price_desc" className="text-slate-900">
                  Qimmatdan arzonga
                </option>
                <option value="rating" className="text-slate-900">
                  Eng yuqori reyting
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm",
                  active
                    ? "bg-[var(--teal)] text-white shadow-sm"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Product Grid: 1-2 cols mobile, 3-4 cols desktop */}
        {filteredProducts.length === 0 ? (
          <div className="bento-card flex flex-col items-center justify-center py-14 px-4 text-center">
            <Search className="mb-3 h-10 w-10 text-[var(--ink-muted)]" />
            <h3 className="text-base font-bold">Mahsulot topilmadi</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Qidiruv so&apos;zini o&apos;zgartiring yoki kategoriyani tozalang.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCategory("Barchasi");
              }}
              className="mt-4 rounded-xl bg-[var(--teal)] px-4 py-2 text-sm font-bold text-white"
            >
              Barchasini ko&apos;rsatish
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-4">
            {filteredProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                isSelectedByGesture={index === selectedProductIndex}
                onSelect={() => setSelectedProductIndex(index)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Privacy & Architecture Trust Strip */}
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="bento-card p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-soft)] text-[var(--teal)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold">Biometrik ma&apos;lumotsiz</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
              Rasm yoki yuz vektori hech qayerda saqlanmaydi. Faqat yuz borligi
              brauzerda tekshiriladi.
            </p>
          </div>
        </div>
        <div className="bento-card p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-soft)] text-[var(--teal)]">
            <Fingerprint className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold">WebAuthn / Passkey</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
              Haqiqiy Face ID, Touch ID yoki Windows Hello orqali server challenge
              bilan xavfsiz kirish.
            </p>
          </div>
        </div>
        <div className="bento-card p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-soft)] text-[var(--teal)]">
            <Hand className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold">Fallback tugmalar</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
              Kamera rad etilsa yoki ishlamasa ham saytning barcha funksiyalari
              tugmalar bilan ishlaydi.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
