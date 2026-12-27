// Keeps the app usable where there is no signal. Pages come from the network first, so a new
// release shows up at once; hashed assets never change, so the cached copy is always right.
const CACHE = 'blade-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('./', { cache: 'no-cache' })
      const html = await page.clone().text()
      await cache.put('./', page)
      const assets = [...html.matchAll(/(?:src|href)="([^"]+\/assets\/[^"]+)"/g)].map((m) => m[1])
      await cache.addAll([...assets, 'icon.svg', 'icon-192.png', 'manifest.webmanifest'])
      // Only the two alphabets the interface uses; the rest load on demand.
      for (const css of assets.filter((url) => url.endsWith('.css'))) {
        const text = await (await cache.match(css)).text()
        const fonts = [...text.matchAll(/url\(([^)]+-(?:cyrillic|latin)-wght-[^)]+)\)/g)].map((m) => m[1].replace(/["']/g, ''))
        await cache.addAll(fonts.map((font) => new URL(font, new URL(css, self.location.href)).href))
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(request.mode === 'navigate' ? networkFirst(request) : cacheFirst(request))
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    // GitHub Pages lets the browser reuse a page for ten minutes; ask the server every time instead.
    const response = await fetch(request, { cache: 'no-cache' })
    if (response.ok) await cache.put('./', response.clone())
    return response
  } catch {
    return (await cache.match('./', { ignoreVary: true })) ?? Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  // Hashed names already identify the content; a Vary header must not hide the cached copy.
  const cached = await cache.match(request, { ignoreVary: true })
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok && request.url.includes('/assets/')) await cache.put(request, response.clone())
  return response
}
