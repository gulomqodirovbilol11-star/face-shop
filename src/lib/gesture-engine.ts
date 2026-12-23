/**
 * Pure, framework-agnostic gesture stability & latch state machine
 * Implements FACE_SHOP Mission 05 requirements:
 *  - 5 barmoq (OPEN_PALM)  -> Kamerali kirish oynasini ochish
 *  - 2 barmoq (TWO_FINGERS)-> Keyingi mahsulotni tanlash
 *  - Pinch (PINCH)         -> Tanlangan mahsulotni savatga bir marta qo'shish
 *  - Musht (FIST)          -> Kamera boshqaruvini pauza qilish
 *
 * Guarantees:
 *  - 1000ms continuous stability hold required before firing
 *  - Latch lock after firing: hand MUST return to NEUTRAL / NONE before next trigger
 *  - Gestures can NEVER confirm authentication or payment
 */

export type HandGesture = "NONE" | "NEUTRAL" | "OPEN_PALM" | "TWO_FINGERS" | "PINCH" | "FIST";

export interface GestureLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureState {
  candidate: HandGesture;
  holdStartedAt: number | null;
  progress: number; // 0..1
  latchedGesture: HandGesture | null;
  lastTriggered: HandGesture | null;
  lastTriggeredAt: number | null;
  needsNeutralReset: boolean;
}

export interface GestureStepResult {
  nextState: GestureState;
  triggered: Exclude<HandGesture, "NONE" | "NEUTRAL"> | null;
}

export const HOLD_DURATION_MS = 1000;

export function createInitialGestureState(): GestureState {
  return {
    candidate: "NONE",
    holdStartedAt: null,
    progress: 0,
    latchedGesture: null,
    lastTriggered: null,
    lastTriggeredAt: null,
    needsNeutralReset: false,
  };
}

export function isActionableGesture(
  gesture: HandGesture
): gesture is Exclude<HandGesture, "NONE" | "NEUTRAL"> {
  return (
    gesture === "OPEN_PALM" ||
    gesture === "TWO_FINGERS" ||
    gesture === "PINCH" ||
    gesture === "FIST"
  );
}

/**
 * Steps the state machine forward given the currently observed gesture and timestamp (ms).
 */
export function stepGestureState(
  prev: GestureState,
  observed: HandGesture,
  nowMs: number,
  holdDurationMs: number = HOLD_DURATION_MS
): GestureStepResult {
  // Hand absent or explicitly neutral clears latch lock
  if (observed === "NONE" || observed === "NEUTRAL") {
    return {
      nextState: {
        ...prev,
        candidate: observed,
        holdStartedAt: null,
        progress: 0,
        latchedGesture: null,
        needsNeutralReset: false,
      },
      triggered: null,
    };
  }

  // If previously triggered, require neutral return before firing ANY gesture again
  if (prev.needsNeutralReset) {
    return {
      nextState: {
        ...prev,
        candidate: observed,
        holdStartedAt: null,
        progress: 0,
      },
      triggered: null,
    };
  }

  // New actionable gesture started
  if (prev.candidate !== observed || prev.holdStartedAt === null) {
    return {
      nextState: {
        ...prev,
        candidate: observed,
        holdStartedAt: nowMs,
        progress: 0,
      },
      triggered: null,
    };
  }

  // Same actionable gesture held continuously
  const elapsed = Math.max(0, nowMs - prev.holdStartedAt);
  const progress = Math.min(1, elapsed / holdDurationMs);

  if (elapsed >= holdDurationMs) {
    return {
      nextState: {
        candidate: observed,
        holdStartedAt: null,
        progress: 1,
        latchedGesture: observed,
        lastTriggered: observed,
        lastTriggeredAt: nowMs,
        needsNeutralReset: true,
      },
      triggered: observed,
    };
  }

  return {
    nextState: {
      ...prev,
      progress,
    },
    triggered: null,
  };
}

function dist2D(a: GestureLandmark, b: GestureLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Classifies MediaPipe 21 hand landmarks into one of our 4 actionable gestures,
 * NEUTRAL (e.g., 1, 3, or 4 fingers), or NONE.
 */
export function classifyHandLandmarks(
  landmarks: GestureLandmark[] | undefined | null
): HandGesture {
  if (!landmarks || landmarks.length < 21) return "NONE";

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const thumbMcp = landmarks[2];

  const indexTip = landmarks[8];
  const indexPip = landmarks[6];
  const indexMcp = landmarks[5];

  const middleTip = landmarks[12];
  const middlePip = landmarks[10];

  const ringTip = landmarks[16];
  const ringPip = landmarks[14];

  const pinkyTip = landmarks[20];
  const pinkyPip = landmarks[18];

  const palmSize = Math.max(0.05, dist2D(wrist, landmarks[9]));

  // Pinch check: thumb tip very close to index tip relative to palm size
  const pinchRatio = dist2D(thumbTip, indexTip) / palmSize;
  const middleExtended = dist2D(middleTip, wrist) > dist2D(middlePip, wrist) * 1.12;
  const ringExtended = dist2D(ringTip, wrist) > dist2D(ringPip, wrist) * 1.12;
  const pinkyExtended = dist2D(pinkyTip, wrist) > dist2D(pinkyPip, wrist) * 1.12;
  const indexExtended = dist2D(indexTip, wrist) > dist2D(indexPip, wrist) * 1.12;

  // Thumb extended heuristic: tip farther from index MCP than IP/MCP joints
  const thumbExtended =
    dist2D(thumbTip, landmarks[17]) > dist2D(thumbIp, landmarks[17]) * 1.08 &&
    dist2D(thumbTip, indexMcp) > dist2D(thumbMcp, indexMcp) * 0.9;

  // 1. Fist first — when all 4 fingers are curled, thumb tip naturally rests near index tip,
  // so checking FIST before PINCH prevents false pinch triggers on a closed fist.
  if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    return "FIST";
  }

  // 2. Pinch: thumb + index close together while index/other fingers aren't all curled into a fist
  if (pinchRatio < 0.34 && !(middleExtended && ringExtended && pinkyExtended && pinchRatio > 0.25)) {
    return "PINCH";
  }

  const extendedCount = [
    thumbExtended,
    indexExtended,
    middleExtended,
    ringExtended,
    pinkyExtended,
  ].filter(Boolean).length;

  // 3. Open palm (5 barmoq)
  if (indexExtended && middleExtended && ringExtended && pinkyExtended && (thumbExtended || extendedCount >= 4)) {
    if (thumbExtended) return "OPEN_PALM";
  }

  // 4. Two fingers (V-sign: index + middle up, ring + pinky down)
  if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
    return "TWO_FINGERS";
  }

  return "NEUTRAL";
}

export const GESTURE_META: Record<
  Exclude<HandGesture, "NONE" | "NEUTRAL">,
  { label: string; fingers: string; action: string; short: string }
> = {
  OPEN_PALM: {
    label: "Ochiq kaft",
    fingers: "5 barmoq",
    action: "Kamerali kirish oynasini ochish",
    short: "Kirish",
  },
  TWO_FINGERS: {
    label: "Ikki barmoq",
    fingers: "2 barmoq",
    action: "Keyingi mahsulotni tanlash",
    short: "Keyingi",
  },
  PINCH: {
    label: "Pinch ishora",
    fingers: "Bosh + ko'rsatkich",
    action: "Tanlangan mahsulotni savatga qo'shish",
    short: "Savat+",
  },
  FIST: {
    label: "Musht",
    fingers: "Yopiq qo'l",
    action: "Kamera boshqaruvini pauza qilish",
    short: "Pauza",
  },
};
