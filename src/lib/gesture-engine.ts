/**
 * Pure, framework-agnostic gesture stability & latch state machine
 * Implements FACE_SHOP 9-gesture control:
 *  - 5 barmoq (OPEN_PALM)       -> Kamerali kirish oynasini ochish
 *  - 2 barmoq (TWO_FINGERS)     -> Keyingi mahsulotni tanlash
 *  - 1 barmoq (ONE_FINGER)      -> Oldingi mahsulotni tanlash
 *  - 3 barmoq (THREE_FINGERS)   -> Tanlangan mahsulotni sevimlilarga qo'shish/olish
 *  - Pinch (PINCH)              -> Tanlangan mahsulotni savatga bir marta qo'shish
 *  - Musht (FIST)               -> Kamera boshqaruvini pauza qilish
 *  - Bosh barmoq (THUMB_UP)     -> Ovoz yordamchisini (STT) yoqish/to'xtatish
 *  - Rock ishora (ROCK_SIGN)    -> Savat sahifasiga o'tish
 *  - O'rta barmoq (MIDDLE_FINGER) -> Brauzer sahifasini yopish (yoki yopildi ekrani)
 *
 * Guarantees:
 *  - 1000ms continuous stability hold required before firing
 *  - Latch lock after firing: hand MUST return to NEUTRAL / NONE before next trigger
 *  - Gestures can NEVER confirm authentication or payment
 */

export type HandGesture =
  | "NONE"
  | "NEUTRAL"
  | "OPEN_PALM"
  | "TWO_FINGERS"
  | "PINCH"
  | "FIST"
  | "ONE_FINGER"
  | "THREE_FINGERS"
  | "THUMB_UP"
  | "ROCK_SIGN"
  | "MIDDLE_FINGER";

export type ActionableGesture = Exclude<HandGesture, "NONE" | "NEUTRAL">;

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
  triggered: ActionableGesture | null;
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
): gesture is ActionableGesture {
  return (
    gesture === "OPEN_PALM" ||
    gesture === "TWO_FINGERS" ||
    gesture === "PINCH" ||
    gesture === "FIST" ||
    gesture === "ONE_FINGER" ||
    gesture === "THREE_FINGERS" ||
    gesture === "THUMB_UP" ||
    gesture === "ROCK_SIGN" ||
    gesture === "MIDDLE_FINGER"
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
 * Classifies MediaPipe 21 hand landmarks into one of our 9 actionable gestures,
 * NEUTRAL (e.g., 4 fingers with thumb curled or ambiguous pose), or NONE.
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

  // Thumb extended heuristic: tip farther from pinky MCP than IP, and away from index MCP
  const thumbExtended =
    dist2D(thumbTip, landmarks[17]) > dist2D(thumbIp, landmarks[17]) * 1.08 &&
    dist2D(thumbTip, indexMcp) > dist2D(thumbMcp, indexMcp) * 0.9;

  // 1. All 4 main fingers curled -> THUMB_UP (if thumb points clearly upward) or FIST
  if (!indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    const thumbPointingUp =
      thumbExtended &&
      thumbTip.y < thumbIp.y - palmSize * 0.06 &&
      thumbTip.y < indexMcp.y &&
      dist2D(thumbTip, indexMcp) > palmSize * 0.4;
    return thumbPointingUp ? "THUMB_UP" : "FIST";
  }

  // 2. Middle finger only (index, ring, pinky curled) -> close page
  // Checked before PINCH so a thumb resting near the curled index doesn't add to cart
  if (
    !indexExtended &&
    middleExtended &&
    !ringExtended &&
    !pinkyExtended &&
    dist2D(middleTip, wrist) > dist2D(indexTip, wrist) * 1.25
  ) {
    return "MIDDLE_FINGER";
  }

  // 3. Pinch: thumb + index close together while fingers aren't all curled into a fist
  if (pinchRatio < 0.34 && !(middleExtended && ringExtended && pinkyExtended && pinchRatio > 0.25)) {
    return "PINCH";
  }

  // 4. Open palm (5 barmoq)
  if (indexExtended && middleExtended && ringExtended && pinkyExtended && thumbExtended) {
    return "OPEN_PALM";
  }

  // 5. Three fingers (index + middle + ring up, pinky down)
  if (indexExtended && middleExtended && ringExtended && !pinkyExtended) {
    return "THREE_FINGERS";
  }

  // 6. Two fingers (V-sign: index + middle up, ring + pinky down)
  if (indexExtended && middleExtended && !ringExtended && !pinkyExtended) {
    return "TWO_FINGERS";
  }

  // 7. Rock sign (index + pinky up, middle + ring down)
  if (indexExtended && !middleExtended && !ringExtended && pinkyExtended) {
    return "ROCK_SIGN";
  }

  // 8. One finger (index only)
  if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    return "ONE_FINGER";
  }

  return "NEUTRAL";
}

export const GESTURE_META: Record<
  ActionableGesture,
  { label: string; fingers: string; action: string; short: string }
> = {
  OPEN_PALM: {
    label: "Ochiq kaft",
    fingers: "5 barmoq",
    action: "Kamerali kirish oynasini ochish",
    short: "Kirish",
  },
  ONE_FINGER: {
    label: "Bir barmoq",
    fingers: "1 barmoq",
    action: "Oldingi mahsulotni tanlash",
    short: "Oldingi",
  },
  TWO_FINGERS: {
    label: "Ikki barmoq",
    fingers: "2 barmoq",
    action: "Keyingi mahsulotni tanlash",
    short: "Keyingi",
  },
  THREE_FINGERS: {
    label: "Uch barmoq",
    fingers: "3 barmoq",
    action: "Sevimlilarga qo'shish/olish",
    short: "Sevimli",
  },
  PINCH: {
    label: "Pinch ishora",
    fingers: "Bosh + ko'rsatkich",
    action: "Tanlangan mahsulotni savatga qo'shish",
    short: "Savat+",
  },
  THUMB_UP: {
    label: "Bosh barmoq",
    fingers: "👍 Yuqoriga",
    action: "Ovozli boshqaruvni yoqish/to'xtatish",
    short: "Ovoz",
  },
  ROCK_SIGN: {
    label: "Rock ishora",
    fingers: "🤘 Ko'rsatkich + jimjiloq",
    action: "Savat sahifasiga o'tish",
    short: "Savat",
  },
  FIST: {
    label: "Musht",
    fingers: "Yopiq qo'l",
    action: "Kamera boshqaruvini pauza qilish",
    short: "Pauza",
  },
  MIDDLE_FINGER: {
    label: "O'rta barmoq",
    fingers: "🖕 O'rta barmoq",
    action: "Sahifani yopish",
    short: "Yopish",
  },
};
