// Работа без интернета. При каждом обновлении приложения увеличивай VERSION.
const PREFIX = 'sila-', VERSION = 'v6', CACHE = PREFIX + VERSION; // чужие кэши на том же адресе не трогаем
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'js/app.js', 'js/data.js', 'js/logic.js', 'js/store.js', 'js/ui.js', 'js/views.js', 'js/train.js', ...['front', 'back'].flatMap((s) => [`body/${s}-real.webp`, `body/${s}-clay.webp`, `body/map-${s}.png`]),
  ...['chest', 'front', 'side', 'bi', 'lat', 'abs', 'quad', 'ham'].map((z) => `body/m-front-${z}.webp`), ...['side', 'rear', 'tri', 'lat', 'upper', 'abs', 'quad', 'ham'].map((z) => `body/m-back-${z}.webp`), 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(PREFIX) && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
