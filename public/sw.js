// Keeps the app usable where there is no signal. Hashed assets never change, so the cached copy is always right. Everything
// else comes from the network first, so a new release shows up at once, with its name, colours and icons.
const CACHE = 'blade-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const assets = await keep(await fetch('./', { cache: 'no-cache' }))
      // Asked from the server, as the browser may still have those of the release before.
      await cache.addAll(['icon.svg', 'icon-192.png', 'manifest.webmanifest'].map((url) => new Request(url, { cache: 'no-cache' })))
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
  if (request.mode === 'navigate') event.respondWith(page(request))
  else event.respondWith(request.url.includes('/assets/') ? cacheFirst(request) : networkFirst(request))
})

async function page(request) {
  try {
    // GitHub Pages lets the browser reuse a page for ten minutes; ask the server every time instead.
    const fresh = await fetch(request, { cache: 'no-cache' })
    await keep(fresh.clone())
    return fresh
  } catch {
    const cache = await caches.open(CACHE)
    return (await cache.match('./', { ignoreVary: true })) ?? Response.error()
  }
}

/**
 * Makes a page the offline copy once its scripts and styles are here too. When the signal is lost halfway through a new
 * release, this throws and the previous release stays whole.
 */
async function keep(page) {
  if (!page.ok) throw new Error(`The site answered ${page.status}`)
  const cache = await caches.open(CACHE)
  const html = await page.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\/assets\/[^"]+)"/g)].map((m) => m[1])
  for (const url of assets) if (!(await cache.match(url, { ignoreVary: true }))) await cache.add(url)
  // An icon opened in the browser comes this way too, but it is not the app.
  if (assets.length > 0) await cache.put('./', page)
  return assets
}

/** The manifest and the icons keep their names from release to release. */
async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const fresh = await fetch(request, { cache: 'no-cache' })
    // Only what the offline copy has already, so that it does not collect whatever is asked for.
    if (fresh.ok && (await cache.match(request, { ignoreVary: true }))) await cache.put(request, fresh.clone())
    return fresh
  } catch {
    return (await cache.match(request, { ignoreVary: true })) ?? Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  // Hashed names already identify the content; a Vary header must not hide the cached copy.
  const cached = await cache.match(request, { ignoreVary: true })
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}
