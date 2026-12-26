"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useVoice } from "@/components/providers/voice-provider";
import { cn } from "@/lib/format";

export function VoiceAssistant() {
  const {
    status,
    isPanelOpen,
    setPanelOpen,
    transcript,
    reply,
    engineSource,
    ttsEnabled,
    setTtsEnabled,
    awaitingOrderConfirm,
    errorMessage,
    toggleListening,
    submitTextCommand,
    confirmPendingOrder,
    cancelPendingOrder,
  } = useVoice();

  const [textInput, setTextInput] = useState("");

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = textInput.trim();
    if (!val) return;
    setTextInput("");
    await submitTextCommand(val);
  };

  if (!isPanelOpen && status === "idle" && !awaitingOrderConfirm) {
    return null;
  }

  return (
    <div className="fixed bottom-3 left-3 z-40 w-[calc(100vw-24px)] max-w-[330px] sm:bottom-5 sm:left-5">
      <div className="glass-panel rounded-2xl shadow-xl shadow-slate-900/15 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={toggleListening}
              aria-label={
                status === "listening" ? "Yozishni to'xtatish" : "Ovozli buyruq berish"
              }
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all",
                status === "listening"
                  ? "bg-rose-600 text-white animate-pulse"
                  : status === "processing"
                    ? "bg-amber-500 text-slate-950"
                    : status === "speaking"
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-[var(--teal)] text-white hover:bg-[var(--teal-hover)]"
              )}
            >
              {status === "listening" ? (
                <MicOff className="h-4 w-4" />
              ) : status === "processing" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status === "speaking" ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-bold">Ovozli Yordamchi</span>
                {engineSource && (
                  <span className="rounded-md bg-[var(--teal-soft)] px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase text-[var(--teal)]">
                    {engineSource === "gemini" ? "Gemini" : "Local"}
                  </span>
                )}
              </div>
              <span className="block truncate font-mono-tech text-[10px] text-[var(--ink-muted)]">
                {status === "listening"
                  ? "Tinglanmoqda... (to'xtatish uchun bosing)"
                  : status === "processing"
                    ? "Tahlil qilinmoqda..."
                    : status === "speaking"
                      ? "Gapirilmoqda..."
                      : "Tayyor — tugmani bosing"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTtsEnabled(!ttsEnabled)}
              title={ttsEnabled ? "Ovozli javobni o'chirish" : "Ovozli javobni yoqish"}
              aria-label={ttsEnabled ? "TTS o'chirish" : "TTS yoqish"}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              {ttsEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Yopish"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 space-y-2.5">
          {errorMessage && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-snug text-amber-700 dark:text-amber-300">
              {errorMessage}
            </p>
          )}

          {transcript && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2">
              <span className="block font-mono-tech text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                Siz:
              </span>
              <p className="text-xs font-medium text-[var(--ink)]">{transcript}</p>
            </div>
          )}

          {reply && (
            <div className="rounded-xl bg-[var(--teal-soft)] px-2.5 py-2">
              <span className="block font-mono-tech text-[9px] uppercase tracking-wider text-[var(--teal)]">
                Javob:
              </span>
              <p className="text-xs font-semibold text-[var(--ink)]">{reply}</p>
            </div>
          )}

          {/* 2-A Explicit Confirmation Bar */}
          {awaitingOrderConfirm && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-2.5 space-y-2">
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Demo buyurtmani tasdiqlaysizmi?
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void confirmPendingOrder()}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tasdiqlayman
                </button>
                <button
                  type="button"
                  onClick={cancelPendingOrder}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--surface-muted)]"
                >
                  Yo&apos;q
                </button>
              </div>
            </div>
          )}

          {/* Quick Mic Toggle Button */}
          <button
            type="button"
            onClick={toggleListening}
            disabled={status === "processing"}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors disabled:opacity-60",
              status === "listening"
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-[var(--teal)] text-white hover:bg-[var(--teal-hover)]"
            )}
          >
            {status === "listening" ? (
              <>
                <MicOff className="h-3.5 w-3.5" />
                Yozishni to&apos;xtatish va bajarish
              </>
            ) : status === "processing" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Buyruq tahlil qilinmoqda...
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                Gapirish (Push-to-talk)
              </>
            )}
          </button>

          {/* Text fallback input */}
          <form onSubmit={handleTextSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder='Masalan: "AirBuds ni savatga qo&#39;sh"'
              aria-label="Matnli buyruq"
              className="h-9 flex-1 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs focus:border-[var(--teal)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || status === "processing"}
              aria-label="Buyruqni yuborish"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--teal)] hover:border-[var(--teal)] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          <p className="text-[10px] leading-snug text-[var(--ink-muted)]">
            Faqat tugma bosilganda tinglaydi. Buyurtma 2-bosqich tasdig&apos;i bilan
            rasmiylashtiriladi.
          </p>
        </div>
      </div>
    </div>
  );
}
