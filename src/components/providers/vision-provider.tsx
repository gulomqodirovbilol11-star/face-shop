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
import {
  classifyHandLandmarks,
  createInitialGestureState,
  HOLD_DURATION_MS,
  stepGestureState,
  type ActionableGesture,
  type GestureState,
  type HandGesture,
} from "@/lib/gesture-engine";
import { useShop } from "./shop-provider";
import { useVoice } from "./voice-provider";

export type VisionMode = "off" | "face" | "gesture";
export type CameraStatus =
  | "idle"
  | "loading_model"
  | "requesting_camera"
  | "active"
  | "paused"
  | "denied"
  | "model_error"
  | "unsupported";

export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
}

interface VisionContextValue {
  mode: VisionMode;
  status: CameraStatus;
  errorMessage: string | null;
  facePresent: boolean;
  faceCount: number;
  faceBox: FaceBox | null;
  observedGesture: HandGesture;
  gestureState: GestureState;
  isEntryModalOpen: boolean;
  openEntryModal: () => void;
  closeEntryModal: () => void;
  isHudExpanded: boolean;
  setHudExpanded: (v: boolean) => void;
  startFaceDetection: () => Promise<void>;
  startGestureControl: () => Promise<void>;
  togglePause: () => void;
  stopCamera: () => void;
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  detachVideoElement: (el: HTMLVideoElement | null) => void;
  stream: MediaStream | null;
  lastActionLabel: string | null;
  isPageClosed: boolean;
  closePageByGesture: () => void;
  reopenPage: () => void;
}

const MEDIAPIPE_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const FACE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

// PDF Mission 05: kuchsiz kompyuterlar uchun 320x240, 5-10 FPS (~140ms interval)
const DETECT_INTERVAL_MS = 140;

const VisionContext = createContext<VisionContextValue | null>(null);

export function VisionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const {
    selectNextProduct,
    selectPreviousProduct,
    addSelectedProductToCart,
    toggleSelectedProductFavorite,
  } = useShop();
  const { toggleListening, stopAll, registerEntryModalOpener, setPanelOpen } = useVoice();

  const [mode, setMode] = useState<VisionMode>("off");
  const [status, setStatus] = useState<CameraStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facePresent, setFacePresent] = useState(false);
  const [faceCount, setFaceCount] = useState(0);
  const [faceBox, setFaceBox] = useState<FaceBox | null>(null);
  const [observedGesture, setObservedGesture] = useState<HandGesture>("NONE");
  const [gestureState, setGestureState] = useState<GestureState>(
    createInitialGestureState
  );
  const [isEntryModalOpen, setEntryModalOpen] = useState(false);
  const [isHudExpanded, setHudExpanded] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [lastActionLabel, setLastActionLabel] = useState<string | null>(null);
  const [isPageClosed, setPageClosed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const modeRef = useRef<VisionMode>("off");
  const pausedRef = useRef(false);
  const gestureStateRef = useRef<GestureState>(createInitialGestureState());
  const selectNextRef = useRef(selectNextProduct);
  const selectPrevRef = useRef(selectPreviousProduct);
  const addSelectedRef = useRef(addSelectedProductToCart);
  const toggleFavRef = useRef(toggleSelectedProductFavorite);
  const toggleVoiceRef = useRef(toggleListening);
  const stopVoiceRef = useRef(stopAll);
  const openVoicePanelRef = useRef(setPanelOpen);
  const routerRef = useRef(router);
  const closePageRef = useRef<() => void>(() => {});

  // Strict single-detector refs — never run both simultaneously!
  const faceDetectorRef = useRef<
    import("@mediapipe/tasks-vision").FaceDetector | null
  >(null);
  const handLandmarkerRef = useRef<
    import("@mediapipe/tasks-vision").HandLandmarker | null
  >(null);

  useEffect(() => {
    selectNextRef.current = selectNextProduct;
  }, [selectNextProduct]);

  useEffect(() => {
    selectPrevRef.current = selectPreviousProduct;
  }, [selectPreviousProduct]);

  useEffect(() => {
    addSelectedRef.current = addSelectedProductToCart;
  }, [addSelectedProductToCart]);

  useEffect(() => {
    toggleFavRef.current = toggleSelectedProductFavorite;
  }, [toggleSelectedProductFavorite]);

  useEffect(() => {
    toggleVoiceRef.current = toggleListening;
  }, [toggleListening]);

  useEffect(() => {
    stopVoiceRef.current = stopAll;
  }, [stopAll]);

  useEffect(() => {
    openVoicePanelRef.current = setPanelOpen;
  }, [setPanelOpen]);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    registerEntryModalOpener(() => setEntryModalOpen(true));
  }, [registerEntryModalOpener]);

  const stopLoop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
    if (hiddenVideoRef.current) {
      hiddenVideoRef.current.srcObject = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopLoop();
    stopStream();
    modeRef.current = "off";
    pausedRef.current = false;
    setMode("off");
    setStatus("idle");
    setErrorMessage(null);
    setFacePresent(false);
    setFaceCount(0);
    setFaceBox(null);
    setObservedGesture("NONE");
    const reset = createInitialGestureState();
    gestureStateRef.current = reset;
    setGestureState(reset);
  }, [stopLoop, stopStream]);

  useEffect(() => {
    return () => {
      stopLoop();
      stopStream();
      faceDetectorRef.current?.close();
      handLandmarkerRef.current?.close();
    };
  }, [stopLoop, stopStream]);

  const attachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current) {
      el.srcObject = streamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  const detachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    if (el && videoRef.current === el) {
      el.srcObject = null;
      videoRef.current = null;
    }
  }, []);

  const getActiveVideo = () => {
    const visible = videoRef.current;
    if (visible && visible.readyState >= 2) return visible;
    const hidden = hiddenVideoRef.current;
    if (hidden && hidden.readyState >= 2) return hidden;
    return null;
  };

  const acquireCameraStream = useCallback(async (): Promise<MediaStream | null> => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setStatus("unsupported");
      setErrorMessage(
        "Brauzeringiz kamerani qo'llab-quvvatlamaydi. Oddiy tugmalardan foydalaning."
      );
      return null;
    }

    setStatus("requesting_camera");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320, max: 640 },
          height: { ideal: 240, max: 480 },
          facingMode: "user",
        },
        audio: false,
      });

      streamRef.current = media;
      setStream(media);

      if (!hiddenVideoRef.current) {
        const hv = document.createElement("video");
        hv.playsInline = true;
        hv.muted = true;
        hiddenVideoRef.current = hv;
      }
      hiddenVideoRef.current.srcObject = media;
      await hiddenVideoRef.current.play().catch(() => {});

      if (videoRef.current) {
        videoRef.current.srcObject = media;
        await videoRef.current.play().catch(() => {});
      }

      return media;
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setStatus("denied");
        setErrorMessage(
          "Kamera ruxsati rad etildi. Sayt oddiy tugmalar bilan to'liq ishlaydi."
        );
      } else {
        setStatus("denied");
        setErrorMessage(
          "Kamera topilmadi yoki boshqa dastur band qilgan. Oddiy tugmalardan foydalaning."
        );
      }
      return null;
    }
  }, []);

  const closePageByGesture = useCallback(() => {
    stopCamera();
    stopVoiceRef.current();
    setEntryModalOpen(false);
    setLastActionLabel("🖕 O'rta barmoq → Sahifa yopilmoqda");
    if (typeof window !== "undefined") {
      try {
        window.close();
      } catch {
        // Browsers block window.close() for tabs not opened by JS
      }
      window.setTimeout(() => {
        if (!window.closed) {
          setPageClosed(true);
        }
      }, 150);
    } else {
      setPageClosed(true);
    }
  }, [stopCamera]);

  const reopenPage = useCallback(() => {
    setPageClosed(false);
  }, []);

  useEffect(() => {
    closePageRef.current = closePageByGesture;
  }, [closePageByGesture]);

  const triggerGestureAction = useCallback((gesture: ActionableGesture) => {
    if (gesture === "OPEN_PALM") {
      setEntryModalOpen(true);
      setLastActionLabel("5 barmoq → Kirish oynasi ochildi");
      toast.info("Ochiq kaft: kamerali kirish oynasi ochildi");
    } else if (gesture === "ONE_FINGER") {
      const p = selectPrevRef.current();
      setLastActionLabel(
        p ? `1 barmoq → ${p.name}` : "1 barmoq → Oldingi mahsulot"
      );
    } else if (gesture === "TWO_FINGERS") {
      const p = selectNextRef.current();
      setLastActionLabel(
        p ? `2 barmoq → ${p.name}` : "2 barmoq → Keyingi mahsulot"
      );
    } else if (gesture === "THREE_FINGERS") {
      void toggleFavRef.current();
      setLastActionLabel("3 barmoq → Sevimlilar yangilandi");
    } else if (gesture === "PINCH") {
      void addSelectedRef.current();
      setLastActionLabel("Pinch → Savatga 1 marta qo'shildi");
    } else if (gesture === "THUMB_UP") {
      openVoicePanelRef.current(true);
      toggleVoiceRef.current();
      setLastActionLabel("👍 Bosh barmoq → Ovozli boshqaruv");
    } else if (gesture === "ROCK_SIGN") {
      routerRef.current.push("/cart");
      setLastActionLabel("🤘 Rock → Savat sahifasi ochildi");
      toast.info("Savat sahifasi ochildi");
    } else if (gesture === "FIST") {
      pausedRef.current = true;
      setStatus("paused");
      setLastActionLabel("Musht → Boshqaruv pauza qilindi");
      toast.warning("Qo'l boshqaruvi pauza qilindi");
    } else if (gesture === "MIDDLE_FINGER") {
      closePageRef.current();
    }
  }, []);

  const startFaceDetection = useCallback(async () => {
    stopLoop();
    setErrorMessage(null);
    modeRef.current = "face";
    pausedRef.current = false;
    setMode("face");

    // Ensure single active detector
    if (handLandmarkerRef.current) {
      handLandmarkerRef.current.close();
      handLandmarkerRef.current = null;
    }

    const media = streamRef.current ?? (await acquireCameraStream());
    if (!media) {
      setMode("off");
      modeRef.current = "off";
      return;
    }

    setStatus("loading_model");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM_CDN
      );
      if (!faceDetectorRef.current) {
        faceDetectorRef.current = await vision.FaceDetector.createFromOptions(
          fileset,
          {
            baseOptions: { modelAssetPath: FACE_MODEL_URL },
            runningMode: "VIDEO",
            minDetectionConfidence: 0.55,
          }
        );
      }
    } catch {
      setStatus("model_error");
      setErrorMessage(
        "MediaPipe yuz modeli yuklanmadi (internet/CDN cheklangan). Demo kirish oddiy tugma bilan ishlaydi."
      );
      return;
    }

    if (modeRef.current !== "face") return;
    setStatus("active");

    timerRef.current = setInterval(() => {
      if (pausedRef.current || modeRef.current !== "face") return;
      const vid = getActiveVideo();
      const detector = faceDetectorRef.current;
      if (!vid || !detector || vid.videoWidth === 0) return;

      try {
        const res = detector.detectForVideo(vid, performance.now());
        const detections = res.detections ?? [];
        setFaceCount(detections.length);
        if (detections.length > 0 && detections[0].boundingBox) {
          const bb = detections[0].boundingBox;
          const score = detections[0].categories?.[0]?.score ?? 0;
          setFacePresent(true);
          setFaceBox({
            x: bb.originX / vid.videoWidth,
            y: bb.originY / vid.videoHeight,
            width: bb.width / vid.videoWidth,
            height: bb.height / vid.videoHeight,
            score,
          });
        } else {
          setFacePresent(false);
          setFaceBox(null);
        }
      } catch {
        // ignore transient frame error
      }
    }, DETECT_INTERVAL_MS);
  }, [acquireCameraStream, stopLoop]);

  const startGestureControl = useCallback(async () => {
    stopLoop();
    setErrorMessage(null);
    modeRef.current = "gesture";
    pausedRef.current = false;
    setMode("gesture");
    setHudExpanded(true);

    // Ensure single active detector
    if (faceDetectorRef.current) {
      faceDetectorRef.current.close();
      faceDetectorRef.current = null;
    }
    setFacePresent(false);
    setFaceBox(null);

    const media = streamRef.current ?? (await acquireCameraStream());
    if (!media) {
      setMode("off");
      modeRef.current = "off";
      return;
    }

    setStatus("loading_model");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM_CDN
      );
      if (!handLandmarkerRef.current) {
        handLandmarkerRef.current =
          await vision.HandLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: HAND_MODEL_URL },
            runningMode: "VIDEO",
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minTrackingConfidence: 0.5,
          });
      }
    } catch {
      setStatus("model_error");
      setErrorMessage(
        "MediaPipe qo'l modeli yuklanmadi (internet/CDN cheklangan). Quyidagi oddiy tugmalar bilan boshqaring."
      );
      return;
    }

    if (modeRef.current !== "gesture") return;
    const reset = createInitialGestureState();
    gestureStateRef.current = reset;
    setGestureState(reset);
    setStatus("active");

    timerRef.current = setInterval(() => {
      if (pausedRef.current || modeRef.current !== "gesture") return;
      const vid = getActiveVideo();
      const landmarker = handLandmarkerRef.current;
      if (!vid || !landmarker || vid.videoWidth === 0) return;

      try {
        const res = landmarker.detectForVideo(vid, performance.now());
        const hand = res.landmarks?.[0];
        const observed = classifyHandLandmarks(hand);
        setObservedGesture(observed);

        const { nextState, triggered } = stepGestureState(
          gestureStateRef.current,
          observed,
          Date.now(),
          HOLD_DURATION_MS
        );
        gestureStateRef.current = nextState;
        setGestureState(nextState);

        if (triggered) {
          triggerGestureAction(triggered);
        }
      } catch {
        // ignore transient frame error
      }
    }, DETECT_INTERVAL_MS);
  }, [acquireCameraStream, stopLoop, triggerGestureAction]);

  const togglePause = useCallback(() => {
    if (modeRef.current === "off") return;
    pausedRef.current = !pausedRef.current;
    setStatus(pausedRef.current ? "paused" : "active");
    if (!pausedRef.current) {
      const reset = createInitialGestureState();
      gestureStateRef.current = reset;
      setGestureState(reset);
    }
  }, []);

  const openEntryModal = useCallback(() => setEntryModalOpen(true), []);
  const closeEntryModal = useCallback(() => setEntryModalOpen(false), []);

  return (
    <VisionContext.Provider
      value={{
        mode,
        status,
        errorMessage,
        facePresent,
        faceCount,
        faceBox,
        observedGesture,
        gestureState,
        isEntryModalOpen,
        openEntryModal,
        closeEntryModal,
        isHudExpanded,
        setHudExpanded,
        startFaceDetection,
        startGestureControl,
        togglePause,
        stopCamera,
        attachVideoElement,
        detachVideoElement,
        stream,
        lastActionLabel,
        isPageClosed,
        closePageByGesture,
        reopenPage,
      }}
    >
      {children}
      {isPageClosed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sahifa yopildi"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950 px-6 text-center text-slate-100"
        >
          <div className="max-w-md space-y-4 rounded-2xl border border-rose-500/40 bg-slate-900 p-7 shadow-2xl">
            <div className="text-4xl" aria-hidden="true">
              🖕
            </div>
            <h2 className="text-xl font-extrabold text-white">
              Sahifa yopildi
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              O&apos;rta barmoq ishorasi aniqlandi — kamera va ovozli boshqaruv
              to&apos;xtatildi. Brauzer foydalanuvchi ochgan oddiy tabni
              avtomatik yopishni bloklagani uchun tabni{" "}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-tech text-xs text-rose-300">
                Ctrl+W
              </kbd>{" "}
              yoki{" "}
              <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-tech text-xs text-rose-300">
                Cmd+W
              </kbd>{" "}
              bilan yopishingiz mumkin.
            </p>
            <button
              type="button"
              onClick={reopenPage}
              className="rounded-xl bg-[var(--teal)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--teal-hover)] transition-colors"
            >
              Qayta ochish
            </button>
          </div>
        </div>
      )}
    </VisionContext.Provider>
  );
}

export function useVision() {
  const ctx = useContext(VisionContext);
  if (!ctx) throw new Error("useVision VisionProvider ichida ishlatilishi kerak");
  return ctx;
}
