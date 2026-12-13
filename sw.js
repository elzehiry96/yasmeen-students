const CACHE = 'yasmeen-students-v1';
const ASSETS = [
  './',
  './index.html',
  './2-style.css',
  './1-ys-app-v1.js',
  './manifest.webmanifest',
  './7-cairo-arabic.woff2',
  './8-cairo-latin.woff2',
  './3-icon-192.png',
  './4-icon-512.png',
  './5-apple-touch-icon.png',
  './6-favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
