"use client";

import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Hand,
  Heart,
  Mic,
  Pause,
  Play,
  ScanFace,
  ShoppingBag,
  ShoppingCart,
  SkipBack,
  SkipForward,
  Square,
  RotateCcw,
} from "lucide-react";
import { useVision } from "@/components/providers/vision-provider";
import { useShop } from "@/components/providers/shop-provider";
import { useVoice } from "@/components/providers/voice-provider";
import { GESTURE_META, isActionableGesture } from "@/lib/gesture-engine";
import { cn } from "@/lib/format";
import { CameraStage } from "./camera-stage";

export function GestureHud() {
  const router = useRouter();
  const {
    mode,
    status,
    observedGesture,
    gestureState,
    isHudExpanded,
    setHudExpanded,
    startGestureControl,
    togglePause,
    stopCamera,
    openEntryModal,
    lastActionLabel,
    closePageByGesture,
  } = useVision();
  const {
    selectNextProduct,
    selectPreviousProduct,
    addSelectedProductToCart,
    toggleSelectedProductFavorite,
  } = useShop();
  const { toggleListening, setPanelOpen: setVoicePanelOpen } = useVoice();

  const progressPct = Math.round(gestureState.progress * 100);
  const currentMeta = isActionableGesture(observedGesture)
    ? GESTURE_META[observedGesture]
    : null;

  return (
    <div className="fixed bottom-3 right-3 z-40 w-[calc(100vw-24px)] max-w-[310px] sm:bottom-5 sm:right-5">
      <div className="glass-panel rounded-2xl shadow-xl shadow-slate-900/15 overflow-hidden">
        {/* Toggle Header */}
        <button
          type="button"
          onClick={() => setHudExpanded(!isHudExpanded)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[var(--surface-muted)]/60 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                mode === "gesture" && status === "active"
                  ? "bg-emerald-500 text-slate-950"
                  : mode !== "off"
                    ? "bg-[var(--teal)] text-white"
                    : "bg-[var(--teal-soft)] text-[var(--teal)]"
              )}
            >
              <Hand className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-xs font-bold">
                Gesture HUD
              </span>
              <span className="block truncate font-mono-tech text-[10px] text-[var(--ink-muted)]">
                {mode === "gesture"
                  ? status === "paused"
                    ? "Pauzada"
                    : currentMeta
                      ? `${currentMeta.fingers} • ${progressPct}%`
                      : "Qo'l kutilmoqda"
                  : mode === "face"
                    ? "Yuz rejimi faol"
                    : "Qo'l boshqaruvi o'chiq"}
              </span>
            </div>
          </div>
          {isHudExpanded ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          ) : (
            <ChevronUp className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
          )}
        </button>

        {/* Expanded Panel */}
        {isHudExpanded && (
          <div className="border-t border-[var(--border)] p-3 space-y-3">
            {mode === "gesture" && <CameraStage compact />}

            {/* 1-second Stability Progress Bar */}
            {mode === "gesture" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--ink)]">
                    {gestureState.needsNeutralReset ? (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <RotateCcw className="h-3 w-3" />
                        Qo&apos;lni neytral holatga qaytaring
                      </span>
                    ) : currentMeta ? (
                      currentMeta.label
                    ) : (
                      "Ishora kutilmoqda"
                    )}
                  </span>
                  <span className="font-mono-tech font-bold text-[var(--teal)]">
                    {progressPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-100",
                      gestureState.needsNeutralReset
                        ? "bg-amber-500"
                        : "bg-[var(--teal)]"
                    )}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                {lastActionLabel && (
                  <p className="truncate font-mono-tech text-[10px] text-[var(--ink-muted)]">
                    Oxirgi: {lastActionLabel}
                  </p>
                )}
              </div>
            )}

            {/* Camera Control Buttons */}
            <div className="flex items-center gap-1.5">
              {mode !== "gesture" ? (
                <button
                  type="button"
                  onClick={() => void startGestureControl()}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--teal)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--teal-hover)] transition-colors"
                >
                  <Hand className="h-3.5 w-3.5" />
                  Qo&apos;l kamerasini yoqish
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    {status === "paused" ? (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        Davom
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        Pauza
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-rose-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop
                  </button>
                </>
              )}
            </div>

            {/* Manual fallback buttons (har bir 9 ta qo'l ishorasi uchun oddiy tugma) */}
            <div>
              <p className="mb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Oddiy tugma bilan boshqaruv (9 ta)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={openEntryModal}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <ScanFace className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">5: Kirish</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectPreviousProduct()}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <SkipBack className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">1: Oldingi</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectNextProduct()}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <SkipForward className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">2: Keyingi</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleSelectedProductFavorite()}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <Heart className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">3: Sevimli</span>
                </button>
                <button
                  type="button"
                  onClick={() => void addSelectedProductToCart()}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <ShoppingCart className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">Pinch: Savat+</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVoicePanelOpen(true);
                    toggleListening();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <Mic className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">👍: Ovoz</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/cart")}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">🤘: Savat</span>
                </button>
                <button
                  type="button"
                  onClick={mode !== "off" ? togglePause : () => setHudExpanded(false)}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-[11px] font-semibold hover:border-[var(--teal)] hover:text-[var(--teal)] transition-colors"
                >
                  <Pause className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span className="truncate">Musht: Pauza</span>
                </button>
                <button
                  type="button"
                  onClick={closePageByGesture}
                  className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
                >
                  <span aria-hidden="true">🖕</span>
                  <span className="truncate">O&apos;rta barmoq: Sahifani yopish</span>
                </button>
              </div>
            </div>

            <p className="text-[10px] leading-snug text-[var(--ink-muted)]">
              1 soniya barqarorlik + neytral holatdan himoya faol. Ishoralar
              autentifikatsiya yoki to&apos;lovni tasdiqlamaydi.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
