/* Lernwerk: öffnet sofort aus dem Zwischenspeicher und erneuert im Hintergrund. Diese Datei bleibt bei neuen Fassungen gleich;
   ausgetauscht wird nur index.html. Anmeldung und Abgleich laufen nie über den Zwischenspeicher. */
const CACHE = "lernwerk-fest-1";
const SEITE = "./";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll([SEITE, "./manifest.json", "./icon-192.png"]))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
const marke = r => r.headers.get("etag") || r.headers.get("last-modified") || r.headers.get("content-length") || "";
async function erneuern(schluessel, alt) {
  const r = await fetch(schluessel, { cache: "no-cache" });
  if (!r.ok) return r;
  const c = await caches.open(CACHE);
  await c.put(schluessel, r.clone());
  if (alt && schluessel === SEITE && marke(alt) !== marke(r)) (await self.clients.matchAll({ type: "window" })).forEach(x => x.postMessage({ lernwerk: "neu" }));
  return r;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;
  const schluessel = e.request.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname) ? SEITE : e.request.url;
  e.respondWith((async () => {
    const alt = await (await caches.open(CACHE)).match(schluessel, { ignoreSearch: schluessel === SEITE });
    const netz = erneuern(schluessel, alt);
    if (alt) { e.waitUntil(netz.catch(() => {})); return alt; }
    return netz;
  })());
});
