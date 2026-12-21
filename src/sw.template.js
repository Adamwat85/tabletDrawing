const CACHE = 'drawing-book-__VERSION__';
const FILES = '__FILES__';

// Servers may send a Vary header, which would otherwise make stored files look like a mismatch.
const stored = (request) => caches.open(CACHE).then((c) => c.match(request, { ignoreVary: true }));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', ...FILES].map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('drawing-book-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    // A newer version when there is internet, the stored one when there is not.
    e.respondWith(fetch(e.request).then((r) => (r.ok ? r : Promise.reject(new Error(String(r.status))))).catch(() => stored('./').then((r) => r || Response.error())));
    return;
  }
  e.respondWith(stored(e.request).then((r) => r || fetch(e.request)));
});
