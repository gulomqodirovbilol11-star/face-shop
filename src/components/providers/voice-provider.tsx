"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useShop } from "./shop-provider";
import {
  parseVoiceCommandFallback,
  type VoiceAction,
  type VoiceCommandResponse,
} from "@/lib/voice-intent";
import { formatUzs } from "@/lib/format";

export type VoiceStatus = "idle" | "listening" | "processing" | "speaking";
export type VoiceEngineSource = "gemini" | "fallback" | null;

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

interface VoiceContextValue {
  status: VoiceStatus;
  isPanelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  transcript: string;
  reply: string;
  engineSource: VoiceEngineSource;
  ttsEnabled: boolean;
  setTtsEnabled: (enabled: boolean) => void;
  awaitingOrderConfirm: boolean;
  errorMessage: string | null;
  toggleListening: () => void;
  stopAll: () => void;
  submitTextCommand: (text: string) => Promise<void>;
  confirmPendingOrder: () => Promise<void>;
  cancelPendingOrder: () => void;
  speak: (text: string) => Promise<void>;
  registerEntryModalOpener: (fn: () => void) => void;
  registerOrderConfirmHandler: (fn: (() => Promise<boolean>) | null) => void;
}

const MAX_RECORD_MS = 10_000;

const VoiceContext = createContext<VoiceContextValue | null>(null);

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    catalogProducts,
    cart,
    addToCart,
    removeCartItem,
    clearCart,
    toggleFavorite,
    setSearchQuery,
    setSelectedProductIndex,
    refreshCart,
  } = useShop();

  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [isPanelOpen, setPanelOpen] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [engineSource, setEngineSource] = useState<VoiceEngineSource>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [awaitingOrderConfirm, setAwaitingOrderConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsObjectUrlRef = useRef<string | null>(null);
  const geminiAudioFailedRef = useRef(false);

  const entryModalOpenerRef = useRef<(() => void) | null>(null);
  const orderConfirmHandlerRef = useRef<(() => Promise<boolean>) | null>(null);
  const awaitingConfirmRef = useRef(false);
  const ttsEnabledRef = useRef(true);
  const catalogRef = useRef(catalogProducts);
  const cartRef = useRef(cart);

  useEffect(() => {
    awaitingConfirmRef.current = awaitingOrderConfirm;
  }, [awaitingOrderConfirm]);

  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  useEffect(() => {
    catalogRef.current = catalogProducts;
  }, [catalogProducts]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const clearAutoStop = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
  }, []);

  const stopTts = useCallback(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.src = "";
      ttsAudioRef.current = null;
    }
    if (ttsObjectUrlRef.current) {
      URL.revokeObjectURL(ttsObjectUrlRef.current);
      ttsObjectUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const releaseMicStream = useCallback(() => {
    clearAutoStop();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, [clearAutoStop]);

  const stopAll = useCallback(() => {
    clearAutoStop();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    releaseMicStream();
    stopTts();
    setStatus("idle");
  }, [clearAutoStop, releaseMicStream, stopTts]);

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  const speakBrowserFallback = useCallback((text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        resolve();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.02;
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => v.lang.toLowerCase().startsWith("uz")) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("tr")) ||
          voices.find((v) => v.lang.toLowerCase().startsWith("ru")) ||
          voices[0];
        if (preferred) {
          utter.voice = preferred;
          utter.lang = preferred.lang;
        } else {
          utter.lang = "uz-UZ";
        }
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }, []);

  const speak = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || !ttsEnabledRef.current) return;

      stopTts();
      setStatus("speaking");

      try {
        const res = await fetch("/api/voice/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean.slice(0, 390) }),
        });

        const isFallback = res.headers.get("X-Voice-Fallback") === "true";
        const contentType = res.headers.get("content-type") || "";

        if (res.ok && !isFallback && contentType.startsWith("audio/")) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          ttsObjectUrlRef.current = url;
          const audio = new Audio(url);
          ttsAudioRef.current = audio;

          await new Promise<void>((resolve) => {
            audio.onended = () => resolve();
            audio.onerror = () => resolve();
            void audio.play().catch(() => resolve());
          });

          if (ttsObjectUrlRef.current === url) {
            URL.revokeObjectURL(url);
            ttsObjectUrlRef.current = null;
          }
          ttsAudioRef.current = null;
          setStatus((prev) => (prev === "speaking" ? "idle" : prev));
          return;
        }
      } catch {
        // Fallback to browser synthesis
      }

      await speakBrowserFallback(clean);
      setStatus((prev) => (prev === "speaking" ? "idle" : prev));
    },
    [speakBrowserFallback, stopTts]
  );

  const confirmPendingOrder = useCallback(async () => {
    const handler = orderConfirmHandlerRef.current;
    if (handler) {
      const ok = await handler();
      if (ok) {
        setAwaitingOrderConfirm(false);
        const msg = "Demo buyurtmangiz muvaffaqiyatli tasdiqlandi!";
        setReply(msg);
        await speak(msg);
      } else {
        const msg =
          "Iltimos, savat sahifasida ism va email maydonlarini to'ldirib, tasdiqlash tugmasini bosing.";
        setReply(msg);
        toast.info(msg);
        await speak(msg);
      }
      return;
    }

    router.push("/cart");
    const msg =
      "Savat sahifasida ism va emailni tekshirib, demo buyurtmani tasdiqlang.";
    setReply(msg);
    await speak(msg);
  }, [router, speak]);

  const cancelPendingOrder = useCallback(() => {
    setAwaitingOrderConfirm(false);
    const msg = "Buyurtma bekor qilindi. Savatingiz o'zgarishsiz qoldi.";
    setReply(msg);
    toast.info("Ovozli tasdiqlash bekor qilindi");
    void speak(msg);
  }, [speak]);

  const executeActions = useCallback(
    async (actions: VoiceAction[], suggestedReply: string): Promise<string> => {
      const products = catalogRef.current;
      let finalReply = suggestedReply;
      let addedSummary: { name: string; priceUzs: number; qty: number } | null = null;
      let shouldPromptConfirm = false;

      for (const action of actions) {
        if (action.type === "add_to_cart") {
          const prod = products.find((p) => p.slug === action.productSlug);
          if (prod) {
            await addToCart(prod, action.quantity);
            addedSummary = {
              name: prod.name,
              priceUzs: prod.priceUzs,
              qty: action.quantity,
            };
          }
        } else if (action.type === "remove_from_cart") {
          const item = cartRef.current.items.find(
            (ci) => ci.product.slug === action.productSlug
          );
          if (item) {
            await removeCartItem(item.id);
          } else {
            toast.info("Bu mahsulot savatda topilmadi");
          }
        } else if (action.type === "clear_cart") {
          await clearCart();
          setAwaitingOrderConfirm(false);
          toast.info("Savat tozalandi");
        } else if (action.type === "toggle_favorite") {
          const prod = products.find((p) => p.slug === action.productSlug);
          if (prod) await toggleFavorite(prod);
        } else if (action.type === "select_product") {
          const idx = products.findIndex((p) => p.slug === action.productSlug);
          if (idx >= 0) {
            setSelectedProductIndex(idx);
            const el = document.querySelector(`[data-product-slug="${action.productSlug}"]`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            } else {
              router.push(`/products/${action.productSlug}`);
            }
          }
        } else if (action.type === "search_products") {
          setSearchQuery(action.query);
          router.push("/#katalog");
        } else if (action.type === "open_cart") {
          router.push("/cart");
        } else if (action.type === "open_favorites") {
          router.push("/favorites");
        } else if (action.type === "open_profile") {
          router.push("/profile");
        } else if (action.type === "open_home") {
          router.push("/");
        } else if (action.type === "open_entry_modal") {
          entryModalOpenerRef.current?.();
        } else if (action.type === "prompt_checkout_confirm") {
          shouldPromptConfirm = true;
        } else if (action.type === "confirm_checkout") {
          if (awaitingConfirmRef.current) {
            await confirmPendingOrder();
            return "";
          }
        } else if (action.type === "cancel_checkout") {
          cancelPendingOrder();
          return "";
        }
      }

      if (shouldPromptConfirm) {
        await refreshCart();
        setAwaitingOrderConfirm(true);
        router.push("/cart");
        if (addedSummary) {
          finalReply = `${addedSummary.name} (${addedSummary.qty} dona, ${formatUzs(
            addedSummary.priceUzs * addedSummary.qty
          )}) savatga qo'shildi. Demo buyurtmani tasdiqlaysizmi?`;
        }
      }

      return finalReply;
    },
    [
      addToCart,
      cancelPendingOrder,
      clearCart,
      confirmPendingOrder,
      refreshCart,
      removeCartItem,
      router,
      setSearchQuery,
      setSelectedProductIndex,
      toggleFavorite,
    ]
  );

  const handleCommandResult = useCallback(
    async (result: VoiceCommandResponse) => {
      setTranscript(result.transcript);
      setEngineSource(result.source);
      setErrorMessage(null);
      const replyText = await executeActions(result.actions, result.replyUz);
      if (replyText) {
        setReply(replyText);
        await speak(replyText);
      } else {
        setStatus("idle");
      }
    },
    [executeActions, speak]
  );

  const submitTextCommand = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      stopTts();
      setPanelOpen(true);
      setErrorMessage(null);
      setTranscript(text);
      setStatus("processing");

      try {
        const res = await fetch("/api/voice/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            awaitingOrderConfirm: awaitingConfirmRef.current,
          }),
        });
        const data = (await res.json()) as VoiceCommandResponse & {
          error?: string;
        };
        if (res.ok && Array.isArray(data.actions)) {
          await handleCommandResult(data);
          return;
        }
      } catch {
        // Fallback locally
      }

      const fallback = parseVoiceCommandFallback(text, catalogRef.current, {
        awaitingOrderConfirm: awaitingConfirmRef.current,
      });
      await handleCommandResult(fallback);
    },
    [handleCommandResult, stopTts]
  );

  const startBrowserSpeechFallback = useCallback((): boolean => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage(
        "Brauzeringiz ovozni aniqlashni qo'llab-quvvatlamaydi. Quyidagi matn maydoniga yozing."
      );
      setStatus("idle");
      return false;
    }

    try {
      const rec = new Ctor();
      rec.lang = "uz-UZ";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      recognitionRef.current = rec;

      let gotResult = false;
      rec.onresult = (ev) => {
        gotResult = true;
        const phrase = ev.results?.[0]?.[0]?.transcript || "";
        if (phrase.trim()) {
          void submitTextCommand(phrase);
        } else {
          setStatus("idle");
        }
      };
      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setErrorMessage(
            "Mikrofon ruxsati rad etildi. Quyidagi matn maydonidan foydalaning."
          );
        } else if (!gotResult) {
          setErrorMessage("Ovoz aniqlanmadi. Qaytadan urinib ko'ring.");
        }
        setStatus("idle");
      };
      rec.onend = () => {
        recognitionRef.current = null;
        if (!gotResult) {
          setStatus((prev) => (prev === "listening" ? "idle" : prev));
        }
      };

      setStatus("listening");
      setErrorMessage(null);
      rec.start();
      return true;
    } catch {
      setStatus("idle");
      return false;
    }
  }, [submitTextCommand]);

  const sendRecordedAudio = useCallback(
    async (blob: Blob) => {
      if (blob.size < 300) {
        setStatus("idle");
        return;
      }

      setStatus("processing");
      setErrorMessage(null);

      try {
        const form = new FormData();
        form.append("audio", blob, "voice-command.webm");
        form.append("awaitingOrderConfirm", awaitingConfirmRef.current ? "true" : "false");

        const res = await fetch("/api/voice/command", {
          method: "POST",
          body: form,
        });
        const data = (await res.json()) as VoiceCommandResponse & {
          fallbackRequired?: boolean;
          reason?: string;
        };

        if (res.ok && !data.fallbackRequired && Array.isArray(data.actions)) {
          await handleCommandResult(data);
          return;
        }

        if (data.fallbackRequired) {
          if (data.reason === "NO_API_KEY") {
            geminiAudioFailedRef.current = true;
          }
          setEngineSource("fallback");
          setErrorMessage(
            "Gemini API kaliti ulanmagan yoki band. Brauzer ovozli rejimi ishlatiladi — tugmani yana bosing."
          );
          setStatus("idle");
          return;
        }
      } catch {
        setErrorMessage("Tarmoq xatoligi — qaytadan urinib ko'ring.");
      }
      setStatus("idle");
    },
    [handleCommandResult]
  );

  const startListening = useCallback(async () => {
    stopTts();
    setPanelOpen(true);
    setErrorMessage(null);

    // If Gemini API already reported missing key, go straight to browser Web Speech API
    if (geminiAudioFailedRef.current && getSpeechRecognitionCtor()) {
      startBrowserSpeechFallback();
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      startBrowserSpeechFallback();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mime });
        audioChunksRef.current = [];
        releaseMicStream();
        void sendRecordedAudio(blob);
      };

      setStatus("listening");
      recorder.start();

      // Hard limit: button-only recording auto-stops after 10 seconds
      autoStopTimerRef.current = setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
          mediaRecorderRef.current.stop();
        }
      }, MAX_RECORD_MS);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setErrorMessage(
          "Mikrofon ruxsati rad etildi. Quyidagi matn maydonidan buyruq yozishingiz mumkin."
        );
        setStatus("idle");
        return;
      }
      startBrowserSpeechFallback();
    }
  }, [releaseMicStream, sendRecordedAudio, startBrowserSpeechFallback, stopTts]);

  const toggleListening = useCallback(() => {
    if (status === "speaking") {
      stopTts();
      setStatus("idle");
      return;
    }
    if (status === "listening") {
      clearAutoStop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
        return;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        return;
      }
      setStatus("idle");
      return;
    }
    if (status === "processing") return;
    void startListening();
  }, [clearAutoStop, startListening, status, stopTts]);

  const registerEntryModalOpener = useCallback((fn: () => void) => {
    entryModalOpenerRef.current = fn;
  }, []);

  const registerOrderConfirmHandler = useCallback(
    (fn: (() => Promise<boolean>) | null) => {
      orderConfirmHandlerRef.current = fn;
    },
    []
  );

  return (
    <VoiceContext.Provider
      value={{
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
        stopAll,
        submitTextCommand,
        confirmPendingOrder,
        cancelPendingOrder,
        speak,
        registerEntryModalOpener,
        registerOrderConfirmHandler,
      }}
    >
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice VoiceProvider ichida ishlatilishi kerak");
  return ctx;
}
