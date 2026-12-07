// Sube la versión de CACHE_NAME cada vez que cambie un archivo.
const CACHE_NAME = 'piano-fase2-v5';

const APP_FILES = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'src/main.js',
  'src/piano-view.js',
  'src/midi-input.js',
  'src/midi-message.js',
  'src/keyboard-model.js',
  'src/latency.js',
  'src/status-text.js',
  'src/input.js',
  'src/playback.js',
  'src/router.js',
  'src/theme.js',
  'src/store.js',
  'src/hold.js',
  'src/math.js',
  'src/round.js',
  'src/songs.js',
  'src/streak.js',
  'src/usersongs.js',
  'src/songparts.js',
  'src/falling.js',
  'src/fingering.js',
  'src/progress.js',
  'src/screens/index.js',
  'src/screens/dom.js',
  'src/screens/conectar.js',
  'src/screens/inicio.js',
  'src/screens/busca.js',
  'src/screens/canciones.js',
  'src/screens/caen.js',
  'src/keylight/adapt.js',
  'src/keylight/fingering.js',
  'src/keylight/output.js',
  'src/keylight/player.js',
  'src/keylight/scheduler.js',
  'src/keylight/scoring.js',
  'src/keylight/smf.js',
  'src/keylight/songloader.js',
  'src/keylight/theme.js',
  'src/keylight/views.js',
  'src/keylight/musicxml.js',
  'src/screens/tocar.js',
  'src/screens/suma.js',
  'src/screens/premio.js',
  'src/screens/descanso.js',
  'src/screens/mapa.js',
  'src/screens/padres.js',
  'src/screens/dedos.js',
  'src/screens/desconectado.js',
  'src/screens/prueba.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith('piano-fase') && n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Red primero (para que una versión nueva llegue); caché si no hay conexión.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true })),
  );
});
