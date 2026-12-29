import { useCallback, useEffect, useRef, useState } from 'react';

function mapCameraError(err) {
  if (!err) return 'Unable to access the webcam.';
  switch (err.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Webcam permission was denied. Please allow camera access in your browser address bar and try again.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No webcam was detected on this device. Connect a camera and click Start Camera.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Your webcam is currently in use by another application. Close other apps using the camera and retry.';
    case 'OverconstrainedError':
      return 'Requested camera resolution is not supported by your webcam. Please try again.';
    default:
      return err.message || 'Could not start the webcam stream.';
  }
}

export function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [status, setStatus] = useState('idle'); // idle | loading | active | error
  const [error, setError] = useState(null);
  const [resolution, setResolution] = useState(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setResolution(null);
    setStatus('idle');
    setError(null);
  }, []);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = 'Your browser does not support webcam access (MediaDevices API). Try Chrome, Edge, or Firefox.';
      setError(msg);
      setStatus('error');
      return false;
    }

    stopCamera();
    setStatus('loading');
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          setStatus('error');
          setError('Camera stream was interrupted or disconnected.');
          streamRef.current = null;
        };
      }

      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play();
        setResolution({
          width: videoEl.videoWidth || 1280,
          height: videoEl.videoHeight || 720,
        });
      }

      setStatus('active');
      return true;
    } catch (err) {
      setStatus('error');
      setError(mapCameraError(err));
      return false;
    }
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    videoRef,
    status,
    error,
    resolution,
    isActive: status === 'active',
    isLoading: status === 'loading',
    startCamera,
    stopCamera,
  };
}
