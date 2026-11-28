const CACHE_PREFIX = '2048cupcakes-static-';
const CACHE_NAME = `${CACHE_PREFIX}v13-stable-entry`;
const GAME_APP = '/assets/cupcakes-v13/app.66723807418a.js';
const GAME_STYLES = '/assets/cupcakes-v13/styles.46913ee75dcc.css';
// Keep the entry URLs usable with an older worker's cached assets. Once this
// worker controls the page, exact alias requests use these verified bodies.
const GAME_ASSET_ALIASES = new Map([
  ['/app.js', GAME_APP],
  ['/styles.css', GAME_STYLES],
  ['/assets/app.66723807418a.js', GAME_APP],
  ['/assets/styles.46913ee75dcc.css', GAME_STYLES]
]);
const APP_CHECK = {
  types: ['text/javascript', 'application/javascript'],
  sha256: [
    0x66, 0x72, 0x38, 0x07, 0x41, 0x8a, 0x6c, 0xcf, 0x7f, 0xe6, 0xac, 0x47, 0x22, 0x18, 0xc7, 0x12,
    0x57, 0x8c, 0x2b, 0x3b, 0x19, 0xf0, 0xca, 0x94, 0xbc, 0x0b, 0x10, 0xf4, 0x5c, 0x2a, 0xbc, 0xf0
  ]
};
const STYLES_CHECK = {
  types: ['text/css'],
  sha256: [
    0x46, 0x91, 0x3e, 0xe7, 0x5d, 0xcc, 0x79, 0x39, 0x9a, 0x06, 0x9f, 0x78, 0x0f, 0x45, 0xf3, 0x54,
    0x28, 0x4a, 0x9c, 0xd4, 0xb1, 0xb1, 0x08, 0xa9, 0x32, 0xd4, 0x17, 0x05, 0x75, 0x34, 0xef, 0x49
  ]
};
const GAME_ASSET_CHECKS = new Map([
  [GAME_APP, APP_CHECK],
  [GAME_STYLES, STYLES_CHECK]
]);
const STATIC_ASSETS = [
  '/',
  '/index.html',
  GAME_STYLES,
  GAME_APP,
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

async function matchesGameAsset(response, check) {
  if (response?.status !== 200) return false;
  const type = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (!check.types.includes(type)) return false;
  const body = await response.clone().arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
  return digest.every((byte, index) => byte === check.sha256[index]);
}

async function putInCache(request, response) {
  if (!response || !response.ok || !isSameOrigin(request)) return response;
  const { pathname } = new URL(request.url);
  const check = GAME_ASSET_CHECKS.get(GAME_ASSET_ALIASES.get(pathname) || pathname);
  if (check && !(await matchesGameAsset(response, check))) return Response.error();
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

async function serveGameAssetAlias(path) {
  const response = await cacheFirst(new Request(path));
  if (!response.ok) return Response.error();
  // Keep the old response URL so any relative references still resolve from the old path.
  return new Response(response.body, { headers: {
    'Content-Type': response.headers.get('content-type'),
    'X-Content-Type-Options': 'nosniff'
  } });
}

async function networkFirst(request) {
  try {
    return await putInCache(request, await fetch(request));
  } catch (_) {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(request) || cache.match('/');
  }
}

async function install() {
  const reload = (path) => new Request(path, { cache: 'reload' });
  try {
    // Earlier workers can search every named cache, so validate before writing any game assets.
    const verified = await Promise.all([...GAME_ASSET_CHECKS].map(async ([path, check]) => {
      const request = reload(path);
      const response = await fetch(request);
      if (!(await matchesGameAsset(response, check))) {
        throw new Error(`Invalid precache asset: ${path}`);
      }
      return [request, response];
    }));
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS.filter((path) => !GAME_ASSET_CHECKS.has(path)).map(reload));
    await Promise.all(verified.map(([request, response]) => cache.put(request, response)));
  } catch (error) {
    // Only discard the failed new cache. The active worker retains its offline shell.
    await caches.delete(CACHE_NAME);
    throw error;
  }
  await self.skipWaiting();
}

self.addEventListener('install', (event) => {
  event.waitUntil(install());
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

  const url = new URL(event.request.url);
  const aliasSource = url.href === url.origin + url.pathname && GAME_ASSET_ALIASES.get(url.pathname);
  if (aliasSource) {
    event.respondWith(serveGameAssetAlias(aliasSource));
    return;
  }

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
