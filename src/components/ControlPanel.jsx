import React from 'react';
import {
  Camera,
  CameraOff,
  Play,
  Sliders,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SOUND_PRESETS } from '../hooks/usePianoAudio.js';
import { SCALES } from '../utils/pianoMapping.js';

function SwitchRow({ label, checked, onChange }) {
  return (
    <div className="toggle-row">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`switch ${checked ? 'on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-knob" />
      </button>
    </div>
  );
}

export default function ControlPanel({
  cameraActive,
  cameraLoading,
  isPlaying,
  onStartCamera,
  onStopCamera,
  onStartPlaying,
  onStopPlaying,
  volume,
  onVolumeChange,
  soundEnabled,
  onSoundToggle,
  trackingEnabled,
  onTrackingToggle,
  mirrorCamera,
  onMirrorToggle,
  showSkeleton,
  onSkeletonToggle,
  multiFinger,
  onMultiFingerToggle,
  sensitivity,
  onSensitivityChange,
  preset,
  onPresetChange,
  selectedScale,
  onScaleChange,
  metronomeOn,
  onMetronomeToggle,
  bpm,
  onBpmChange,
}) {
  return (
    <section className="glass-panel" aria-label="Instrument controls">
      <div className="panel-heading">
        <h3>
          <Sliders size={14} /> Studio Controls
        </h3>
      </div>

      {/* Primary Camera & Play Actions */}
      <div className="btn-grid">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onStartCamera}
          disabled={cameraActive || cameraLoading}
        >
          <Camera size={15} />
          Start Camera
        </button>

        <button
          type="button"
          className="btn btn-danger"
          onClick={onStopCamera}
          disabled={!cameraActive && !cameraLoading}
        >
          <CameraOff size={15} />
          Stop Camera
        </button>

        <button
          type="button"
          className="btn btn-violet"
          onClick={onStartPlaying}
          disabled={isPlaying}
        >
          <Play size={15} />
          Start Playing
        </button>

        <button
          type="button"
          className="btn"
          onClick={onStopPlaying}
          disabled={!isPlaying}
        >
          <Square size={14} />
          Stop Playing
        </button>
      </div>

      {/* Volume */}
      <div className="control-row">
        <div className="control-label">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            Master Volume
          </span>
          <span className="control-value">
            {soundEnabled ? `${Math.round(volume * 100)}%` : 'Muted'}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
          className="range-slider"
          aria-label="Master Volume"
        />
      </div>

      {/* Gesture Sensitivity */}
      <div className="control-row">
        <div className="control-label">
          <span>Gesture Sensitivity</span>
          <span className="control-value">{Math.round(sensitivity * 100)}%</span>
        </div>
        <input
          type="range"
          min="0.15"
          max="0.95"
          step="0.05"
          value={sensitivity}
          onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
          className="range-slider"
          aria-label="Gesture Sensitivity"
        />
      </div>

      {/* Sound Preset & Scale */}
      <div className="control-row">
        <label className="control-label" htmlFor="sound-preset-select">
          <span>Piano Sound</span>
        </label>
        <select
          id="sound-preset-select"
          className="studio-select"
          value={preset}
          onChange={(e) => onPresetChange(e.target.value)}
        >
          {Object.entries(SOUND_PRESETS).map(([key, item]) => (
            <option key={key} value={key}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className="control-row">
        <label className="control-label" htmlFor="scale-select">
          <span>Musical Scale Highlight</span>
        </label>
        <select
          id="scale-select"
          className="studio-select"
          value={selectedScale}
          onChange={(e) => onScaleChange(e.target.value)}
        >
          {Object.entries(SCALES).map(([key, item]) => (
            <option key={key} value={key}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {/* Metronome */}
      <div className="toggle-list">
        <SwitchRow label="Sound Enabled" checked={soundEnabled} onChange={onSoundToggle} />
        <SwitchRow label="AI Hand Tracking" checked={trackingEnabled} onChange={onTrackingToggle} />
        <SwitchRow label="Show Hand Skeleton" checked={showSkeleton} onChange={onSkeletonToggle} />
        <SwitchRow label="Mirror Camera" checked={mirrorCamera} onChange={onMirrorToggle} />
        <SwitchRow label="Multi-Finger Mode" checked={multiFinger} onChange={onMultiFingerToggle} />
        <SwitchRow label={`Metronome (${bpm} BPM)`} checked={metronomeOn} onChange={onMetronomeToggle} />
      </div>

      {metronomeOn && (
        <div className="control-row">
          <div className="control-label">
            <span>Tempo (BPM)</span>
            <span className="control-value">{bpm}</span>
          </div>
          <input
            type="range"
            min="60"
            max="180"
            step="5"
            value={bpm}
            onChange={(e) => onBpmChange(parseInt(e.target.value, 10))}
            className="range-slider"
            aria-label="Metronome Tempo"
          />
        </div>
      )}
    </section>
  );
}
