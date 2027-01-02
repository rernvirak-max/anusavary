/* Anusavary app-shell service worker (SPA mode, no Quasar PWA build). */
const CACHE = 'anusavary-shell-v1'

const PRECACHE = ['/', '/index.html', '/manifest.json', '/favicon.ico']

self.addEventListener('install', event => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key !== CACHE).map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

function isSameOrigin(url) {
  return url.origin === self.location.origin
}

function isShellAsset(url) {
  if (!isSameOrigin(url)) return false
  if (url.pathname === '/' || url.pathname === '/index.html') return true
  if (url.pathname === '/manifest.json' || url.pathname === '/favicon.ico')
    return true
  if (url.pathname.startsWith('/icons/')) return true
  if (url.pathname.startsWith('/assets/')) return true
  return false
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Never cache authenticated photo/API traffic.
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/sanctum/')
  ) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put('/index.html', copy))
          return response
        })
        .catch(() => caches.match('/index.html'))
    )
    return
  }

  if (!isShellAsset(url)) return

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then(cache => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)
      return cached || network
    })
  )
})
