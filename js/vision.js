// Erkennung auf dem Gerät (MediaPipe): Objekte + Körperhaltung. Nichts verlässt das Handy.
const ROOT = new URL('../', import.meta.url).href;
let det = null, pose = null, loading = null, mode = 'VIDEO';

export const ready = () => !!det;

export function loadVision() {
  if (det) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    const mp = await import(ROOT + 'vendor/mediapipe/vision_bundle.mjs');
    const fs = await mp.FilesetResolver.forVisionTasks(ROOT + 'vendor/mediapipe/wasm');
    const make = async (Cls, file, extra) => {
      for (const delegate of ['GPU', 'CPU']) {
        try {
          return await Cls.createFromOptions(fs, { baseOptions: { modelAssetPath: ROOT + 'models/' + file, delegate }, runningMode: 'VIDEO', ...extra });
        } catch (e) { if (delegate === 'CPU') throw e; }
      }
    };
    det = await make(mp.ObjectDetector, 'efficientdet_lite0.tflite', { scoreThreshold: 0.32, maxResults: 8 });
    pose = await make(mp.PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 2, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

async function setMode(m) {
  if (mode === m) return;
  await det.setOptions({ runningMode: m });
  await pose.setOptions({ runningMode: m });
  mode = m;
}

let lastTs = 0;
const ts = () => { const t = Math.max(performance.now(), lastTs + 1); lastTs = t; return t; };

// Ergebnis in Pixeln der Quelle
export async function detectVideo(video, withPose) {
  await setMode('VIDEO');
  const t = ts();
  const objs = det.detectForVideo(video, t).detections.map(normDet);
  const poses = withPose ? normPoses(pose.detectForVideo(video, t + 0.5), video.videoWidth, video.videoHeight) : [];
  return { objs, poses };
}

export async function detectImage(img, W, H) {
  await setMode('IMAGE');
  const objs = det.detect(img).detections.map(normDet);
  const poses = normPoses(pose.detect(img), W, H);
  await setMode('VIDEO');
  return { objs, poses };
}

function normDet(d) {
  const b = d.boundingBox, c = d.categories[0];
  return { label: c.categoryName, score: c.score, x: b.originX, y: b.originY, w: b.width, h: b.height };
}

// MediaPipe-Landmarken -> unser 14-Punkte-Skelett (Bildseiten: li = Bild links).
// MediaPipe "rechts" = rechte Körperseite = Bild links (Person schaut zur Kamera).
const MAP = [null, null, 12, 11, 14, 13, 16, 15, 24, 23, 26, 25, 28, 27];
function normPoses(res, W, H) {
  return (res.landmarks || []).map(lm => {
    const P = i => (lm[i] && (lm[i].visibility ?? 1) > 0.5) ? [lm[i].x * W, lm[i].y * H] : null;
    const pts = MAP.map(i => i == null ? null : P(i));
    const ls = P(11), rs = P(12);
    pts[1] = ls && rs ? [(ls[0] + rs[0]) / 2, (ls[1] + rs[1]) / 2] : null;
    const e1 = P(7), e2 = P(8), nose = P(0);
    pts[0] = e1 && e2 ? [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2] : nose;
    return { pts, nose, eyes: P(2) && P(5) ? [(P(2)[0] + P(5)[0]) / 2, (P(2)[1] + P(5)[1]) / 2] : nose };
  });
}
