"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { useShop } from "@/components/providers/shop-provider";
import { useVoice } from "@/components/providers/voice-provider";
import { formatUzs } from "@/lib/format";
import type { OrderDTO } from "@/types/shop";

export default function CartPage() {
  const {
    cart,
    user,
    updateCartQuantity,
    removeCartItem,
    refreshCart,
    isLoadingInitial,
  } = useShop();
  const { registerOrderConfirmHandler, awaitingOrderConfirm } = useVoice();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [note, setNote] = useState("");
  const [confirmedByUser, setConfirmedByUser] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<OrderDTO | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName(user.name);
      setCustomerEmail(user.email);
    }
  }, [user]);

  const submitOrder = useCallback(async (): Promise<boolean> => {
    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim();
    if (cart.items.length === 0 || cleanName.length < 2 || !cleanEmail.includes("@")) {
      return false;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: cleanName,
          customerEmail: cleanEmail,
          note: note.trim() || undefined,
          confirmedByUser: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Buyurtma rasmiylashtirilmadi");
        return false;
      }

      setCreatedOrder(data.order as OrderDTO);
      setConfirmedByUser(false);
      setNote("");
      await refreshCart();
      toast.success("Demo buyurtma saqlandi!");
      return true;
    } catch {
      toast.error("Tarmoq xatoligi — qayta urinib ko'ring");
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [cart.items.length, customerEmail, customerName, note, refreshCart]);

  useEffect(() => {
    registerOrderConfirmHandler(submitOrder);
    return () => registerOrderConfirmHandler(null);
  }, [registerOrderConfirmHandler, submitOrder]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedByUser) {
      toast.error("Buyurtmani tasdiqlash katakchasini belgilang");
      return;
    }
    await submitOrder();
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="bento-card p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold">Demo buyurtma qabul qilindi!</h1>
          <p className="font-mono-tech text-sm font-bold text-[var(--teal)]">
            #{createdOrder.orderNumber}
          </p>
          <p className="text-sm text-[var(--ink-muted)]">
            Rahmat, <strong className="text-[var(--ink)]">{createdOrder.customerName}</strong>.
            Bu demo buyurtma — haqiqiy pul yechilmadi. Buyurtma SQLite bazasida saqlandi.
          </p>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left space-y-2 text-sm">
            {createdOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.productName} × {item.quantity}
                </span>
                <span className="font-mono-tech font-bold shrink-0">
                  {formatUzs(item.priceUzs * item.quantity)}
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[var(--border)] pt-2 font-extrabold">
              <span>Jami:</span>
              <span className="font-mono-tech text-[var(--teal)]">
                {formatUzs(createdOrder.totalUzs)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/profile"
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-bold hover:border-[var(--teal)]"
            >
              Buyurtmalar tarixi
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-[var(--teal)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)]"
            >
              Katalogga qaytish
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
      <div>
        <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
          Xaridlar
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Savat{" "}
          <span className="font-mono-tech text-lg text-[var(--ink-muted)]">
            ({cart.totalQuantity})
          </span>
        </h1>
      </div>

      {isLoadingInitial ? (
        <div className="bento-card p-10 text-center text-sm text-[var(--ink-muted)]">
          Savat yuklanmoqda...
        </div>
      ) : cart.items.length === 0 ? (
        <div className="bento-card flex flex-col items-center justify-center py-14 px-4 text-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--teal-soft)] text-[var(--teal)]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold">Savatingiz hozircha bo&apos;sh</h2>
          <p className="max-w-sm text-sm text-[var(--ink-muted)]">
            Katalogdan o&apos;zingizga yoqqan texnika va aksessuarlarni qo&apos;shing
            yoki pinch qo&apos;l ishorasidan foydalaning.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--teal)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)]"
          >
            Katalogni ochish <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cart items */}
          <div className="lg:col-span-7 space-y-3 min-w-0">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="bento-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:p-4"
              >
                <Link href={`/products/${item.product.slug}`} className="shrink-0">
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="h-24 w-full rounded-xl object-cover border border-[var(--border)] sm:h-24 sm:w-28"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {item.product.category}
                  </span>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="block truncate text-sm font-extrabold hover:text-[var(--teal)] sm:text-base"
                  >
                    {item.product.name}
                  </Link>
                  <p className="font-mono-tech text-sm font-bold text-[var(--teal)]">
                    {formatUzs(item.product.priceUzs)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        void updateCartQuantity(item.id, item.quantity - 1)
                      }
                      aria-label="Kamaytirish"
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono-tech text-sm font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateCartQuantity(item.id, item.quantity + 1)
                      }
                      aria-label="Oshirish"
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-sm font-extrabold">
                      {formatUzs(item.product.priceUzs * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void removeCartItem(item.id)}
                      aria-label="O'chirish"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary & Demo Checkout */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleCheckout}
              className="bento-card p-5 space-y-4 sticky top-20"
            >
              <h2 className="text-lg font-extrabold">Buyurtma xulosasi</h2>

              {awaitingOrderConfirm && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  Ovozli tasdiq kutilmoqda: ism va emailni tekshiring, so&apos;ng
                  &quot;Tasdiqlayman&quot; deng yoki pastdagi tugmani bosing.
                </div>
              )}

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>Mahsulotlar ({cart.totalQuantity} dona)</span>
                  <span className="font-mono-tech font-semibold text-[var(--ink)]">
                    {formatUzs(cart.subtotalUzs)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--ink-muted)]">
                  <span>Yetkazib berish</span>
                  <span className="font-mono-tech font-semibold text-[var(--teal)]">
                    {cart.deliveryUzs === 0
                      ? "Bepul"
                      : formatUzs(cart.deliveryUzs)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-extrabold">
                  <span>Jami</span>
                  <span className="font-mono-tech text-lg text-[var(--teal)]">
                    {formatUzs(cart.totalUzs)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Ism</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Demo Ali"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Email</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="ali@example.com"
                    className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Izoh (ixtiyoriy)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Yetkazish vaqti yoki qo'shimcha izoh..."
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-sm focus:border-[var(--teal)] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedByUser}
                  onChange={(e) => setConfirmedByUser(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#007f79]"
                />
                <span className="text-[var(--ink-muted)] leading-relaxed">
                  Bu <strong className="text-[var(--ink)]">demo buyurtma</strong>{" "}
                  ekanini va uni o&apos;zim tasdiqlayotganimni tushunaman (qo&apos;l
                  ishorasi orqali to&apos;lov tasdiqlanmaydi).
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[var(--teal)] px-4 py-3 text-sm font-extrabold text-white hover:bg-[var(--teal-hover)] disabled:opacity-60"
              >
                {submitting
                  ? "Rasmiylashtirilmoqda..."
                  : "Demo buyurtmani tasdiqlash"}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                <ShieldAlert className="h-3.5 w-3.5 text-[var(--teal)]" />
                Haqiqiy to&apos;lov amalga oshirilmaydi
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
