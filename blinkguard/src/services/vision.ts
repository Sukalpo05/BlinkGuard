import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import type { MonitorSnapshot } from '../types';

// Runs entirely in the browser. Only the model files are downloaded; no video leaves the device.
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
export const IDLE: MonitorSnapshot = { status: 'off', faceDetected: false, blinkRate: null, sessionSeconds: 0, faceDistanceCm: null, totalBlinks: 0, blinkPulse: 0, error: '' };

let model: Promise<FaceLandmarker> | null = null;
async function create() {
  const files = await FilesetResolver.forVisionTasks(WASM);
  const make = (delegate: 'GPU' | 'CPU') => FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  try { return await make('GPU'); } catch { return make('CPU'); }
}
const load = () => { if (!model) model = create().catch(e => { model = null; throw e; }); return model; };

export function useVision() {
  const [snap, setSnap] = useState<MonitorSnapshot>(IDLE);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const r = useRef({ on: false, raf: 0, ms: null as MediaStream | null, blinks: [] as number[], closed: false, total: 0, pulse: 0, start: 0, lastFace: 0, lastTime: -1, lastEmit: 0, dist: 0 });

  const release = () => { const s = r.current; s.on = false; cancelAnimationFrame(s.raf); s.ms?.getTracks().forEach(t => t.stop()); s.ms = null; };
  const stop = useCallback((status: MonitorSnapshot['status'] = 'off', error = '') => { release(); setStream(null); setSnap({ ...IDLE, status, error }); }, []);
  useEffect(() => release, []);

  const enable = useCallback(async () => {
    const s = r.current; if (s.on) return;
    if (!navigator.mediaDevices?.getUserMedia) return stop('error', 'Camera access needs a modern browser on HTTPS.');
    s.on = true; setSnap({ ...IDLE, status: 'loading' });
    let ms: MediaStream;
    try { ms = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false }); }
    catch (e) { const n = (e as DOMException).name; return stop(n === 'NotAllowedError' || n === 'SecurityError' ? 'denied' : 'error', n === 'NotFoundError' ? 'No camera was found.' : 'The camera could not be opened.'); }
    let lm: FaceLandmarker;
    try { lm = await load(); } catch { ms.getTracks().forEach(t => t.stop()); return stop('error', 'Could not load the face model. Check your connection and try again.'); }
    if (!s.on) { ms.getTracks().forEach(t => t.stop()); return; }
    const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.srcObject = ms; await video.play();
    Object.assign(s, { ms, blinks: [], closed: false, total: 0, pulse: 0, start: performance.now(), lastFace: 0, lastTime: -1, lastEmit: 0 });
    setStream(ms); ms.getVideoTracks()[0].addEventListener('ended', () => stop('off'));
    const loop = () => {
      if (!s.on) return; s.raf = requestAnimationFrame(loop);
      if (video.readyState < 2 || video.currentTime === s.lastTime) return; s.lastTime = video.currentTime;
      const now = performance.now(), res = lm.detectForVideo(video, now), f = res.faceLandmarks[0];
      if (f) {
        s.lastFace = now;
        const cats = res.faceBlendshapes?.[0]?.categories ?? [], g = (n: string) => cats.find(c => c.categoryName === n)?.score ?? 0;
        const score = (g('eyeBlinkLeft') + g('eyeBlinkRight')) / 2;
        if (!s.closed && score > 0.5) { s.closed = true; s.blinks.push(now); s.total++; s.pulse++; } else if (s.closed && score < 0.3) s.closed = false;
        // Rough estimate: assumes ~60° camera FOV and ~9 cm between outer eye corners. Not calibrated.
        s.dist = 7.8 / Math.hypot(f[33].x - f[263].x, (f[33].y - f[263].y) * 0.75);
      }
      if (now - s.lastEmit < 250) return; s.lastEmit = now;
      const el = (now - s.start) / 1000, face = now - s.lastFace < 3000; s.blinks = s.blinks.filter(t => now - t < 60000);
      setSnap({ status: 'on', faceDetected: face, blinkRate: face && el >= 15 ? Math.round((s.blinks.length * 60) / Math.min(el, 60)) : null, sessionSeconds: Math.floor(el), faceDistanceCm: face && s.dist ? Math.round(s.dist) : null, totalBlinks: s.total, blinkPulse: s.pulse, error: '' });
    };
    s.raf = requestAnimationFrame(loop);
  }, [stop]);

  return { snap, stream, enable, disable: () => stop('off') };
}
export type Vision = ReturnType<typeof useVision>;
