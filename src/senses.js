// Sight: the visitor's own camera, read by a small model that runs in their browser. Frames are never stored or sent.
const MODEL = { hand: '/models/hand_landmarker.task', face: '/models/face_landmarker.task' };
let kit, made = {};
async function reader(kind) {
  kit ||= import('@mediapipe/tasks-vision').then(async v => ({ v, files: await v.FilesetResolver.forVisionTasks('/vision') }));
  let k; try { k = await kit; } catch (e) { kit = null; throw e; }
  const make = delegate => kind === 'hand' ? k.v.HandLandmarker.createFromOptions(k.files, { baseOptions: { modelAssetPath: MODEL.hand, delegate }, runningMode: 'VIDEO', numHands: 2 }) : k.v.FaceLandmarker.createFromOptions(k.files, { baseOptions: { modelAssetPath: MODEL.face, delegate }, runningMode: 'VIDEO', numFaces: 2 });
  return made[kind] ||= make('GPU').catch(() => make('CPU')).catch(e => { delete made[kind]; throw e; });
}
export function createSight() {
  const video = document.createElement('video'); video.muted = true; video.playsInline = true; let stream = null, model = null, seen = -1, last = 0, turn = 0;
  const me = {
    kind: '', busy: false,
    async start(kind) {
      me.stop(); const mine = ++turn; me.busy = true;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
        const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
        if (mine !== turn) { s.getTracks().forEach(t => t.stop()); return false; } stream = s; video.srcObject = s; await video.play(); s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s) me.stop(); });
        const m = await reader(kind); if (mine !== turn) return false; model = m; seen = -1; me.kind = kind; return true;
      } catch (e) { if (mine === turn) me.stop(); throw e; } finally { if (mine === turn) me.busy = false; }
    },
    stop() { turn++; stream?.getTracks().forEach(t => t.stop()); stream = model = null; video.srcObject = null; me.kind = ''; me.busy = false; },
    // Returns a new reading when the camera has a new frame, otherwise null.
    read(now) { if (!model || video.readyState < 2 || video.currentTime === seen || now - last < 30) return null; seen = video.currentTime; last = now; const r = model.detectForVideo(video, now); return { list: r.landmarks || r.faceLandmarks || [], aspect: video.videoWidth / video.videoHeight }; },
  };
  return me;
}
export const why = e => ({ NotAllowedError: 'The browser is blocking it. Allow access in the address bar, then try again.', NotFoundError: 'No device was found to use.', NotReadableError: 'Another app is using it. Close that app and try again.' })[e?.name] || 'It could not start here. Check your connection and try again.';

// Which fingers are up, from the distances of each fingertip and middle joint to the wrist.
export function fingers(h) { const d = (a, b) => Math.hypot(h[a].x - h[b].x, h[a].y - h[b].y, h[a].z - h[b].z); let n = 0; for (const [tip, mid] of [[8, 6], [12, 10], [16, 14], [20, 18]]) if (d(tip, 0) > d(mid, 0) * 1.12) n++; if (d(4, 17) > d(3, 17) * 1.12 && d(4, 5) > d(0, 5) * .42) n++; return n; }

// Hearing: the microphone as a live wave. Nothing is recorded.
export function createEar() {
  let ctx, stream, an, buf, turn = 0;
  const me = { on: false, async start() { me.stop(); const mine = ++turn; if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError'); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } }); if (mine !== turn) { s.getTracks().forEach(t => t.stop()); return false; } stream = s; ctx = new AudioContext(); an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .2; ctx.createMediaStreamSource(s).connect(an); buf = new Float32Array(an.fftSize); me.on = true; return true; },
    stop() { turn++; stream?.getTracks().forEach(t => t.stop()); ctx?.close(); stream = ctx = an = null; me.on = false; },
    read() { if (!an) return null; an.getFloatTimeDomainData(buf); return buf; } };
  return me;
}
