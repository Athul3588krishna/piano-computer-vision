import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import Camera from './components/Camera.jsx';
import Piano from './components/Piano.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import StatusPanel from './components/StatusPanel.jsx';
import LearningMode from './components/LearningMode.jsx';
import RecordingPanel from './components/RecordingPanel.jsx';
import { useCamera } from './hooks/useCamera.js';
import { useHandTracking } from './hooks/useHandTracking.js';
import { usePianoAudio } from './hooks/usePianoAudio.js';
import {
  DEFAULT_GESTURE_CONFIG,
  FingerGestureEngine,
} from './utils/gestureDetection.js';
import {
  LEARNING_EXERCISES,
  SHORTCUT_TO_NOTE,
} from './utils/pianoMapping.js';
import './App.css';

const STORAGE_KEY = 'air_piano_ai_recordings_v1';

function loadSavedRecordings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState('home'); // home | guide | settings
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Studio settings
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showShortcuts, setShowShortcuts] = useState(true);
  const [multiFinger, setMultiFinger] = useState(false);
  const [sensitivity, setSensitivity] = useState(DEFAULT_GESTURE_CONFIG.sensitivity);
  const [cooldownMs, setCooldownMs] = useState(DEFAULT_GESTURE_CONFIG.cooldownMs);
  const [selectedScale, setSelectedScale] = useState('none');

  // UI tab inside sidebar
  const [sideTab, setSideTab] = useState('controls'); // controls | learn | record

  // Learning mode
  const [learningEnabled, setLearningEnabled] = useState(false);
  const [exerciseId, setExerciseId] = useState(LEARNING_EXERCISES[0].id);
  const [lessonStep, setLessonStep] = useState(0);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [currentTake, setCurrentTake] = useState([]);
  const [savedRecordings, setSavedRecordings] = useState(loadSavedRecordings);
  const recordStartRef = useRef(0);
  const playbackTimersRef = useRef([]);

  // High-frequency refs & minimal reactive state
  const trackerRef = useRef(null);
  const gestureEngineRef = useRef(new FingerGestureEngine());
  const isPlayingRef = useRef(isPlaying);
  const isRecordingRef = useRef(isRecording);
  const learningRef = useRef({ enabled: learningEnabled, exerciseId, step: lessonStep });
  const toastTimerRef = useRef(null);
  const hoveredKeySignatureRef = useRef('');

  const [activeNotes, setActiveNotes] = useState({}); // { [note]: 'Right' | 'Left' | 'Manual' }
  const [hoveredNotes, setHoveredNotes] = useState(() => new Set());
  const [handsCount, setHandsCount] = useState(0);
  const [detectedHands, setDetectedHands] = useState([]);
  const [activeFinger, setActiveFinger] = useState('');
  const [currentNote, setCurrentNote] = useState('');
  const [lastNoteToast, setLastNoteToast] = useState(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    learningRef.current = { enabled: learningEnabled, exerciseId, step: lessonStep };
  }, [learningEnabled, exerciseId, lessonStep]);

  // Core hooks
  const camera = useCamera();
  const audio = usePianoAudio();

  const currentExercise =
    LEARNING_EXERCISES.find((e) => e.id === exerciseId) || LEARNING_EXERCISES[0];
  const guideNote =
    learningEnabled && lessonStep < currentExercise.notes.length
      ? currentExercise.notes[lessonStep]
      : null;

  const triggerNoteOn = useCallback(
    (note, source = 'Right', fingerLabel = 'Key', velocity = 0.8) => {
      audio.playNote(note, velocity);

      setActiveNotes((prev) => ({ ...prev, [note]: source }));
      setCurrentNote(note);
      setActiveFinger(fingerLabel);
      setLastNoteToast({ note, id: `${note}-${Date.now()}` });

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setLastNoteToast(null);
      }, 900);

      if (isRecordingRef.current) {
        const time = Math.max(0, Math.round(performance.now() - recordStartRef.current));
        setCurrentTake((prev) => [...prev, { note, time, velocity }]);
      }

      const learn = learningRef.current;
      if (learn.enabled) {
        const ex =
          LEARNING_EXERCISES.find((e) => e.id === learn.exerciseId) ||
          LEARNING_EXERCISES[0];
        if (ex.notes[learn.step] === note) {
          setLessonStep((s) => s + 1);
        }
      }
    },
    [audio]
  );

  const triggerNoteOff = useCallback(
    (note) => {
      audio.releaseNote(note);
      setActiveNotes((prev) => {
        if (!prev[note]) return prev;
        const next = { ...prev };
        delete next[note];
        return next;
      });
    },
    [audio]
  );

  // Per-frame MediaPipe callback
  const handleFrameResults = useCallback(
    (results, timestampMs) => {
      const config = {
        ...DEFAULT_GESTURE_CONFIG,
        sensitivity,
        multiFinger,
        mirrorX: mirrorCamera,
        cooldownMs,
      };

      const { events, pointerCursors, hoveredNotes: nextHovered } =
        gestureEngineRef.current.processFrame(results, timestampMs, config);

      // Draw skeleton & strike zone overlay directly on HTML5 canvas
      trackerRef.current?.draw(results, pointerCursors, {
        mirrorX: mirrorCamera,
        isPlaying: isPlayingRef.current,
        guideNote,
      });

      // Update hand status only when changed
      const numHands = results?.landmarks?.length || 0;
      const handLabels = (results?.handednesses || [])
        .slice(0, numHands)
        .map((h) => h?.[0]?.categoryName || 'Hand');

      setHandsCount((prev) => (prev === numHands ? prev : numHands));
      setDetectedHands((prev) =>
        prev.join(',') === handLabels.join(',') ? prev : handLabels
      );

      // Update hovered key highlights only when the set changes
      const sig = Array.from(nextHovered).sort().join(',');
      if (sig !== hoveredKeySignatureRef.current) {
        hoveredKeySignatureRef.current = sig;
        setHoveredNotes(new Set(nextHovered));
      }

      // Trigger audio & visual events only when Start Playing is active
      if (isPlayingRef.current) {
        for (const ev of events) {
          if (ev.type === 'press') {
            triggerNoteOn(
              ev.note,
              ev.handedness,
              `${ev.handedness} ${ev.finger}`,
              ev.velocity
            );
          } else if (ev.type === 'release') {
            triggerNoteOff(ev.note);
          }
        }
      }
    },
    [
      sensitivity,
      multiFinger,
      mirrorCamera,
      cooldownMs,
      guideNote,
      triggerNoteOn,
      triggerNoteOff,
    ]
  );

  const tracking = useHandTracking({
    videoRef: camera.videoRef,
    isCameraActive: camera.isActive,
    enabled: trackingEnabled,
    minConfidence: Math.max(0.4, 0.8 - sensitivity * 0.35),
    onFrameResults: handleFrameResults,
  });

  // Clear canvas when camera stops or tracking disabled
  useEffect(() => {
    if (!camera.isActive || !trackingEnabled) {
      trackerRef.current?.clear();
      setHandsCount(0);
      setDetectedHands([]);
      setHoveredNotes(new Set());
      gestureEngineRef.current.reset();
    }
  }, [camera.isActive, trackingEnabled]);

  // Computer keyboard shortcuts for direct play / testing
  useEffect(() => {
    const heldKeys = new Set();

    const onKeyDown = (e) => {
      if (
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)
      ) {
        return;
      }
      const note = SHORTCUT_TO_NOTE[e.key.toLowerCase()];
      if (!note || heldKeys.has(note)) return;
      heldKeys.add(note);
      triggerNoteOn(note, 'Right', `Key ${e.key.toUpperCase()}`, 0.78);
    };

    const onKeyUp = (e) => {
      const note = SHORTCUT_TO_NOTE[e.key.toLowerCase()];
      if (!note) return;
      heldKeys.delete(note);
      triggerNoteOff(note);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerNoteOn, triggerNoteOff]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleStartCamera = async () => {
    await audio.initAudio();
    const ok = await camera.startCamera();
    if (ok) {
      setIsPlaying(true);
    }
  };

  const handleStopCamera = () => {
    setIsPlaying(false);
    camera.stopCamera();
    setActiveNotes({});
    trackerRef.current?.clear();
  };

  const handleStartPlaying = async () => {
    await audio.initAudio();
    setIsPlaying(true);
  };

  const handleStopPlaying = () => {
    setIsPlaying(false);
    Object.keys(activeNotes).forEach((note) => audio.releaseNote(note));
    setActiveNotes({});
    gestureEngineRef.current.reset();
  };

  // Recording helpers
  const clearPlaybackTimers = () => {
    playbackTimersRef.current.forEach((id) => clearTimeout(id));
    playbackTimersRef.current = [];
  };

  const playNoteSequence = async (notesList) => {
    if (!notesList.length) return;
    await audio.initAudio();
    clearPlaybackTimers();
    setIsPlayingBack(true);

    let maxTime = 0;
    notesList.forEach((ev) => {
      maxTime = Math.max(maxTime, ev.time);
      const tOn = setTimeout(() => {
        audio.triggerNoteWithDuration(ev.note, '4n', ev.velocity ?? 0.78);
        setActiveNotes((prev) => ({ ...prev, [ev.note]: 'Right' }));
        setCurrentNote(ev.note);
      }, ev.time);

      const tOff = setTimeout(() => {
        setActiveNotes((prev) => {
          const next = { ...prev };
          delete next[ev.note];
          return next;
        });
      }, ev.time + 320);

      playbackTimersRef.current.push(tOn, tOff);
    });

    const tEnd = setTimeout(() => {
      setIsPlayingBack(false);
    }, maxTime + 450);
    playbackTimersRef.current.push(tEnd);
  };

  const handleStartRecord = async () => {
    await audio.initAudio();
    setCurrentTake([]);
    recordStartRef.current = performance.now();
    setIsRecording(true);
  };

  const handleStopRecord = () => {
    setIsRecording(false);
  };

  const handleSaveTake = () => {
    if (currentTake.length === 0) return;
    const durationMs = currentTake[currentTake.length - 1].time + 300;
    const entry = {
      id: `take-${Date.now()}`,
      name: `Take ${savedRecordings.length + 1}`,
      durationMs,
      notes: currentTake,
    };
    const next = [entry, ...savedRecordings].slice(0, 8);
    setSavedRecordings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleDeleteSaved = (id) => {
    const next = savedRecordings.filter((r) => r.id !== id);
    setSavedRecordings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    return () => {
      clearPlaybackTimers();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />

      <main className="studio-main">
        <div className="workspace-grid">
          {/* Primary Stage: Camera + Virtual Piano */}
          <div className="stage-column">
            <Camera
              videoRef={camera.videoRef}
              trackerRef={trackerRef}
              cameraStatus={camera.status}
              cameraError={camera.error}
              modelStatus={tracking.modelStatus}
              modelError={tracking.modelError}
              mirrored={mirrorCamera}
              showSkeleton={showSkeleton}
              fps={tracking.fps}
              handsCount={handsCount}
              lastNote={lastNoteToast}
              isRecording={isRecording}
              isPlaying={isPlaying}
              onStartCamera={handleStartCamera}
              onRetryModel={tracking.reloadModel}
            />

            <Piano
              activeNotes={activeNotes}
              hoveredNotes={hoveredNotes}
              guideNote={guideNote}
              selectedScale={selectedScale}
              showShortcuts={showShortcuts}
              onManualPress={(note) => triggerNoteOn(note, 'Right', 'Pointer', 0.8)}
              onManualRelease={triggerNoteOff}
            />

            <div className="inline-note-banner">
              <span>
                <strong>Tip:</strong> Hover your index finger over any key inside the camera strike zone, then dip or curl downward to press a note.
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>
                Z–J / 1–U Keys Active
              </span>
            </div>
          </div>

          {/* Right Sidebar */}
          <aside className="sidebar-column">
            <StatusPanel
              cameraStatus={camera.status}
              modelStatus={tracking.modelStatus}
              handsCount={handsCount}
              detectedHands={detectedHands}
              activeFinger={activeFinger}
              currentNote={currentNote}
              fps={tracking.fps}
              audioStatus={audio.audioStatus}
            />

            <div className="tabs-bar" role="tablist" aria-label="Studio panel tabs">
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'controls'}
                className={`tab-btn ${sideTab === 'controls' ? 'active' : ''}`}
                onClick={() => setSideTab('controls')}
              >
                Controls
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'learn'}
                className={`tab-btn ${sideTab === 'learn' ? 'active' : ''}`}
                onClick={() => setSideTab('learn')}
              >
                Learn
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'record'}
                className={`tab-btn ${sideTab === 'record' ? 'active' : ''}`}
                onClick={() => setSideTab('record')}
              >
                Record
              </button>
            </div>

            {sideTab === 'controls' && (
              <ControlPanel
                cameraActive={camera.isActive}
                cameraLoading={camera.isLoading}
                isPlaying={isPlaying}
                onStartCamera={handleStartCamera}
                onStopCamera={handleStopCamera}
                onStartPlaying={handleStartPlaying}
                onStopPlaying={handleStopPlaying}
                volume={audio.volume}
                onVolumeChange={audio.setVolume}
                soundEnabled={audio.soundEnabled}
                onSoundToggle={audio.setSoundEnabled}
                trackingEnabled={trackingEnabled}
                onTrackingToggle={setTrackingEnabled}
                mirrorCamera={mirrorCamera}
                onMirrorToggle={setMirrorCamera}
                showSkeleton={showSkeleton}
                onSkeletonToggle={setShowSkeleton}
                multiFinger={multiFinger}
                onMultiFingerToggle={setMultiFinger}
                sensitivity={sensitivity}
                onSensitivityChange={setSensitivity}
                preset={audio.preset}
                onPresetChange={audio.setPreset}
                selectedScale={selectedScale}
                onScaleChange={setSelectedScale}
                metronomeOn={audio.metronomeOn}
                onMetronomeToggle={audio.setMetronomeOn}
                bpm={audio.bpm}
                onBpmChange={audio.setBpm}
              />
            )}

            {sideTab === 'learn' && (
              <LearningMode
                enabled={learningEnabled}
                onToggle={(next) => {
                  setLearningEnabled(next);
                  if (next) setLessonStep(0);
                }}
                exerciseId={exerciseId}
                onSelectExercise={(id) => {
                  setExerciseId(id);
                  setLessonStep(0);
                }}
                stepIndex={lessonStep}
                onReset={() => setLessonStep(0)}
              />
            )}

            {sideTab === 'record' && (
              <RecordingPanel
                isRecording={isRecording}
                isPlayingBack={isPlayingBack}
                currentTake={currentTake}
                savedRecordings={savedRecordings}
                onStartRecord={handleStartRecord}
                onStopRecord={handleStopRecord}
                onPlayback={() => playNoteSequence(currentTake)}
                onClear={() => setCurrentTake([])}
                onSaveTake={handleSaveTake}
                onPlaySaved={(rec) => playNoteSequence(rec.notes)}
                onDeleteSaved={handleDeleteSaved}
              />
            )}
          </aside>
        </div>
      </main>

      {/* How to Play Modal */}
      {activeView === 'guide' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="How to Play Air Piano AI"
          onClick={() => setActiveView('home')}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>How to Play Air Piano AI</h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setActiveView('home')}
                aria-label="Close guide"
              >
                <X size={16} />
              </button>
            </div>

            <div className="guide-step">
              <div className="guide-num">1</div>
              <div>
                <h4>Allow Webcam Access</h4>
                <p>Click Start Camera so MediaPipe AI can track up to two hands in real time at 30–60 FPS. No video ever leaves your device.</p>
              </div>
            </div>

            <div className="guide-step">
              <div className="guide-num">2</div>
              <div>
                <h4>Position Hands Above the Strike Zone</h4>
                <p>Place one or both hands in front of your webcam so your fingertips hover over the glowing translucent keyboard guide.</p>
              </div>
            </div>

            <div className="guide-step">
              <div className="guide-num">3</div>
              <div>
                <h4>Use a Press &amp; Release Gesture</h4>
                <p>Rather than triggering randomly on hover, Air Piano AI detects a real finger press via downward velocity and PIP joint curl. Lift your finger to release and reset.</p>
              </div>
            </div>

            <div className="guide-step">
              <div className="guide-num">4</div>
              <div>
                <h4>Try Multi-Finger &amp; Keyboard Shortcuts</h4>
                <p>Toggle Multi-Finger Mode to play chords with index, middle, ring, and little fingers. You can also play anytime using keys Z–J (white) and 1–U (black).</p>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setActiveView('home')}
            >
              Got It, Back to Studio
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {activeView === 'settings' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Gesture and Studio Settings"
          onClick={() => setActiveView('home')}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Advanced Calibration</h2>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setActiveView('home')}
                aria-label="Close settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="control-row">
              <div className="control-label">
                <span>Press Gesture Sensitivity</span>
                <span className="control-value">{Math.round(sensitivity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.15"
                max="0.95"
                step="0.05"
                value={sensitivity}
                onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                className="range-slider"
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Higher values require a lighter downward tap; lower values prevent accidental notes.
              </span>
            </div>

            <div className="control-row">
              <div className="control-label">
                <span>Note Repeat Cooldown</span>
                <span className="control-value">{cooldownMs} ms</span>
              </div>
              <input
                type="range"
                min="80"
                max="400"
                step="10"
                value={cooldownMs}
                onChange={(e) => setCooldownMs(parseInt(e.target.value, 10))}
                className="range-slider"
              />
            </div>

            <div className="toggle-list">
              <div className="toggle-row">
                <span>Show Keyboard Shortcut Labels</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={showShortcuts}
                  className={`switch ${showShortcuts ? 'on' : ''}`}
                  onClick={() => setShowShortcuts((v) => !v)}
                >
                  <span className="switch-knob" />
                </button>
              </div>
              <div className="toggle-row">
                <span>Mirror Webcam Feed</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mirrorCamera}
                  className={`switch ${mirrorCamera ? 'on' : ''}`}
                  onClick={() => setMirrorCamera((v) => !v)}
                >
                  <span className="switch-knob" />
                </button>
              </div>
              <div className="toggle-row">
                <span>Multi-Finger Tracking (4 fingers/hand)</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={multiFinger}
                  className={`switch ${multiFinger ? 'on' : ''}`}
                  onClick={() => setMultiFinger((v) => !v)}
                >
                  <span className="switch-knob" />
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setActiveView('home')}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
