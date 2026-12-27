// Réseau d'abord (toujours à jour), cache en secours (hors ligne).
const CACHE = 'fiches-dnd-v4';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/model.js',
  'js/store.js', 'js/pdf.js', 'js/pdfmap.js', 'js/pregens.js', 'vendor/pdf-lib.min.js', 'icons/icon.svg', 'icons/192.png', 'icons/512.png',
  'icons/frame.svg', 'icons/frame-dark.svg', 'fonts/alegreya-sans-latin-400-normal.woff2', 'fonts/alegreya-sans-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fiches-dnd-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      if (r.ok) await cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
