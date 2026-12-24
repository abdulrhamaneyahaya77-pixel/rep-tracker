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
  // Les premières images servent de préchauffage, seule la dernière est chronométrée.
  const blank = new OffscreenCanvas(256, 256);
  blank.getContext('2d').fillRect(0, 0, 256, 256);
  let start = 0;
  for (let time = 1; time <= 3; time++) {
    start = performance.now();
    landmarker.detectForVideo(blank, time);
  }
  return performance.now() - start;
}

self.onmessage = async ({ data }) => {
  if (data.type === 'load') {
    try {
      self.postMessage({ type: 'ready', ms: await load(data.delegate) });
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
