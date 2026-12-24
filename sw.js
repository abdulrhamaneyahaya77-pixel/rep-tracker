// Mode hors ligne. À chaque nouvelle version, changer VERSION.
const VERSION = 'v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/data/storage.js',
  'js/logic/angle.js', 'js/logic/exercises.js', 'js/logic/repCounter.js', 'js/logic/repTracker.js',
  'js/logic/smoothing.js', 'js/logic/stats.js', 'js/logic/viewport.js', 'js/logic/workout.js',
  'js/pose/camera.js', 'js/pose/poseAnalyzer.js', 'js/pose/poseWorker.js',
  'js/ui/dom.js', 'js/ui/historyScreen.js', 'js/ui/homeScreen.js', 'js/ui/poseDrawing.js',
  'js/ui/precisionScreen.js', 'js/ui/sound.js', 'js/ui/workoutScreen.js',
  'vendor/vision_bundle.mjs', 'vendor/barlow-condensed-latin-700-normal.woff2',
  'vendor/wasm/vision_wasm_module_internal.js', 'vendor/wasm/vision_wasm_module_internal.wasm',
  'vendor/models/pose_landmarker_lite.task',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
});

// Le code vient du réseau si possible (toujours à jour), sinon du cache.
// Les gros fichiers de vendor/ ne changent pas : cache d'abord.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const cached = () => caches.match(request, { ignoreSearch: true });
  event.respondWith(request.url.includes('/vendor/')
    ? cached().then((hit) => hit ?? fetch(request))
    : fetch(request).catch(async () => (await cached()) ?? Response.error()));
});
