// Envoie les images de la vidéo au worker et mesure les performances.
//
// Contre-pression : la caméra donne ~30 images/s, l'analyse peut être plus lente.
// On n'envoie une image que si le worker a fini la précédente ; sinon on la SAUTE.
// Il n'y a jamais de file d'attente, donc jamais de retard qui s'accumule.

let worker = null;
let loading = null;

// Le modèle n'est chargé qu'une fois, puis réutilisé par tous les écrans.
function loadWorker() {
  loading ??= new Promise((resolve, reject) => {
    worker = new Worker(new URL('./poseWorker.js', import.meta.url), { type: 'module' });
    worker.onerror = () => reject(new Error('Le module d\'analyse ne se charge pas.'));
    worker.onmessage = ({ data }) => {
      if (data.type === 'ready') resolve(data.delegate);
      else reject(new Error(data.message));
    };
    // ?delegate=CPU dans l'adresse force le processeur (utile pour comparer).
    worker.postMessage({ type: 'load', delegate: new URLSearchParams(location.search).get('delegate') });
  }).catch((error) => {
    worker?.terminate();
    loading = null; // permet le bouton « Réessayer »
    throw error;
  });
  return loading;
}

export class PoseAnalyzer {
  constructor(onResult) {
    this.onResult = onResult;
    this.stats = { cameraFps: 0, analysisFps: 0, skipped: 0, inferenceMs: 0, delegate: '' };
  }

  async load() {
    this.stats.delegate = await loadWorker();
  }

  start(video) {
    this.stop();
    this.video = video;
    this.running = true;
    this.busy = false;
    this.counts = { camera: 0, analysis: 0, since: performance.now() };
    this.handler = ({ data }) => {
      this.busy = false;
      if (!this.running || data.time < this.startTime) return; // résultat d'une session arrêtée
      this.counts.analysis++;
      this.stats.inferenceMs = data.inferenceMs;
      if (data.error) console.error(data.error);
      else this.onResult(data);
    };
    this.startTime = performance.now();
    worker.addEventListener('message', this.handler);
    this.#nextFrame();
  }

  stop() {
    this.running = false;
    if (this.handler) worker.removeEventListener('message', this.handler);
    this.handler = null;
  }

  // requestVideoFrameCallback se déclenche une fois par image réelle de la vidéo.
  #nextFrame() {
    const next = () => this.running && this.#onFrame();
    if (this.video.requestVideoFrameCallback) this.video.requestVideoFrameCallback(next);
    else requestAnimationFrame(next);
  }

  async #onFrame() {
    this.#nextFrame();
    this.counts.camera++;
    this.#measure();
    if (this.busy) {
      this.stats.skipped++;
      return;
    }
    if (!this.video.videoWidth) return;
    this.busy = true;
    try {
      const time = performance.now();
      const resizeWidth = Math.min(640, this.video.videoWidth); // inutile d'envoyer plus grand au modèle
      const resizeHeight = Math.round((this.video.videoHeight * resizeWidth) / this.video.videoWidth);
      const bitmap = await createImageBitmap(this.video, { resizeWidth, resizeHeight });
      worker.postMessage({ type: 'frame', bitmap, time }, [bitmap]); // transférée, pas copiée
    } catch {
      this.busy = false; // image pas encore prête : on essaie avec la suivante
    }
  }

  #measure() {
    const elapsed = performance.now() - this.counts.since;
    if (elapsed < 1000) return;
    this.stats.cameraFps = (this.counts.camera * 1000) / elapsed;
    this.stats.analysisFps = (this.counts.analysis * 1000) / elapsed;
    this.counts = { camera: 0, analysis: 0, since: performance.now() };
  }
}
