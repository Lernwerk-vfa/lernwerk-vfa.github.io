/* Lernwerk 202612091200: erst Netz, sonst Zwischenspeicher. Anmeldung und Abgleich laufen nie über den Zwischenspeicher.
   Antwortet das Netz beim Öffnen nicht binnen WARTEN ms, kommt die gespeicherte Fassung; die neue wird im Hintergrund nachgeladen. */
const CACHE = "lernwerk-202612091200";
const VORAB = ["./", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
const WARTEN = 4000;
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(VORAB))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== self.location.origin) return;
  const seite = req.mode === "navigate";
  const ausSpeicher = () => caches.match(req, { ignoreSearch: true }).then(r => r || (seite ? caches.match("./") : undefined));
  const netz = fetch(req).then(r => {
    if (r.ok && r.type === "basic") { const c = r.clone(); e.waitUntil(caches.open(CACHE).then(x => x.put(seite ? "./" : req, c))); }
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  e.respondWith(new Promise(fertig => {
    let erledigt = false;
    const gib = r => { if (!erledigt && r) { erledigt = true; fertig(r); } };
    const t = setTimeout(() => ausSpeicher().then(gib), WARTEN);
    netz.then(r => { clearTimeout(t); gib(r); })
      .catch(() => { clearTimeout(t); ausSpeicher().then(r => { gib(r); if (!erledigt) fertig(Response.error()); }); });
  }));
});
