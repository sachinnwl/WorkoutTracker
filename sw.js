const CACHE_NAME = 'wt-v8.1.20261228.2344-4b0e071';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './plan-data.js',
  './storage.js',
  './sunday.js',
  './app.js',
  './fuel-tracker.js',
  './rpg-engine.js',
  './readiness-engine.js',
  './ui-fx.js',
  './styles-overhaul.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
const NET_TIMEOUT_MS = 6000;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        ASSETS.map(function (url) {
          return cache.add(url).catch(function () {});
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  var reqUrl;
  try {
    reqUrl = new URL(event.request.url);
  } catch (e) {
    return;
  }

  // Only handle same-origin HTTP(S) GET requests without cache-busting query params
  if (reqUrl.origin !== self.location.origin) return;
  if (reqUrl.searchParams && reqUrl.searchParams.has('t')) return;

  // Always prefer network for HTML/JS/JSON (with timeout fallback for offline)
  var isAppShell =
    event.request.mode === 'navigate' ||
    reqUrl.pathname.endsWith('.html') ||
    reqUrl.pathname.endsWith('.js') ||
    reqUrl.pathname.endsWith('.json');

  var timerId;
  var networkFetch = fetch(event.request, isAppShell ? { cache: 'no-store' } : undefined).then(function (resp) {
    if (timerId) clearTimeout(timerId);
    if (resp && resp.ok && resp.type === 'basic') {
      var copy = resp.clone();
      caches.open(CACHE_NAME).then(function (cache) {
        cache.put(event.request, copy).catch(function () {});
      });
    }
    return resp;
  });

  event.waitUntil(networkFetch.catch(function () { if (timerId) clearTimeout(timerId); }));

  var timeoutFallback = new Promise(function (resolve) {
    timerId = setTimeout(function () {
      caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
        resolve(cached || null);
      });
    }, NET_TIMEOUT_MS);
  });

  event.respondWith(
    Promise.race([networkFetch.catch(function () { return null; }), timeoutFallback]).then(function (resp) {
      if (resp) return resp;
      return caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html', { ignoreSearch: true }).then(function (shell) {
            return shell || networkFetch;
          });
        }
        return networkFetch;
      });
    })
  );
});
