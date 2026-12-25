// Offline-Cache. Große Dateien (Modelle, wasm) einmal laden und behalten; App-Code immer frisch versuchen.
const V = 'rahmen-v5';
const BIG = /\/(models|vendor|posen)\//;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    if (BIG.test(req.url)) {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }
    try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
    catch { return (await c.match(req)) || Response.error(); }
  })());
});
