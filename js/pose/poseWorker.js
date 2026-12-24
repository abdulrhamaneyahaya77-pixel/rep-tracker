// Ce fichier tourne dans un Web Worker, donc hors du thread principal :
// l'interface reste fluide pendant que MediaPipe analyse l'image.
import { FilesetResolver, PoseLandmarker } from '../../vendor/vision_bundle.mjs';

let landmarker = null;

async function load(delegate) {
  const url = (path) => new URL(`../../vendor/${path}`, import.meta.url).href;
  const fileset = await FilesetResolver.forVisionTasks(url('wasm'), true);
  landmarker = await PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: url('models/pose_landmarker_lite.task'), delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
  return delegate;
}

self.onmessage = async ({ data }) => {
  if (data.type === 'load') {
    try {
      // Le GPU est plus rapide, mais certains téléphones ne le permettent pas dans un worker.
      const delegate = data.delegate ? await load(data.delegate) : await load('GPU').catch(() => load('CPU'));
      self.postMessage({ type: 'ready', delegate });
    } catch (error) {
      self.postMessage({ type: 'load-error', message: String(error?.message ?? error) });
    }
    return;
  }

  const { bitmap, time } = data;
  const start = performance.now();
  let landmarks = null;
  let world = null;
  let error = null;
  try {
    const result = landmarker.detectForVideo(bitmap, time);
    landmarks = result.landmarks[0] ?? null;
    world = result.worldLandmarks[0] ?? null;
  } catch (e) {
    error = String(e?.message ?? e);
  }
  bitmap.close(); // libère la mémoire de l'image tout de suite
  self.postMessage({ type: 'result', landmarks, world, time, error, inferenceMs: performance.now() - start });
};
