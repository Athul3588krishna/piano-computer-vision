/**
 * MediaPipe Hand Landmarker indices and geometry helpers.
 */

export const LANDMARKS = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
};

export const FINGERS = [
  {
    name: 'index',
    label: 'Index',
    tip: LANDMARKS.INDEX_TIP,
    dip: LANDMARKS.INDEX_DIP,
    pip: LANDMARKS.INDEX_PIP,
    mcp: LANDMARKS.INDEX_MCP,
  },
  {
    name: 'middle',
    label: 'Middle',
    tip: LANDMARKS.MIDDLE_TIP,
    dip: LANDMARKS.MIDDLE_DIP,
    pip: LANDMARKS.MIDDLE_PIP,
    mcp: LANDMARKS.MIDDLE_MCP,
  },
  {
    name: 'ring',
    label: 'Ring',
    tip: LANDMARKS.RING_TIP,
    dip: LANDMARKS.RING_DIP,
    pip: LANDMARKS.RING_PIP,
    mcp: LANDMARKS.RING_MCP,
  },
  {
    name: 'pinky',
    label: 'Little',
    tip: LANDMARKS.PINKY_TIP,
    dip: LANDMARKS.PINKY_DIP,
    pip: LANDMARKS.PINKY_PIP,
    mcp: LANDMARKS.PINKY_MCP,
  },
];

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [0, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [0, 13], [13, 14], [14, 15], [15, 16],// Ring
  [0, 17], [17, 18], [18, 19], [19, 20],// Pinky
  [5, 9], [9, 13], [13, 17],            // Palm arch
];

export function distance2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function distance3D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Angle at vertex b formed by points a-b-c in degrees (0..180).
 */
export function jointAngleDeg(a, b, c) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const abz = (a.z ?? 0) - (b.z ?? 0);
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const cbz = (c.z ?? 0) - (b.z ?? 0);

  const magAB = Math.sqrt(abx * abx + aby * aby + abz * abz);
  const magCB = Math.sqrt(cbx * cbx + cby * cby + cbz * cbz);
  if (magAB === 0 || magCB === 0) return 180;

  const dot = abx * cbx + aby * cby + abz * cbz;
  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

/**
 * Normalize distances by palm size (wrist to middle MCP) so gestures
 * behave consistently whether the hand is close or far from the camera.
 */
export function getPalmScale(landmarks) {
  if (!landmarks || landmarks.length < 21) return 0.2;
  const scale = distance2D(landmarks[LANDMARKS.WRIST], landmarks[LANDMARKS.MIDDLE_MCP]);
  return Math.max(scale, 0.06);
}

/**
 * Exponential moving average smoothing for scalar values.
 */
export function smoothValue(prev, next, alpha = 0.45) {
  if (prev === null || prev === undefined || Number.isNaN(prev)) return next;
  return prev * (1 - alpha) + next * alpha;
}

/**
 * Smooth a 2D point for steady cursor and key mapping.
 */
export function smoothPoint(prev, next, alpha = 0.5) {
  if (!prev) return { x: next.x, y: next.y, z: next.z ?? 0 };
  return {
    x: smoothValue(prev.x, next.x, alpha),
    y: smoothValue(prev.y, next.y, alpha),
    z: smoothValue(prev.z ?? 0, next.z ?? 0, alpha),
  };
}
