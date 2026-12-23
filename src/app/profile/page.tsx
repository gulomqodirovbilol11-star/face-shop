"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  Fingerprint,
  LogOut,
  Package,
  ShieldCheck,
  Square,
  Trash2,
  UserCheck,
} from "lucide-react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { toast } from "sonner";
import { useShop } from "@/components/providers/shop-provider";
import { useVision } from "@/components/providers/vision-provider";
import { CameraStage } from "@/components/vision/camera-stage";
import { formatUzs } from "@/lib/format";
import type { OrderDTO, PasskeyDTO, SessionUserDTO } from "@/types/shop";

export default function ProfilePage() {
  const { user, savedDemoProfiles, loginDemo, logout, setUserDirect } = useShop();
  const { mode, facePresent, startFaceDetection, stopCamera } = useVision();

  const [name, setName] = useState("Demo Ali");
  const [email, setEmail] = useState("ali@example.com");
  const [deviceName, setDeviceName] = useState("Mening qurilmam");
  const [busy, setBusy] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeyDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const loadAccountData = useCallback(async () => {
    try {
      const [ordRes, pkRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        user ? fetch("/api/auth/passkeys", { cache: "no-store" }) : null,
      ]);
      if (ordRes.ok) {
        const d = (await ordRes.json()) as { orders: OrderDTO[] };
        setOrders(d.orders);
      }
      if (pkRes && pkRes.ok) {
        const p = (await pkRes.json()) as { passkeys: PasskeyDTO[] };
        setPasskeys(p.passkeys);
      } else {
        setPasskeys([]);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await loginDemo(name, email);
    setBusy(false);
    void loadAccountData();
  };

  const handleRegisterPasskey = async () => {
    setBusy(true);
    try {
      const optRes = await fetch("/api/auth/webauthn/register-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, deviceName }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        toast.error(optData.error || "Passkey tayyorlashda xatolik");
        return;
      }
      const attResp = await startRegistration({ optionsJSON: optData.options });
      const verRes = await fetch("/api/auth/webauthn/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, deviceName, response: attResp }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) {
        toast.error(verData.error || "Passkey tasdiqlanmadi");
        return;
      }
      setUserDirect(verData.user as SessionUserDTO);
      toast.success("Passkey / Face ID muvaffaqiyatli qo'shildi!");
      void loadAccountData();
    } catch (err) {
      toast.error(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Passkey jarayoni bekor qilindi"
          : "Qurilmangiz WebAuthn/Passkey ni qo'llab-quvvatlamasligi mumkin"
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setBusy(true);
    try {
      const optRes = await fetch("/api/auth/webauthn/login-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(email ? { email } : {}),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        toast.error(optData.error || "Avval Passkey ulang");
        return;
      }
      const authResp = await startAuthentication({ optionsJSON: optData.options });
      const verRes = await fetch("/api/auth/webauthn/login-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: authResp,
          challenge: optData.options.challenge,
        }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) {
        toast.error(verData.error || "Kirish muvaffaqiyatsiz");
        return;
      }
      setUserDirect(verData.user as SessionUserDTO);
      toast.success(`Xush kelibsiz, ${verData.user.name}!`);
      void loadAccountData();
    } catch (err) {
      toast.error(
        err instanceof Error && err.name === "NotAllowedError"
          ? "Passkey kirish bekor qilindi"
          : "Passkey orqali kirib bo'lmadi"
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    const res = await fetch(`/api/auth/passkeys/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPasskeys((prev) => prev.filter((p) => p.id !== id));
      toast.info("Passkey o'chirildi");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono-tech text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
            Profil va Xavfsizlik
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {user ? `Xush kelibsiz, ${user.name}!` : "Profilga kirish"}
          </h1>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold hover:border-rose-400 hover:text-rose-500"
          >
            <LogOut className="h-4 w-4" />
            Chiqish
          </button>
        )}
      </div>

      {/* Top Grid: Camera Presence + Auth Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Camera Detection Card */}
        <section className="bento-card p-5 space-y-4 lg:col-span-5 min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Kamera tekshiruvi</h2>
            <span className="font-mono-tech text-[11px] font-bold text-[var(--teal)]">
              MediaPipe
            </span>
          </div>

          <CameraStage />

          <div className="flex gap-2">
            {mode !== "face" ? (
              <button
                type="button"
                onClick={() => void startFaceDetection()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)]"
              >
                <Camera className="h-4 w-4" />
                Yuz detektorini yoqish
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop (oqimni to&apos;xtatish)
              </button>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--ink-muted)] leading-relaxed">
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" />
              <span>
                Kamera yuz borligini tekshiradi, lekin shaxsni isbotlamaydi. Rasm,
                yuz vektori yoki biometrik ma&apos;lumot saqlanmaydi.
              </span>
            </p>
          </div>
        </section>

        {/* Demo & WebAuthn Passkey Card */}
        <section className="bento-card p-5 space-y-5 lg:col-span-7 min-w-0">
          <div>
            <h2 className="text-base font-extrabold">
              Demo profil va WebAuthn / Passkey
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Haqiqiy Face ID / Windows Hello / Touch ID uchun Passkey ishlating
              (serverda bir martalik challenge tekshiriladi).
            </p>
          </div>

          {savedDemoProfiles.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                Saqlangan demo profillar (localStorage):
              </span>
              <div className="flex flex-wrap gap-2">
                {savedDemoProfiles.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => {
                      setName(p.name);
                      setEmail(p.email);
                    }}
                    className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)]"
                  >
                    {p.name} ({p.email})
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleDemoLogin} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Ism</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                Qurilma nomi (Passkey uchun)
              </label>
              <input
                type="text"
                value={deviceName}
                onChange={(e) => setDeviceName(e.target.value)}
                placeholder="Windows Hello Laptop"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)] disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              {facePresent
                ? "Demo kirishni tasdiqlash"
                : "Demo profilga kirish"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handlePasskeyLogin()}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#0b132b] px-4 py-2.5 text-sm font-bold text-teal-300 hover:bg-slate-800 dark:bg-teal-500/20 dark:border dark:border-teal-400/40 disabled:opacity-60"
            >
              <Fingerprint className="h-4 w-4" />
              Passkey bilan kirish
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRegisterPasskey()}
              className="sm:col-span-2 rounded-xl border border-[var(--teal)] px-4 py-2.5 text-sm font-bold text-[var(--teal)] hover:bg-[var(--teal-soft)] disabled:opacity-60"
            >
              Ushbu qurilmada yangi Passkey / Face ID ulash
            </button>
          </form>

          {/* Registered Passkeys */}
          {user && (
            <div className="border-t border-[var(--border)] pt-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                Ulangan Passkey lar ({passkeys.length})
              </h3>
              {passkeys.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)]">
                  Hozircha Passkey ulanmagan. Yuqoridagi tugma orqali xavfsiz
                  qurilma kalitini qo&apos;shishingiz mumkin.
                </p>
              ) : (
                <div className="space-y-2">
                  {passkeys.map((pk) => (
                    <div
                      key={pk.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Fingerprint className="h-4 w-4 shrink-0 text-[var(--teal)]" />
                        <span className="truncate font-semibold">
                          {pk.deviceName || "Qurilma Passkey"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeletePasskey(pk.id)}
                        className="text-[var(--ink-muted)] hover:text-rose-500"
                        aria-label="Passkey o'chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Order History */}
      <section className="bento-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-[var(--teal)]" />
          <h2 className="text-base font-extrabold">
            Buyurtmalar tarixi ({orders.length})
          </h2>
        </div>

        {orders.length === 0 ? (
          <p className="text-sm text-[var(--ink-muted)]">
            Hozircha demo buyurtmalar yo&apos;q. Savat sahifasidan buyurtma
            berishingiz mumkin.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-xs font-extrabold text-[var(--teal)]">
                    #{order.orderNumber}
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {order.status}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[var(--ink-muted)]">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="font-mono-tech font-semibold shrink-0 text-[var(--ink)]">
                        {formatUzs(item.priceUzs * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm font-extrabold">
                  <span>Jami</span>
                  <span className="font-mono-tech text-[var(--teal)]">
                    {formatUzs(order.totalUzs)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
