import React from 'react';
import { Circle, Play, Save, Square, Trash2 } from 'lucide-react';

export default function RecordingPanel({
  isRecording,
  isPlayingBack,
  currentTake,
  savedRecordings,
  onStartRecord,
  onStopRecord,
  onPlayback,
  onClear,
  onSaveTake,
  onPlaySaved,
  onDeleteSaved,
}) {
  return (
    <section className="glass-panel" aria-label="Recording studio">
      <div className="panel-heading">
        <h3>
          <Circle size={12} fill={isRecording ? '#fb7185' : 'none'} color={isRecording ? '#fb7185' : 'currentColor'} />
          Recording Studio
        </h3>
        <span className="control-value">{currentTake.length} notes</span>
      </div>

      <div className="btn-grid">
        {!isRecording ? (
          <button
            type="button"
            className="btn btn-danger"
            onClick={onStartRecord}
            disabled={isPlayingBack}
          >
            <Circle size={13} fill="#fb7185" />
            Record
          </button>
        ) : (
          <button type="button" className="btn btn-danger" onClick={onStopRecord}>
            <Square size={13} />
            Stop Rec
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={onPlayback}
          disabled={isRecording || isPlayingBack || currentTake.length === 0}
        >
          <Play size={14} />
          {isPlayingBack ? 'Playing…' : 'Playback'}
        </button>

        <button
          type="button"
          className="btn"
          onClick={onSaveTake}
          disabled={isRecording || currentTake.length === 0}
        >
          <Save size={14} />
          Save Take
        </button>

        <button
          type="button"
          className="btn"
          onClick={onClear}
          disabled={isRecording || currentTake.length === 0}
        >
          <Trash2 size={14} />
          Clear
        </button>
      </div>

      <div className="recording-list" aria-label="Recorded note sequence">
        {currentTake.length === 0 ? (
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {isRecording
              ? 'Recording… play notes to capture timestamps.'
              : 'No notes recorded yet. Click Record and play!'}
          </span>
        ) : (
          currentTake.map((ev, idx) => (
            <span key={`${ev.note}-${ev.time}-${idx}`} className="rec-chip">
              {ev.note}
            </span>
          ))
        )}
      </div>

      {savedRecordings.length > 0 && (
        <div className="saved-list">
          <span className="stat-label">Saved Takes (Local Storage)</span>
          {savedRecordings.map((rec) => (
            <div key={rec.id} className="saved-item">
              <div>
                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{rec.name}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  {rec.notes.length} notes • {(rec.durationMs / 1000).toFixed(1)}s
                </div>
              </div>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onPlaySaved(rec)}
                  disabled={isPlayingBack || isRecording}
                  title="Play saved recording"
                >
                  <Play size={12} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => onDeleteSaved(rec.id)}
                  title="Delete saved recording"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
