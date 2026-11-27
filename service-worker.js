const CACHE_PREFIX = '2048cupcakes-static-';
const CACHE_NAME = `${CACHE_PREFIX}v12`;
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/assets/styles.46913ee75dcc.css',
  '/assets/app.66723807418a.js',
  // Keep these early URLs available to pages already open when this worker takes control.
  '/styles.css',
  '/app.js',
  '/manifest.webmanifest',
  '/assets/favicon.svg',
  '/assets/apple-touch-icon.png',
  '/assets/share-card.svg',
  '/assets/share-card.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/tiles/cupcakes/2-vanilla-pop.png',
  '/assets/tiles/cupcakes/4-berry-swirl.png',
  '/assets/tiles/cupcakes/8-mocha-cloud.png',
  '/assets/tiles/cupcakes/16-lemon-spark.png',
  '/assets/tiles/cupcakes/32-blueberry-bloom.png',
  '/assets/tiles/cupcakes/64-matcha-dream.png',
  '/assets/tiles/cupcakes/128-caramel-crown.png',
  '/assets/tiles/cupcakes/256-cherry-velvet.png',
  '/assets/tiles/cupcakes/512-coconut-snow.png',
  '/assets/tiles/cupcakes/1024-rainbow-frost.png',
  '/assets/tiles/cupcakes/2048-ultimate-cupcake.png',
  '/robots.txt',
  '/sitemap.xml',
  '/how-to-play/',
  '/strategy/',
  '/cupcake-tiles/',
  '/unblocked/',
  '/privacy/',
  '/terms/'
];

const ASSET_DESTINATIONS = new Set(['style', 'script', 'image', 'font', 'worker', 'manifest']);

function isSameOrigin(request) {
  return new URL(request.url).origin === self.location.origin;
}

async function putInCache(request, response) {
  if (!response || !response.ok || !isSameOrigin(request)) return response;
  const cache = await caches.open(CACHE_NAME);
  cache.put(request, response.clone());
  return response;
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  return putInCache(request, await fetch(request));
}

async function networkFirst(request) {
  try {
    return await putInCache(request, await fetch(request));
  } catch (_) {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(request) || cache.match('/');
  }
}

self.addEventListener('install', (event) => {
  const requests = STATIC_ASSETS.map((path) => new Request(path, { cache: 'reload' }));
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(requests)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!isSameOrigin(event.request)) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirst(event.request));
    return;
  }

  if (ASSET_DESTINATIONS.has(event.request.destination)) {
    event.respondWith(cacheFirst(event.request));
    return;
  }

  event.respondWith(cacheFirst(event.request));
});
