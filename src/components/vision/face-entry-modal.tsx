"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  Fingerprint,
  ShieldCheck,
  Square,
  UserCheck,
  X,
} from "lucide-react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { toast } from "sonner";
import { useVision } from "@/components/providers/vision-provider";
import { useShop } from "@/components/providers/shop-provider";
import { CameraStage } from "./camera-stage";
import type { SessionUserDTO } from "@/types/shop";

export function FaceEntryModal() {
  const {
    isEntryModalOpen,
    closeEntryModal,
    mode,
    facePresent,
    startFaceDetection,
    stopCamera,
  } = useVision();
  const {
    user,
    savedDemoProfiles,
    loginDemo,
    setUserDirect,
  } = useShop();

  const [tab, setTab] = useState<"demo" | "passkey">("demo");
  const [name, setName] = useState("Demo Ali");
  const [email, setEmail] = useState("ali@example.com");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  if (!isEntryModalOpen) return null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === "passkey") {
      void handlePasskeyLogin();
      return;
    }
    void handleDemoSubmit();
  };

  const handleDemoSubmit = async () => {
    setSubmitting(true);
    const logged = await loginDemo(name, email);
    setSubmitting(false);
    if (logged) {
      closeEntryModal();
    }
  };

  const handlePasskeyRegister = async () => {
    setSubmitting(true);
    try {
      const optRes = await fetch("/api/auth/webauthn/register-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          deviceName: "Brauzer Passkey",
        }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        toast.error(optData.error || "Passkey tayyorlab bo'lmadi");
        return;
      }

      const attResp = await startRegistration({ optionsJSON: optData.options });

      const verifyRes = await fetch("/api/auth/webauthn/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          deviceName: "Qurilma Passkey / Face ID",
          response: attResp,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        toast.error(verifyData.error || "Passkey tasdiqlanmadi");
        return;
      }

      setUserDirect(verifyData.user as SessionUserDTO);
      toast.success("Passkey muvaffaqiyatli ulandi!");
      closeEntryModal();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.name === "NotAllowedError"
            ? "Passkey jarayoni bekor qilindi."
            : err.message
          : "Passkey xatoligi";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setSubmitting(true);
    try {
      const optRes = await fetch("/api/auth/webauthn/login-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(email ? { email } : {}),
      });
      const optData = await optRes.json();
      if (!optRes.ok) {
        toast.error(optData.error || "Avval Passkey ro'yxatdan o'tkazing");
        return;
      }

      const authResp = await startAuthentication({ optionsJSON: optData.options });

      const verifyRes = await fetch("/api/auth/webauthn/login-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: authResp,
          challenge: optData.options.challenge,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        toast.error(verifyData.error || "Passkey bilan kirib bo'lmadi");
        return;
      }

      setUserDirect(verifyData.user as SessionUserDTO);
      toast.success(`Xush kelibsiz, ${verifyData.user.name}!`);
      closeEntryModal();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.name === "NotAllowedError"
            ? "Passkey kirish bekor qilindi."
            : err.message
          : "Passkey xatoligi";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Kamerali kirish va Passkey"
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-base font-extrabold sm:text-lg">
              Xush kelibsiz — Kamerali kirish
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Yuz mavjudligi tekshiruvi + WebAuthn/Passkey autentifikatsiyasi
            </p>
          </div>
          <button
            type="button"
            onClick={closeEntryModal}
            aria-label="Yopish"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-2">
          {/* Left: Camera Presence Check */}
          <div className="space-y-3 min-w-0">
            <CameraStage />

            <div className="flex gap-2">
              {mode !== "face" ? (
                <button
                  type="button"
                  onClick={() => void startFaceDetection()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-3 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)]"
                >
                  <Camera className="h-4 w-4" />
                  Kamerani yoqish
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[11px] text-[var(--ink-muted)] leading-relaxed">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" />
                <span>
                  <strong className="text-[var(--ink)]">Maxfiylik kafolati:</strong>{" "}
                  Kamera faqat yuz mavjudligini aniqlaydi, shaxsni isbotlamaydi.
                  Hech qanday rasm, yuz vektori yoki biometrik ma&apos;lumot
                  saqlanmaydi.
                </span>
              </p>
            </div>
          </div>

          {/* Right: Entry Forms */}
          <div className="space-y-4 min-w-0">
            <div className="grid grid-cols-2 rounded-xl bg-[var(--bg)] p-1 border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setTab("demo")}
                className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                  tab === "demo"
                    ? "bg-[var(--surface)] text-[var(--teal)] shadow-sm"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                Demo profil
              </button>
              <button
                type="button"
                onClick={() => setTab("passkey")}
                className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                  tab === "passkey"
                    ? "bg-[var(--surface)] text-[var(--teal)] shadow-sm"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                Passkey / Face ID
              </button>
            </div>

            {savedDemoProfiles.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                  Saqlangan demo profillar:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {savedDemoProfiles.map((p) => (
                    <button
                      key={p.email}
                      type="button"
                      onClick={() => {
                        setName(p.name);
                        setEmail(p.email);
                      }}
                      className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)]"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Ism</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Demo Ali"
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
                  placeholder="ali@example.com"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm focus:border-[var(--teal)] focus:outline-none"
                />
              </div>

              {tab === "demo" ? (
                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)] disabled:opacity-60"
                  >
                    <UserCheck className="h-4 w-4" />
                    {submitting ? "Tasdiqlanmoqda..." : "Kirishni tasdiqlash"}
                  </button>
                  <p className="text-center text-[11px] text-[var(--ink-muted)]">
                    {facePresent
                      ? "Yuz aniqlandi — endi kirishni alohida tugma bilan tasdiqlang."
                      : "Kamerasiz ham demo kirishni tasdiqlashingiz mumkin."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handlePasskeyLogin()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--teal)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)] disabled:opacity-60"
                  >
                    <Fingerprint className="h-4 w-4" />
                    Passkey / Face ID bilan kirish
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handlePasskeyRegister()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--teal)] px-4 py-2.5 text-sm font-bold text-[var(--teal)] hover:bg-[var(--teal-soft)] disabled:opacity-60"
                  >
                    Yangi Passkey ulash
                  </button>
                  <p className="text-center text-[11px] text-[var(--ink-muted)]">
                    Qurilmangizdagi Windows Hello, Touch ID, Face ID yoki PIN orqali
                    server challenge bilan tekshiriladi.
                  </p>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
