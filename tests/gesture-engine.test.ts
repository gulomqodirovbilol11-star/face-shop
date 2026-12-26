import { describe, expect, it } from "vitest";
import {
  classifyHandLandmarks,
  createInitialGestureState,
  HOLD_DURATION_MS,
  stepGestureState,
  type GestureLandmark,
} from "../src/lib/gesture-engine";

function makeHand(overrides: Partial<Record<number, [number, number]>> = {}): GestureLandmark[] {
  // Base neutral wrist-to-knuckles skeleton
  const pts: [number, number][] = Array.from({ length: 21 }, () => [0.5, 0.5]);
  pts[0] = [0.5, 0.85]; // wrist
  pts[1] = [0.44, 0.78];
  pts[2] = [0.4, 0.7]; // thumb MCP
  pts[3] = [0.36, 0.63]; // thumb IP
  pts[4] = [0.32, 0.56]; // thumb tip

  pts[5] = [0.43, 0.6]; // index MCP
  pts[6] = [0.42, 0.5]; // index PIP
  pts[7] = [0.42, 0.42];
  pts[8] = [0.42, 0.34]; // index tip

  pts[9] = [0.5, 0.58]; // middle MCP
  pts[10] = [0.5, 0.48]; // middle PIP
  pts[11] = [0.5, 0.4];
  pts[12] = [0.5, 0.3]; // middle tip

  pts[13] = [0.57, 0.6]; // ring MCP
  pts[14] = [0.58, 0.5]; // ring PIP
  pts[15] = [0.58, 0.42];
  pts[16] = [0.58, 0.34]; // ring tip

  pts[17] = [0.64, 0.64]; // pinky MCP
  pts[18] = [0.66, 0.54]; // pinky PIP
  pts[19] = [0.67, 0.48];
  pts[20] = [0.68, 0.42]; // pinky tip

  for (const [idxStr, xy] of Object.entries(overrides)) {
    pts[Number(idxStr)] = xy!;
  }
  return pts.map(([x, y]) => ({ x, y, z: 0 }));
}

describe("gesture-engine state machine", () => {
  it("does not trigger before 1 second continuous hold", () => {
    const state = createInitialGestureState();
    let res = stepGestureState(state, "OPEN_PALM", 0);
    expect(res.triggered).toBeNull();
    expect(res.nextState.progress).toBe(0);

    res = stepGestureState(res.nextState, "OPEN_PALM", 500);
    expect(res.triggered).toBeNull();
    expect(res.nextState.progress).toBeCloseTo(0.5, 2);

    res = stepGestureState(res.nextState, "OPEN_PALM", 999);
    expect(res.triggered).toBeNull();
  });

  it("triggers OPEN_PALM once after 1000ms and locks until NEUTRAL", () => {
    let state = createInitialGestureState();
    state = stepGestureState(state, "OPEN_PALM", 100).nextState;
    const fire = stepGestureState(state, "OPEN_PALM", 100 + HOLD_DURATION_MS);
    expect(fire.triggered).toBe("OPEN_PALM");
    expect(fire.nextState.needsNeutralReset).toBe(true);

    // Holding longer MUST NOT fire again
    const repeat1 = stepGestureState(fire.nextState, "OPEN_PALM", 3000);
    expect(repeat1.triggered).toBeNull();

    // Switching straight to PINCH without neutral MUST NOT fire either
    const skipNeutral = stepGestureState(repeat1.nextState, "PINCH", 4500);
    expect(skipNeutral.triggered).toBeNull();

    // Returning to NEUTRAL unlocks latch
    const neutral = stepGestureState(skipNeutral.nextState, "NEUTRAL", 5000);
    expect(neutral.nextState.needsNeutralReset).toBe(false);

    // Now PINCH can arm and fire once after 1s
    const arm = stepGestureState(neutral.nextState, "PINCH", 5100);
    const fire2 = stepGestureState(arm.nextState, "PINCH", 6200);
    expect(fire2.triggered).toBe("PINCH");
  });

  it("resets progress if gesture changes before 1 second completes", () => {
    let state = createInitialGestureState();
    state = stepGestureState(state, "TWO_FINGERS", 0).nextState;
    state = stepGestureState(state, "TWO_FINGERS", 800).nextState;
    expect(state.progress).toBeCloseTo(0.8, 2);

    const switched = stepGestureState(state, "FIST", 900);
    expect(switched.triggered).toBeNull();
    expect(switched.nextState.progress).toBe(0);
    expect(switched.nextState.candidate).toBe("FIST");
  });

  it("classifies all 9 actionable gestures and NONE accurately", () => {
    expect(classifyHandLandmarks(null)).toBe("NONE");
    expect(classifyHandLandmarks([])).toBe("NONE");

    // 5 fingers extended -> OPEN_PALM
    const openPalm = makeHand({
      4: [0.24, 0.52],
      3: [0.33, 0.59],
    });
    expect(classifyHandLandmarks(openPalm)).toBe("OPEN_PALM");

    // 1 finger (index up, others curled)
    const oneFinger = makeHand({
      4: [0.52, 0.67],
      3: [0.5, 0.66],
      12: [0.5, 0.62],
      16: [0.56, 0.62],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(oneFinger)).toBe("ONE_FINGER");

    // 2 fingers (index + middle up, others curled)
    const twoFingers = makeHand({
      4: [0.52, 0.66],
      3: [0.5, 0.66],
      16: [0.56, 0.62],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(twoFingers)).toBe("TWO_FINGERS");

    // 3 fingers (index + middle + ring up, pinky curled)
    const threeFingers = makeHand({
      4: [0.52, 0.66],
      3: [0.5, 0.66],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(threeFingers)).toBe("THREE_FINGERS");

    // Rock sign (index + pinky up, middle + ring curled)
    const rockSign = makeHand({
      4: [0.52, 0.66],
      3: [0.5, 0.66],
      12: [0.5, 0.62],
      16: [0.56, 0.62],
    });
    expect(classifyHandLandmarks(rockSign)).toBe("ROCK_SIGN");

    // Pinch (thumb tip very close to index tip)
    const pinch = makeHand({
      4: [0.43, 0.36],
      8: [0.44, 0.35],
    });
    expect(classifyHandLandmarks(pinch)).toBe("PINCH");

    // Thumb up (4 main fingers curled, thumb extended upward above IP and index MCP)
    const thumbUp = makeHand({
      2: [0.4, 0.66],
      3: [0.34, 0.56],
      4: [0.28, 0.42],
      8: [0.44, 0.63],
      12: [0.5, 0.62],
      16: [0.56, 0.63],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(thumbUp)).toBe("THUMB_UP");

    // Fist (all fingertips close to wrist / curled, thumb tucked)
    const fist = makeHand({
      4: [0.52, 0.67],
      3: [0.5, 0.66],
      8: [0.44, 0.63],
      12: [0.5, 0.62],
      16: [0.56, 0.63],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(fist)).toBe("FIST");

    // Middle finger only (index, ring, pinky curled) -> MIDDLE_FINGER
    const middleFinger = makeHand({
      4: [0.44, 0.62], // thumb tucked near curled index — must NOT trigger PINCH
      3: [0.46, 0.64],
      8: [0.44, 0.63],
      16: [0.56, 0.63],
      20: [0.62, 0.66],
    });
    expect(classifyHandLandmarks(middleFinger)).toBe("MIDDLE_FINGER");
  });

  it("requires 1000ms hold and latch reset for MIDDLE_FINGER", () => {
    let state = createInitialGestureState();
    state = stepGestureState(state, "MIDDLE_FINGER", 0).nextState;
    expect(stepGestureState(state, "MIDDLE_FINGER", 500).triggered).toBeNull();

    const fired = stepGestureState(state, "MIDDLE_FINGER", HOLD_DURATION_MS);
    expect(fired.triggered).toBe("MIDDLE_FINGER");
    expect(fired.nextState.needsNeutralReset).toBe(true);

    expect(stepGestureState(fired.nextState, "MIDDLE_FINGER", 2500).triggered).toBeNull();
  });

  it("supports latch reset across new gestures", () => {
    let state = createInitialGestureState();
    state = stepGestureState(state, "THUMB_UP", 0).nextState;
    const fired = stepGestureState(state, "THUMB_UP", HOLD_DURATION_MS);
    expect(fired.triggered).toBe("THUMB_UP");
    expect(fired.nextState.needsNeutralReset).toBe(true);

    // Must return to neutral before ROCK_SIGN can trigger
    const blocked = stepGestureState(fired.nextState, "ROCK_SIGN", 2500);
    expect(blocked.triggered).toBeNull();

    const reset = stepGestureState(blocked.nextState, "NEUTRAL", 2600);
    const arm = stepGestureState(reset.nextState, "ROCK_SIGN", 2700);
    const fired2 = stepGestureState(arm.nextState, "ROCK_SIGN", 2700 + HOLD_DURATION_MS);
    expect(fired2.triggered).toBe("ROCK_SIGN");
  });
});
