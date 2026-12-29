/**
 * Per-finger gesture state machine:
 * IDLE -> HOVERING -> PRESSED -> RELEASED -> HOVERING/IDLE
 *
 * Uses a hybrid press metric combining:
 * 1. Finger downward velocity (tip Y delta per frame)
 * 2. Relative vertical dip of the fingertip against PIP & MCP joints (normalized by palm scale)
 * 3. PIP joint flexion angle (curling/tapping downward)
 * 4. Optional crossing into the virtual piano strike zone
 *
 * Includes smoothing, confirmation frames (debounce), cooldown, and duplicate-note prevention.
 */

import {
  FINGERS,
  getPalmScale,
  jointAngleDeg,
  smoothPoint,
  smoothValue,
} from './handGeometry.js';
import { KEYBOARD_ZONE, mapPointToPianoKey } from './pianoMapping.js';

export const GESTURE_STATE = {
  IDLE: 'IDLE',
  HOVERING: 'HOVERING',
  PRESSED: 'PRESSED',
  RELEASED: 'RELEASED',
};

export const DEFAULT_GESTURE_CONFIG = {
  sensitivity: 0.6,        // 0.1 (strict) .. 1.0 (sensitive)
  multiFinger: false,      // Track index + middle + ring + pinky
  mirrorX: true,           // Match mirrored webcam preview
  cooldownMs: 170,         // Minimum gap between repeated triggers of same finger
  minConfidence: 0.55,
  smoothingAlpha: 0.48,
};

function getThresholds(sensitivity) {
  // Higher sensitivity => lower velocity and curl thresholds required to press
  const s = Math.max(0.1, Math.min(1, sensitivity));
  return {
    pressVelocityY: 0.018 - s * 0.01,        // 0.017 down to 0.008 (normalized Y per frame)
    releaseVelocityY: -0.006 + s * 0.002,    // upward lift
    pressDropRatio: 0.24 - s * 0.1,          // tipY - pipY normalized by palm scale
    pressAngleMax: 142 + s * 16,             // flexed PIP angle threshold in deg
    releaseAngleMin: 152 + s * 10,
    confirmFrames: s > 0.78 ? 1 : 2,         // consecutive frames to confirm press
  };
}

export class FingerGestureEngine {
  constructor() {
    this.fingerStates = new Map();
  }

  reset() {
    this.fingerStates.clear();
  }

  _getOrCreateState(key) {
    if (!this.fingerStates.has(key)) {
      this.fingerStates.set(key, {
        state: GESTURE_STATE.IDLE,
        smoothedTip: null,
        prevTipY: null,
        smoothedVelY: 0,
        smoothedAngle: 170,
        smoothedDrop: 0,
        confirmCount: 0,
        lastPressTime: 0,
        activeNote: null,
        lastSeenTime: 0,
        hoveredNote: null,
      });
    }
    return this.fingerStates.get(key);
  }

  /**
   * Process all detected hands for one animation frame.
   * Returns:
   * - events: [{ type: 'press'|'release', handId, handedness, finger, note, velocity }]
   * - pointerCursors: [{ key, handId, handedness, finger, x, y, state, hoveredNote, activeNote, angle }]
   * - hoveredNotes: Set<string>
   */
  processFrame(handsResult, timestampMs, config = DEFAULT_GESTURE_CONFIG) {
    const events = [];
    const pointerCursors = [];
    const hoveredNotes = new Set();
    const seenKeys = new Set();
    const thresholds = getThresholds(config.sensitivity);

    const activeFingers = config.multiFinger ? FINGERS : [FINGERS[0]];

    if (handsResult?.landmarks?.length) {
      handsResult.landmarks.forEach((landmarks, handIdx) => {
        const rawHand = handsResult.handednesses?.[handIdx]?.[0];
        const handedness = rawHand?.categoryName || (handIdx === 0 ? 'Right' : 'Left');
        const confidence = rawHand?.score ?? 1;
        if (confidence < config.minConfidence) return;

        // When mirrored, flip X so user's right hand moves right on screen
        const mapX = (x) => (config.mirrorX ? 1 - x : x);
        const palmScale = getPalmScale(landmarks);

        for (const finger of activeFingers) {
          const fingerKey = `${handedness}_${handIdx}_${finger.name}`;
          seenKeys.add(fingerKey);

          const st = this._getOrCreateState(fingerKey);
          st.lastSeenTime = timestampMs;

          const rawTip = landmarks[finger.tip];
          const rawPip = landmarks[finger.pip];
          const rawMcp = landmarks[finger.mcp];

          const mappedTip = {
            x: mapX(rawTip.x),
            y: rawTip.y,
            z: rawTip.z ?? 0,
          };

          const tip = smoothPoint(st.smoothedTip, mappedTip, config.smoothingAlpha);
          const rawVelY = st.prevTipY === null ? 0 : tip.y - st.prevTipY;
          const velY = smoothValue(st.smoothedVelY, rawVelY, 0.55);

          // Joint flexion angle at PIP
          const angle = smoothValue(
            st.smoothedAngle,
            jointAngleDeg(rawMcp, rawPip, rawTip),
            0.45
          );

          // Positive drop ratio means fingertip has dipped below PIP relative to palm scale
          const dropRatio = smoothValue(
            st.smoothedDrop,
            (rawTip.y - rawPip.y) / palmScale,
            0.45
          );

          st.smoothedTip = tip;
          st.prevTipY = tip.y;
          st.smoothedVelY = velY;
          st.smoothedAngle = angle;
          st.smoothedDrop = dropRatio;

          // Determine if fingertip is horizontally within the piano area
          const inX = tip.x >= KEYBOARD_ZONE.left - 0.03 && tip.x <= KEYBOARD_ZONE.right + 0.03;
          const inHoverBand = inX && tip.y >= KEYBOARD_ZONE.top - 0.2 && tip.y <= KEYBOARD_ZONE.bottom + 0.08;
          const inStrikeZone = inX && tip.y >= KEYBOARD_ZONE.top && tip.y <= KEYBOARD_ZONE.bottom + 0.05;

          const mappedKey = inHoverBand ? mapPointToPianoKey(tip.x, Math.max(KEYBOARD_ZONE.top, tip.y)) : null;
          st.hoveredNote = mappedKey ? mappedKey.note : null;

          if (mappedKey) {
            hoveredNotes.add(mappedKey.note);
          }

          // Hybrid press condition:
          // (A) Intentional downward tap velocity inside strike zone, OR
          // (B) Finger curl/flexion + tip dipped below PIP while hovering over a key
          const velocityTap = inStrikeZone && velY >= thresholds.pressVelocityY;
          const curlPress =
            inStrikeZone &&
            dropRatio >= thresholds.pressDropRatio &&
            angle <= thresholds.pressAngleMax;
          const isPressSignal = velocityTap || curlPress;

          // Release condition: fingertip lifts out of strike zone, extends straight, or moves upward
          const isReleaseSignal =
            !inStrikeZone ||
            (dropRatio < thresholds.pressDropRatio * 0.55 && angle >= thresholds.releaseAngleMin) ||
            velY <= thresholds.releaseVelocityY;

          const cooldownOk = timestampMs - st.lastPressTime >= config.cooldownMs;

          switch (st.state) {
            case GESTURE_STATE.IDLE:
              if (inHoverBand) {
                st.state = GESTURE_STATE.HOVERING;
                st.confirmCount = 0;
              }
              break;

            case GESTURE_STATE.HOVERING:
              if (!inHoverBand) {
                st.state = GESTURE_STATE.IDLE;
                st.confirmCount = 0;
              } else if (isPressSignal && cooldownOk && mappedKey) {
                st.confirmCount += 1;
                if (st.confirmCount >= thresholds.confirmFrames) {
                  st.state = GESTURE_STATE.PRESSED;
                  st.activeNote = mappedKey.note;
                  st.lastPressTime = timestampMs;
                  st.confirmCount = 0;

                  // Derive gentle musical velocity from tap speed
                  const normVel = Math.max(
                    0.48,
                    Math.min(0.95, 0.6 + Math.max(0, velY) * 9)
                  );

                  events.push({
                    type: 'press',
                    fingerKey,
                    handIdx,
                    handedness,
                    finger: finger.label,
                    note: mappedKey.note,
                    velocity: normVel,
                  });
                }
              } else {
                st.confirmCount = 0;
              }
              break;

            case GESTURE_STATE.PRESSED:
              if (isReleaseSignal) {
                const releasedNote = st.activeNote;
                st.state = GESTURE_STATE.RELEASED;
                st.activeNote = null;
                if (releasedNote) {
                  events.push({
                    type: 'release',
                    fingerKey,
                    handIdx,
                    handedness,
                    finger: finger.label,
                    note: releasedNote,
                  });
                }
              }
              break;

            case GESTURE_STATE.RELEASED:
              if (inHoverBand) {
                st.state = GESTURE_STATE.HOVERING;
              } else {
                st.state = GESTURE_STATE.IDLE;
              }
              break;

            default:
              st.state = GESTURE_STATE.IDLE;
          }

          pointerCursors.push({
            key: fingerKey,
            handIdx,
            handedness,
            finger: finger.label,
            x: tip.x,
            y: tip.y,
            state: st.state,
            hoveredNote: st.hoveredNote,
            activeNote: st.activeNote,
            angle: Math.round(angle),
          });
        }
      });
    }

    // Release any notes from fingers that disappeared from view
    for (const [fingerKey, st] of this.fingerStates.entries()) {
      if (!seenKeys.has(fingerKey) && timestampMs - st.lastSeenTime > 120) {
        if (st.state === GESTURE_STATE.PRESSED && st.activeNote) {
          events.push({
            type: 'release',
            fingerKey,
            handIdx: 0,
            handedness: fingerKey.startsWith('Left') ? 'Left' : 'Right',
            finger: 'Finger',
            note: st.activeNote,
          });
        }
        this.fingerStates.delete(fingerKey);
      }
    }

    return { events, pointerCursors, hoveredNotes };
  }
}
