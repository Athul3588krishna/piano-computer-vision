import React from 'react';
import { AlertCircle, Camera as CameraIcon, Play, VideoOff } from 'lucide-react';
import HandTracker from './HandTracker.jsx';

export default function Camera({
  videoRef,
  trackerRef,
  cameraStatus,
  cameraError,
  modelStatus,
  modelError,
  mirrored,
  showSkeleton,
  fps,
  handsCount,
  lastNote,
  isRecording,
  isPlaying,
  onStartCamera,
  onRetryModel,
}) {
  const showPlaceholder = cameraStatus !== 'active';

  return (
    <section className="camera-stage" aria-label="Live webcam and hand tracking stage">
      <video
        ref={videoRef}
        className={`camera-video ${mirrored ? 'mirrored' : ''}`}
        playsInline
        muted
        autoPlay
      />

      <HandTracker ref={trackerRef} showSkeleton={showSkeleton} />

      {/* Top HUD */}
      <div className="camera-hud-top">
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div className="hud-badge">
            <span
              className={`status-dot ${
                cameraStatus === 'active'
                  ? 'live'
                  : cameraStatus === 'loading'
                    ? 'loading'
                    : cameraStatus === 'error'
                      ? 'error'
                      : ''
              }`}
            />
            <span>
              {cameraStatus === 'active'
                ? isPlaying
                  ? 'LIVE • PLAYING'
                  : 'LIVE PREVIEW'
                : cameraStatus === 'loading'
                  ? 'CONNECTING CAM'
                  : cameraStatus === 'error'
                    ? 'CAM ERROR'
                    : 'CAM OFF'}
            </span>
          </div>

          {isRecording && (
            <div className="hud-badge" style={{ borderColor: 'rgba(251, 113, 133, 0.5)' }}>
              <span className="status-dot recording" />
              <span>REC</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {cameraStatus === 'active' && modelStatus === 'loading' && (
            <div className="hud-badge">
              <span className="status-dot loading" />
              <span>Loading AI Model…</span>
            </div>
          )}

          {cameraStatus === 'active' && modelStatus === 'ready' && (
            <div className="hud-badge">
              <span>{handsCount} {handsCount === 1 ? 'Hand' : 'Hands'}</span>
              <span style={{ opacity: 0.4 }}>|</span>
              <span>{fps} FPS</span>
            </div>
          )}
        </div>
      </div>

      {/* Model error banner overlay */}
      {cameraStatus === 'active' && modelStatus === 'error' && (
        <div className="camera-placeholder" style={{ background: 'rgba(7,9,14,0.82)' }}>
          <div className="placeholder-icon error">
            <AlertCircle size={26} />
          </div>
          <h3>Hand Tracking Model Error</h3>
          <p>{modelError}</p>
          <button type="button" className="btn btn-primary" onClick={onRetryModel}>
            Retry Loading AI Model
          </button>
        </div>
      )}

      {/* Active played note toast */}
      {lastNote && cameraStatus === 'active' && (
        <div className="camera-note-toast" key={lastNote.id}>
          {lastNote.note}
        </div>
      )}

      {/* Idle / Loading / Error placeholder */}
      {showPlaceholder && (
        <div className="camera-placeholder">
          {cameraStatus === 'loading' ? (
            <>
              <div className="spinner" />
              <h3>Starting Webcam…</h3>
              <p>Please allow camera access in your browser prompt to enable real-time hand tracking.</p>
            </>
          ) : cameraStatus === 'error' ? (
            <>
              <div className="placeholder-icon error">
                <VideoOff size={26} />
              </div>
              <h3>Camera Unavailable</h3>
              <p>{cameraError}</p>
              <button type="button" className="btn btn-primary" onClick={onStartCamera}>
                <CameraIcon size={16} />
                Try Again
              </button>
            </>
          ) : (
            <>
              <div className="placeholder-icon">
                <CameraIcon size={26} />
              </div>
              <h3>Touchless Air Piano Studio</h3>
              <p>
                Enable your webcam to track both hands in real time with MediaPipe AI. You can also play the virtual keyboard directly using mouse, touch, or keyboard shortcuts.
              </p>
              <button type="button" className="btn btn-primary" onClick={onStartCamera}>
                <Play size={16} />
                Start Camera
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
