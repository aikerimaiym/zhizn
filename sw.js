// Работа без интернета: приложение берётся из кэша, данные — из памяти устройства (IndexedDB).
const CACHE = 'zhizn-v56';
const FILES = ['./', './index.html', './style.css', './app.js', './input.js', './safety.js', './insights.js', './tools.js', './simple.js', './theme.js', './design.js', './screens.js', './analytics.js', './report.js', './life.js', './character.js', './game2.js', './ui.js', './import.js', './back.js', './address.js', './welcome.js', './privacy.html', './defaults.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Сначала сеть без кэша браузера (чтобы обновления приходили сразу), без сети — кэш.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
