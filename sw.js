const CACHE = 'game-city-v2';

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './neon-game-city.png',
  './5.05-14.02/index.html',
  './5.05-14.02/cache505.html',
  './5.05-14.02/cache700.html',
  './5.05-14.02/cache900.html',
  './5.05-14.02/cachecss.html',
  './5.05-14.02/cacheslopkit.html',
  './5.05-14.02/includes/style.css',
  './5.05-14.02/Neon Game City Gaming Wallpaper.png',
  './5.05-14.02/505/exploit.js',
  './5.05-14.02/672/672entrypoint.js',
  './5.05-14.02/672/main.js',
  './5.05-14.02/700/alert.js',
  './5.05-14.02/900/alert.js',
  './5.05-14.02/css/main.js',
  './5.05-14.02/slopkit/chain_lapse.js',
  './5.05-14.02/slopkit/jb.js',
  './6.00-11.02/ntfonto-p30day/index.html',
  './6.00-11.02/ntfonto-p30day/includes/script.js',
  './6.00-11.02/ntfonto-p30day/includes/style.css',
  './6.00-11.02/ntfonto-p30day/src/main.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const total = PRECACHE.length;
    let done = 0, failed = 0;

    const BATCH = 6;
    for (let i = 0; i < total; i += BATCH) {
      await Promise.all(PRECACHE.slice(i, i + BATCH).map(async url => {
        try {
          const resp = await fetch(url, { cache: 'reload' });
          if (resp && resp.ok) await cache.put(url, resp);
          else failed++;
        } catch (_) { failed++; }
        done++;
      }));
      const cs = await self.clients.matchAll();
      cs.forEach(c => c.postMessage({ type: 'CACHE_PROGRESS', done, total }));
    }

    self.skipWaiting();
    const csF = await self.clients.matchAll();
    csF.forEach(c => c.postMessage(
      failed ? { type: 'CACHE_ERROR', failed, total }
             : { type: 'CACHE_READY', total }
    ));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', async (e) => {
  if (e.data && e.data.type === 'QUERY_STATUS') {
    const cache = await caches.open(CACHE);
    const done = (await cache.keys()).length;
    const total = PRECACHE.length;
    e.source && e.source.postMessage(
      done >= total ? { type: 'CACHE_READY', total }
                    : { type: 'CACHE_PROGRESS', done, total }
    );
  }
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => {
        if (e.request.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
