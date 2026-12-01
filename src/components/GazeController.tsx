import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

interface GazeControllerProps {
  enabled: boolean;
  onPoint: (point: { x: number; y: number } | null) => void;
  onStatus: (status: string) => void;
}

export function GazeController({ enabled, onPoint, onStatus }: GazeControllerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function start() {
      if (!enabled) return;
      try {
        onStatus('Requesting camera access…');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        if (cancelled) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        onStatus('Loading experimental gaze model…');
        const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm');
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        landmarkerRef.current = landmarker;
        onStatus('Experimental gaze tracking active');

        const loop = () => {
          const video = videoRef.current;
          const tracker = landmarkerRef.current;
          if (video && tracker && video.readyState >= 2) {
            const result = tracker.detectForVideo(video, performance.now());
            const face = result.faceLandmarks?.[0];
            if (face) {
              const left = face[468];
              const right = face[473];
              const nose = face[1];
              if (left && right && nose) {
                const eyeX = (left.x + right.x) / 2;
                const eyeY = (left.y + right.y) / 2;
                const x = Math.min(0.98, Math.max(0.02, 0.5 + (eyeX - nose.x) * 4));
                const y = Math.min(0.98, Math.max(0.02, 0.5 + (eyeY - nose.y) * 5));
                onPoint({ x, y });
              }
            }
          }
          animationRef.current = requestAnimationFrame(loop);
        };
        loop();
      } catch (error) {
        const message = error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'Camera permission was not granted.'
          : 'Camera or gaze model could not start.';
        setCameraError(message);
        onStatus(message);
      }
    }
    start();
    return () => {
      cancelled = true;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      onPoint(null);
    };
  }, [enabled, onPoint, onStatus]);

  if (!enabled) return null;
  return (
    <aside className="gaze-panel" aria-label="Experimental eye gaze status">
      <video ref={videoRef} className="gaze-video" muted playsInline aria-label="Local camera preview" />
      <div>
        <strong>Eye gaze prototype</strong>
        <p>{cameraError || 'Camera processing stays in this browser. This prototype needs good lighting and a steady position.'}</p>
      </div>
    </aside>
  );
}
