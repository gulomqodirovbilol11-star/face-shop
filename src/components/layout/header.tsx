"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  Heart,
  Menu,
  Mic,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
  ScanFace,
} from "lucide-react";
import {
  FONT_SIZE_OPTIONS,
  useTheme,
} from "@/components/providers/theme-provider";
import { useShop } from "@/components/providers/shop-provider";
import { useVision } from "@/components/providers/vision-provider";
import { useVoice } from "@/components/providers/voice-provider";
import { cn } from "@/lib/format";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, fontSize, setFontSize } = useTheme();
  const { cart, favoriteIds, user, searchQuery, setSearchQuery } = useShop();
  const { mode, openEntryModal } = useVision();
  const { status: voiceStatus, toggleListening } = useVoice();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Katalog" },
    { href: "/favorites", label: "Sevimlilar", badge: favoriteIds.length },
    { href: "/cart", label: "Savat", badge: cart.totalQuantity },
    { href: "/profile", label: user ? user.name.split(" ")[0] : "Profil" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (pathname !== "/") {
      router.push("/#katalog");
    } else {
      document.getElementById("katalog")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 min-w-0">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--teal)] text-white shadow-sm shadow-teal-900/20">
            <ScanFace className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="block text-sm font-extrabold tracking-tight sm:text-base">
              FACE SHOP
            </span>
            <span className="hidden font-mono-tech text-[10px] font-medium uppercase tracking-widest text-[var(--teal)] sm:block">
              Neo-Tech
            </span>
          </div>
        </Link>

        {/* Desktop Search */}
        <form
          onSubmit={handleSearchSubmit}
          className="relative hidden flex-1 max-w-md md:flex min-w-0 mx-3"
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (pathname !== "/") router.push("/#katalog");
            }}
            placeholder="Mahsulot qidirish... (quloqchin, 4K, SSD)"
            aria-label="Mahsulot qidirish"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--teal)] focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/20"
          />
        </form>

        {/* Desktop Actions */}
        <nav className="hidden items-center gap-1.5 lg:flex shrink-0">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap",
                  active
                    ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                    : "text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                )}
              >
                {link.href === "/favorites" && <Heart className="h-4 w-4" />}
                {link.href === "/cart" && <ShoppingBag className="h-4 w-4" />}
                {link.href === "/profile" && <User className="h-4 w-4" />}
                <span>{link.label}</span>
                {typeof link.badge === "number" && link.badge > 0 && (
                  <span className="ml-0.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[var(--teal)] px-1.5 font-mono-tech text-[11px] font-bold text-white">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={toggleListening}
            title="Ovozli boshqaruv (STT / TTS)"
            aria-label="Ovozli boshqaruv"
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
              voiceStatus === "listening"
                ? "border-rose-500 bg-rose-600 text-white animate-pulse"
                : voiceStatus === "speaking" || voiceStatus === "processing"
                  ? "border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]"
                  : "border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--teal)]"
            )}
          >
            <Mic className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={openEntryModal}
            className={cn(
              "ml-1 flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap",
              mode !== "off"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-[var(--teal)] text-white hover:bg-[var(--teal-hover)]"
            )}
          >
            <Camera className="h-4 w-4" />
            <span>{mode !== "off" ? "Kamera faol" : "Kirish"}</span>
          </button>

          <div
            role="group"
            aria-label="Matn o'lchami"
            className="flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5"
          >
            {FONT_SIZE_OPTIONS.map((opt) => {
              const active = fontSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFontSize(opt.value)}
                  title={opt.label}
                  aria-label={`Matn o'lchami: ${opt.label}`}
                  aria-pressed={active}
                  className={cn(
                    "h-full rounded-lg px-2 font-mono-tech font-bold transition-colors whitespace-nowrap",
                    opt.value === "sm" && "text-[11px]",
                    opt.value === "md" && "text-xs",
                    opt.value === "lg" && "text-sm",
                    active
                      ? "bg-[var(--teal)] text-white"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  )}
                >
                  {opt.short}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Mavzuni almashtirish"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </nav>

        {/* Mobile/Tablet compact actions */}
        <div className="flex items-center gap-1.5 lg:hidden shrink-0">
          <Link
            href="/cart"
            aria-label="Savat"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.totalQuantity > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--teal)] px-1 font-mono-tech text-[10px] font-bold text-white">
                {cart.totalQuantity}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleListening}
            aria-label="Ovozli boshqaruv"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
              voiceStatus === "listening"
                ? "border-rose-500 bg-rose-600 text-white animate-pulse"
                : voiceStatus === "speaking" || voiceStatus === "processing"
                  ? "border-[var(--teal)] bg-[var(--teal-soft)] text-[var(--teal)]"
                  : "border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-muted)]"
            )}
          >
            <Mic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={openEntryModal}
            aria-label="Kamerali kirish"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl text-white",
              mode !== "off" ? "bg-emerald-600" : "bg-[var(--teal)]"
            )}
          >
            <Camera className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Mavzuni almashtirish"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menyu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink)]"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-3 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (pathname !== "/") router.push("/#katalog");
              }}
              placeholder="Mahsulot qidirish..."
              aria-label="Mahsulot qidirish"
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm focus:border-[var(--teal)] focus:outline-none"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold",
                    active
                      ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                      : "bg-[var(--bg)] text-[var(--ink)]"
                  )}
                >
                  <span className="truncate">{link.label}</span>
                  {typeof link.badge === "number" && link.badge > 0 && (
                    <span className="ml-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[var(--teal)] px-1.5 font-mono-tech text-[11px] font-bold text-white">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Matn o&apos;lchami
            </p>
            <div
              role="group"
              aria-label="Matn o'lchami"
              className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1"
            >
              {FONT_SIZE_OPTIONS.map((opt) => {
                const active = fontSize === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFontSize(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-lg px-2 py-2 text-xs font-bold transition-colors",
                      active
                        ? "bg-[var(--teal)] text-white shadow-sm"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
