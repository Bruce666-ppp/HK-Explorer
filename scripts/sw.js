// Only the static shell and the public dataset are eligible. No third-party tiles or user data.
const assets = __FILES__.map(
  (path) => new URL(path, self.registration.scope).href,
)
const cacheName = 'hk-explorer-shell-__BUILD__'
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.addAll(assets)
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith('hk-explorer-shell-') && k !== cacheName)
          await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !assets.includes(request.url)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      const saved = await cache.match(request, { ignoreVary: true })
      const dataset = request.url.endsWith('/data.json')
      if (!dataset && request.mode !== 'navigate' && saved) return saved
      try {
        const response = await fetch(request)
        if (!response.ok) throw Error('unavailable')
        if (dataset) {
          const obj = await response.clone().json()
          if (
            obj.version !== 1 ||
            !obj.events?.length ||
            !obj.sources?.length ||
            !obj.stations
          )
            throw Error('invalid')
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        if (saved && dataset)
          return new Response(await saved.blob(), {
            headers: {
              'Content-Type': 'application/json',
              'X-HK-Cache': 'fallback',
            },
          })
        return saved || Response.error()
      }
    })(),
  )
})
