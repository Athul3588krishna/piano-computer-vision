import React from 'react';
import PianoKey from './PianoKey.jsx';
import { PIANO_KEYS, isNoteInScale } from '../utils/pianoMapping.js';

export default function Piano({
  activeNotes,
  hoveredNotes,
  guideNote,
  selectedScale,
  showShortcuts,
  onManualPress,
  onManualRelease,
}) {
  const activeEntries = Object.entries(activeNotes);

  return (
    <section className="piano-section" aria-label="Virtual 2-octave piano keyboard">
      <div className="piano-header">
        <div className="piano-title-group">
          <h2 className="piano-title">Virtual Piano — C4 to B5</h2>
          <span className="piano-subtitle">24 Keys • 14 White • 10 Black</span>
        </div>

        <div className="piano-active-pills" aria-live="polite">
          {activeEntries.length === 0 ? (
            <span className="piano-subtitle">Press keys via air gesture, click, or keyboard</span>
          ) : (
            activeEntries.map(([note]) => (
              <span key={note} className="active-note-pill">
                {note}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="piano-scroll-container">
        <div className="piano-bed">
          <div className="white-keys-layer">
            {PIANO_KEYS.whiteKeys.map((wk) => (
              <PianoKey
                key={wk.note}
                keyData={wk}
                isPressed={Boolean(activeNotes[wk.note])}
                handSource={activeNotes[wk.note]}
                isHovered={hoveredNotes.has(wk.note)}
                isGuideTarget={guideNote === wk.note}
                isInScale={isNoteInScale(wk.note, selectedScale)}
                showShortcuts={showShortcuts}
                onPress={onManualPress}
                onRelease={onManualRelease}
              />
            ))}
          </div>

          <div className="black-keys-layer">
            {PIANO_KEYS.blackKeys.map((bk) => (
              <PianoKey
                key={bk.note}
                keyData={bk}
                isPressed={Boolean(activeNotes[bk.note])}
                handSource={activeNotes[bk.note]}
                isHovered={hoveredNotes.has(bk.note)}
                isGuideTarget={guideNote === bk.note}
                isInScale={isNoteInScale(bk.note, selectedScale)}
                showShortcuts={showShortcuts}
                onPress={onManualPress}
                onRelease={onManualRelease}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="piano-legend">
        <span className="legend-item">
          <span className="legend-dot right" /> Right Hand / Click
        </span>
        <span className="legend-item">
          <span className="legend-dot left" /> Left Hand
        </span>
        {guideNote && (
          <span className="legend-item">
            <span className="legend-dot guide" /> Learning Target ({guideNote})
          </span>
        )}
        {selectedScale !== 'none' && (
          <span className="legend-item">
            <span className="legend-dot scale" /> Scale Note
          </span>
        )}
      </div>
    </section>
  );
}
