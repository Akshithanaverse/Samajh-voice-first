const SHELL_CACHE = 'samajh-shell-v2'
const SHELL_URL = '/'

async function cacheShell() {
  const cache = await caches.open(SHELL_CACHE)
  const page = await fetch(SHELL_URL, { cache: 'reload' })
  if (!page.ok) throw new Error('Samajh shell could not be cached')
  const html = await page.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/gu)].map((match) => match[1])
  await cache.addAll([...new Set(assets)])
  await cache.put(SHELL_URL, page)
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheShell().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('samajh-shell-') && key !== SHELL_CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate' && url.pathname === SHELL_URL) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(SHELL_URL)) ?? Response.error()))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE)
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok) await cache.put(request, response.clone())
      return response
    })())
  }
})
