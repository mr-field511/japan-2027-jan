const CACHE_NAME = 'ten-days-japan-2027-v22';
const PHOTO_ASSETS = [
  './photos/sapporo-clock.jpg',
  './photos/sapporo-redbrick.jpg',
  './photos/asahikawa-ramen.jpg',
  './photos/jr-kamui.jpg',
  './photos/polar-bear.jpg',
  './photos/mitsui-outlet.jpg',
  './photos/sensoji.jpg',
  './photos/ginza-dusk.jpg',
  './photos/skyliner.jpg',
  './photos/sukiyaki.jpg',
  './photos/miyashita-park.jpg',
  './photos/shiroi-koibito.jpg',
  './photos/tanukikoji.jpg',
  './photos/oysters.jpg',
  './photos/parfait.jpg',
  './photos/new-chitose.jpg',
  './photos/hakodate-botanical.jpg'
];
for (let d = 1; d <= 10; d++) {
  for (let p = 1; p <= 4; p++) {
    PHOTO_ASSETS.push(`./photos/d${d}-${p}.jpg`);
  }
}
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './data.js',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  ...PHOTO_ASSETS
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // Never intercept cross-origin requests (e.g. Google Apps Script cloud sync API)
  if (url.origin !== self.location.origin) return;
  const isPhotoOrIcon = url.pathname.includes('/photos/') || url.pathname.endsWith('.svg');

  if (isPhotoOrIcon) {
    // Cache-first for photos & icons (saves mobile roaming data in Japan)
    event.respondWith(
      caches.match(event.request).then((cached) => {
        return cached || fetch(event.request).then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return res;
        });
      })
    );
  } else {
    // Network-first for HTML/JS/CSS so re-uploading to Netlify updates immediately when online,
    // while still working 100% offline from cache when on airplane / ski mountain!
    event.respondWith(
      fetch(event.request)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return networkRes;
        })
        .catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
  }
});
