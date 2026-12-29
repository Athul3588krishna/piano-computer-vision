import React from 'react';

const PianoKey = React.memo(function PianoKey({
  keyData,
  isPressed,
  handSource,
  isHovered,
  isGuideTarget,
  isInScale,
  showShortcuts,
  onPress,
  onRelease,
}) {
  const { note, type, centerPct, shortcut } = keyData;
  const isLeft = handSource === 'Left';

  const classNames = [
    'piano-key',
    type,
    isPressed ? 'pressed' : '',
    isPressed && isLeft ? 'left-hand' : '',
    isHovered ? 'hovered' : '',
    isGuideTarget ? 'guide-target' : '',
    isInScale ? 'in-scale' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style = type === 'black' ? { left: `${centerPct}%` } : undefined;

  return (
    <button
      type="button"
      className={classNames}
      style={style}
      aria-label={`Piano key ${note}`}
      aria-pressed={isPressed}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress(note);
      }}
      onPointerUp={() => onRelease(note)}
      onPointerLeave={() => {
        if (isPressed) onRelease(note);
      }}
      onPointerCancel={() => onRelease(note)}
    >
      <span className="key-note-label">{note}</span>
      {showShortcuts && shortcut && (
        <span className="key-shortcut-label">{shortcut.toUpperCase()}</span>
      )}
    </button>
  );
});

export default PianoKey;
