"use client";

import { useEffect, useRef } from "react";
import { ShieldAlert, VideoOff } from "lucide-react";
import { useVision } from "@/components/providers/vision-provider";
import { cn } from "@/lib/format";

interface CameraStageProps {
  compact?: boolean;
  className?: string;
}

export function CameraStage({ compact = false, className }: CameraStageProps) {
  const {
    mode,
    status,
    errorMessage,
    facePresent,
    faceCount,
    faceBox,
    attachVideoElement,
    detachVideoElement,
    stream,
  } = useVision();
  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = localVideoRef.current;
    attachVideoElement(el);
    return () => {
      detachVideoElement(el);
    };
  }, [attachVideoElement, detachVideoElement, stream]);

  const statusLabel = (() => {
    switch (status) {
      case "loading_model":
        return "AI model yuklanmoqda...";
      case "requesting_camera":
        return "Kamera ruxsati so'ralmoqda...";
      case "paused":
        return "Pauza holatida";
      case "denied":
        return "Kamera ruxsati rad etildi";
      case "model_error":
        return "Model yuklanmadi";
      case "unsupported":
        return "Kamera qo'llab-quvvatlanmaydi";
      case "active":
        if (mode === "face") {
          return facePresent
            ? `Yuz mavjud (${faceCount} ta)`
            : "Yuz mavjud emas";
        }
        return "Qo'l ishoralari kuzatilmoqda";
      default:
        return "Kamera o'chiq";
    }
  })();

  const hasLiveVideo =
    stream !== null &&
    (status === "active" || status === "loading_model" || status === "paused");

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#060d1a]",
        compact ? "aspect-[4/3]" : "aspect-[4/3] max-h-[300px]",
        className
      )}
    >
      <video
        ref={localVideoRef}
        playsInline
        muted
        autoPlay
        className={cn(
          "h-full w-full object-cover -scale-x-100 transition-opacity duration-200",
          hasLiveVideo ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Idle / Error placeholder */}
      {!hasLiveVideo && (
        <div className="tech-grid-bg absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-slate-200">
          {status === "denied" || status === "model_error" || status === "unsupported" ? (
            <ShieldAlert className="mb-2 h-8 w-8 text-amber-400" />
          ) : (
            <VideoOff className="mb-2 h-8 w-8 text-teal-400/80" />
          )}
          <p className="text-xs font-semibold sm:text-sm">{statusLabel}</p>
          {errorMessage && (
            <p className="mt-1 max-w-xs text-[11px] text-slate-400 leading-relaxed">
              {errorMessage}
            </p>
          )}
        </div>
      )}

      {/* Subtle scan line while active */}
      {status === "active" && mode === "face" && !facePresent && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="scan-line h-0.5 w-full bg-gradient-to-r from-transparent via-teal-400 to-transparent" />
        </div>
      )}

      {/* Emerald Bounding Box overlay (mirrored X to match video) */}
      {status === "active" && mode === "face" && facePresent && faceBox && (
        <div
          className="pointer-events-none absolute rounded-xl border-2 border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.45)] transition-all duration-100"
          style={{
            left: `${Math.max(2, (1 - faceBox.x - faceBox.width) * 100)}%`,
            top: `${Math.max(2, faceBox.y * 100)}%`,
            width: `${Math.min(96, faceBox.width * 100)}%`,
            height: `${Math.min(96, faceBox.height * 100)}%`,
          }}
        >
          <span className="absolute -top-6 left-0 whitespace-nowrap rounded-md bg-emerald-500 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-slate-950">
            Yuz mavjud • {Math.round(faceBox.score * 100)}%
          </span>
        </div>
      )}

      {/* Status pill */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-tech text-[11px] font-semibold backdrop-blur-md",
            status === "active" && facePresent && mode === "face"
              ? "bg-emerald-500/90 text-slate-950"
              : status === "active"
                ? "bg-slate-900/80 text-teal-300 border border-teal-500/40"
                : status === "paused"
                  ? "bg-amber-500/90 text-slate-950"
                  : "bg-slate-900/80 text-slate-300"
          )}
        >
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              status === "active"
                ? facePresent || mode === "gesture"
                  ? "bg-emerald-300 animate-pulse"
                  : "bg-amber-300"
                : "bg-slate-500"
            )}
          />
          <span className="truncate">{statusLabel}</span>
        </span>

        {hasLiveVideo && (
          <span className="rounded-full bg-slate-900/75 px-2 py-1 font-mono-tech text-[10px] text-slate-300 backdrop-blur-md">
            320×240
          </span>
        )}
      </div>
    </div>
  );
}
