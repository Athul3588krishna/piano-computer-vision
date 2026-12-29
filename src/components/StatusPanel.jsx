import React from 'react';
import { Activity } from 'lucide-react';

export default function StatusPanel({
  cameraStatus,
  modelStatus,
  handsCount,
  detectedHands,
  activeFinger,
  currentNote,
  fps,
  audioStatus,
}) {
  const camClass =
    cameraStatus === 'active'
      ? 'good'
      : cameraStatus === 'loading'
        ? 'warn'
        : cameraStatus === 'error'
          ? 'bad'
          : '';

  const handText =
    modelStatus === 'loading'
      ? 'Loading AI'
      : modelStatus === 'error'
        ? 'Model Err'
        : handsCount > 0
          ? detectedHands.join(' + ')
          : 'No Hand';

  const audioClass =
    audioStatus === 'ready'
      ? 'good'
      : audioStatus === 'muted'
        ? 'warn'
        : audioStatus === 'error'
          ? 'bad'
          : '';

  return (
    <section className="glass-panel" aria-label="Live telemetry status">
      <div className="panel-heading">
        <h3>
          <Activity size={14} /> Live Status
        </h3>
      </div>

      <div className="status-grid">
        <div className="stat-card">
          <span className="stat-label">Camera</span>
          <span className={`stat-value ${camClass}`}>
            {cameraStatus === 'active'
              ? 'Active'
              : cameraStatus === 'loading'
                ? 'Loading'
                : cameraStatus === 'error'
                  ? 'Error'
                  : 'Off'}
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Hand Detection</span>
          <span className={`stat-value ${handsCount > 0 ? 'accent' : ''}`}>
            {handText}
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Active Finger</span>
          <span className="stat-value">{activeFinger || '—'}</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Current Note</span>
          <span className="stat-value accent">{currentNote || '—'}</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Tracking FPS</span>
          <span className="stat-value">{fps > 0 ? `${fps} fps` : '—'}</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Audio Engine</span>
          <span className={`stat-value ${audioClass}`}>
            {audioStatus === 'ready'
              ? 'Ready'
              : audioStatus === 'muted'
                ? 'Muted'
                : audioStatus === 'error'
                  ? 'Error'
                  : 'Tap to Start'}
          </span>
        </div>
      </div>
    </section>
  );
}
