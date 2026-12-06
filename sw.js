// Camera oscura: il libro resta sul telefono e si apre anche senza internet
const CACHE = "camera-oscura-cd096d32dd";
const FILE = ["./", "index.html", "manifest.webmanifest", "icona-192.png", "icona-512.png", "icona-maskable-512.png", "apple-touch-icon.png"];
// installazione: i file si prendono dalla rete, mai dalla memoria del browser (se no una versione nuova
// poteva mettersi in cassaforte la pagina vecchia)
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// la pagina del libro: prima la rete (così una correzione arriva alla prima apertura), ma se la rete
// non risponde entro 4 secondi o manca, si apre la copia salvata sul telefono
function pagina(e){
  const url = e.request.url;
  const salvata = () => caches.match(url, { ignoreSearch: true }).then(r => r || caches.match("./")).then(r => r || caches.match("index.html"));
  return new Promise(ok => {
    let fatto = false;
    const fine = r => { if (!fatto) { fatto = true; ok(r); } };
    const t = setTimeout(() => fine(salvata()), 4000);
    fetch(url, { cache: "no-cache" }).then(n => {
      if (n.ok) { const c = n.clone(); caches.open(CACHE).then(k => k.put(url, c)); clearTimeout(t); fine(n); }
      else { clearTimeout(t); fine(salvata().then(r => r || n)); }
    }).catch(() => { clearTimeout(t); fine(salvata()); });
  });
}
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === "navigate") { e.respondWith(pagina(e)); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => {
    if (n.ok) { const c = n.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); }
    return n;
  })));
});
