import { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const WASM_CDN =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export function useHandTracking({
  videoRef,
  isCameraActive,
  enabled,
  minConfidence = 0.55,
  onFrameResults,
}) {
  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const fpsCounterRef = useRef({ frames: 0, lastTs: performance.now() });
  const onFrameRef = useRef(onFrameResults);

  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [modelError, setModelError] = useState(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    onFrameRef.current = onFrameResults;
  }, [onFrameResults]);

  const loadModel = useCallback(async () => {
    if (landmarkerRef.current) {
      setModelStatus('ready');
      return landmarkerRef.current;
    }

    setModelStatus('loading');
    setModelError(null);

    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN);

      let handLandmarker;
      try {
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: minConfidence,
          minHandPresenceConfidence: minConfidence,
          minTrackingConfidence: minConfidence,
        });
      } catch {
        // Fallback to CPU delegate if WebGL GPU delegate isn't available
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: minConfidence,
          minHandPresenceConfidence: minConfidence,
          minTrackingConfidence: minConfidence,
        });
      }

      landmarkerRef.current = handLandmarker;
      setModelStatus('ready');
      return handLandmarker;
    } catch (err) {
      setModelStatus('error');
      setModelError(
        err?.message ||
          'Failed to load MediaPipe Hand Landmarker model. Check your internet connection and retry.'
      );
      return null;
    }
  }, [minConfidence]);

  // Keep confidence options updated when sensitivity changes
  useEffect(() => {
    const lm = landmarkerRef.current;
    if (!lm) return;
    try {
      lm.setOptions({
        minHandDetectionConfidence: minConfidence,
        minHandPresenceConfidence: minConfidence,
        minTrackingConfidence: minConfidence,
      });
    } catch {
      // Ignore if mid-frame
    }
  }, [minConfidence]);

  // Load model lazily as soon as camera turns on & tracking is enabled
  useEffect(() => {
    if (isCameraActive && enabled && modelStatus === 'idle') {
      loadModel();
    }
  }, [isCameraActive, enabled, modelStatus, loadModel]);

  // Main real-time detection loop
  useEffect(() => {
    if (!isCameraActive || !enabled || modelStatus !== 'ready') {
      setFps(0);
      return;
    }

    let cancelled = false;

    const loop = (now) => {
      if (cancelled) return;

      const video = videoRef.current;
      const lm = landmarkerRef.current;

      if (video && lm && video.readyState >= 2) {
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          try {
            const results = lm.detectForVideo(video, now);
            onFrameRef.current?.(results, now);
          } catch {
            // Skip occasional transient frame errors
          }

          fpsCounterRef.current.frames += 1;
          const elapsed = now - fpsCounterRef.current.lastTs;
          if (elapsed >= 600) {
            const nextFps = Math.round((fpsCounterRef.current.frames * 1000) / elapsed);
            setFps(nextFps);
            fpsCounterRef.current.frames = 0;
            fpsCounterRef.current.lastTs = now;
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isCameraActive, enabled, modelStatus, videoRef]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  return {
    modelStatus,
    modelError,
    fps,
    reloadModel: loadModel,
  };
}
