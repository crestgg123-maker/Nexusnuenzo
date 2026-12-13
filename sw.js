const CACHE_NAME = 'nexus-shell-v1';
const SHELL_URL = new URL('./NEXUS.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.add(new Request(SHELL_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('nexus-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;

  const url = new URL(request.url);
  const shell = new URL(SHELL_URL);
  if (url.origin !== shell.origin || url.pathname !== shell.pathname) return;

  event.respondWith(
    fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(SHELL_URL, copy)).catch(error => console.warn('[offline] shell cache update failed', error));
      }
      return response;
    }).catch(async error => {
      const cached = await caches.match(SHELL_URL);
      if (cached) return cached;
      throw error;
    })
  );
});
