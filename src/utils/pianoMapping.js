/**
 * 2-Octave Piano layout (C4 to B5):
 * 14 white keys + 10 black keys = 24 keys.
 */

const WHITE_NOTES_PER_OCTAVE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BLACK_AFTER_WHITE = {
  C: 'C#',
  D: 'D#',
  F: 'F#',
  G: 'G#',
  A: 'A#',
};

const WHITE_SHORTCUTS = ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'a', 's', 'd', 'f', 'g', 'h', 'j'];
const BLACK_SHORTCUTS = ['1', '2', '3', '4', '5', 'w', 'e', 't', 'y', 'u'];

export function buildPianoKeys(startOctave = 4, octaves = 2) {
  const whiteKeys = [];
  const blackKeys = [];
  const totalWhite = WHITE_NOTES_PER_OCTAVE.length * octaves;
  const whiteWidthPct = 100 / totalWhite;

  let whiteIndex = 0;
  let blackIndex = 0;

  for (let oct = startOctave; oct < startOctave + octaves; oct++) {
    for (const pitch of WHITE_NOTES_PER_OCTAVE) {
      const note = `${pitch}${oct}`;
      const leftPct = whiteIndex * whiteWidthPct;
      whiteKeys.push({
        note,
        pitch,
        octave: oct,
        type: 'white',
        index: whiteIndex,
        leftPct,
        rightPct: leftPct + whiteWidthPct,
        centerPct: leftPct + whiteWidthPct / 2,
        shortcut: WHITE_SHORTCUTS[whiteIndex] || '',
      });

      const sharp = BLACK_AFTER_WHITE[pitch];
      if (sharp) {
        const blackNote = `${sharp}${oct}`;
        const centerPct = (whiteIndex + 1) * whiteWidthPct;
        const halfBlackPct = whiteWidthPct * 0.34;
        blackKeys.push({
          note: blackNote,
          pitch: sharp,
          octave: oct,
          type: 'black',
          index: blackIndex,
          centerPct,
          leftPct: centerPct - halfBlackPct,
          rightPct: centerPct + halfBlackPct,
          shortcut: BLACK_SHORTCUTS[blackIndex] || '',
        });
        blackIndex++;
      }

      whiteIndex++;
    }
  }

  return {
    whiteKeys,
    blackKeys,
    allKeys: [...whiteKeys, ...blackKeys],
    totalWhite,
  };
}

export const PIANO_KEYS = buildPianoKeys(4, 2);

export const SHORTCUT_TO_NOTE = PIANO_KEYS.allKeys.reduce((acc, k) => {
  if (k.shortcut) acc[k.shortcut.toLowerCase()] = k.note;
  return acc;
}, {});

/**
 * Musical scales for highlighting and optional practice guides.
 */
export const SCALES = {
  none: { label: 'All Keys (Chromatic)', pitches: null },
  c_major: { label: 'C Major', pitches: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] },
  a_minor: { label: 'A Natural Minor', pitches: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] },
  c_pentatonic: { label: 'C Major Pentatonic', pitches: ['C', 'D', 'E', 'G', 'A'] },
  g_major: { label: 'G Major', pitches: ['G', 'A', 'B', 'C', 'D', 'E', 'F#'] },
  f_major: { label: 'F Major', pitches: ['F', 'G', 'A', 'A#', 'C', 'D', 'E'] },
  d_minor: { label: 'D Natural Minor', pitches: ['D', 'E', 'F', 'G', 'A', 'A#', 'C'] },
};

export function isNoteInScale(note, scaleKey) {
  const scale = SCALES[scaleKey];
  if (!scale || !scale.pitches) return false;
  const pitch = note.replace(/[0-9]/g, '');
  return scale.pitches.includes(pitch);
}

/**
 * Map a normalized horizontal coordinate (0..1) and optional vertical coordinate (0..1)
 * to a piano key. The virtual keyboard strip occupies the lower portion of the camera frame
 * (or the full width when checking horizontal zone).
 */
export const KEYBOARD_ZONE = {
  left: 0.04,
  right: 0.96,
  top: 0.56,
  bottom: 0.95,
};

export function mapPointToPianoKey(normX, normY, keys = PIANO_KEYS) {
  const zoneWidth = KEYBOARD_ZONE.right - KEYBOARD_ZONE.left;
  const clampedX = Math.max(0, Math.min(0.9999, (normX - KEYBOARD_ZONE.left) / zoneWidth));
  const pct = clampedX * 100;

  // Check black keys first if the fingertip is in the upper 62% of the keyboard zone
  const zoneHeight = KEYBOARD_ZONE.bottom - KEYBOARD_ZONE.top;
  const relY = (normY - KEYBOARD_ZONE.top) / zoneHeight;

  if (relY < 0.62) {
    for (const bk of keys.blackKeys) {
      if (pct >= bk.leftPct && pct <= bk.rightPct) {
        return bk;
      }
    }
  }

  for (const wk of keys.whiteKeys) {
    if (pct >= wk.leftPct && pct <= wk.rightPct) {
      return wk;
    }
  }

  return keys.whiteKeys[0];
}

export const LEARNING_EXERCISES = [
  {
    id: 'c_major_scale',
    title: 'C Major Scale',
    difficulty: 'Beginner',
    description: 'Walk up and back down the white keys from C4 to C5 with steady presses.',
    hint: 'Keep your index finger relaxed above each glowing purple key, then dip downward to press.',
    notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
  },
  {
    id: 'twinkle',
    title: 'Twinkle Twinkle',
    difficulty: 'Beginner',
    description: 'Play the classic opening melody line using your index finger or two hands.',
    hint: 'Wait for a clean release between repeated notes like C4-C4 and G4-G4.',
    notes: ['C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4', 'F4', 'F4', 'E4', 'E4', 'D4', 'D4', 'C4'],
  },
  {
    id: 'ode_to_joy',
    title: 'Ode to Joy',
    difficulty: 'Intermediate',
    description: 'Beethoven’s famous phrase across five adjacent white keys.',
    hint: 'Hover smoothly across E4-F4-G4 without dipping too low until you want to strike.',
    notes: ['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4', 'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4'],
  },
  {
    id: 'c_triad',
    title: 'C & G Triads',
    difficulty: 'Intermediate',
    description: 'Practice skipping white keys to outline major chords.',
    hint: 'Try enabling Multi-Finger mode once you are comfortable with single-finger notes.',
    notes: ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'G4', 'B4', 'D5', 'G4'],
  },
];
