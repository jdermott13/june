// offline cache: the whole game is a handful of files
const C = "june-enh-p8r2a";
const FILES = ["./", "index.html", "data.js", "game.js", "body.js", "clothes.js", "lingerie.js", "motion.js", "moves.js", "looks.js", "compose.js", "props.js", "stage.js", "bodylab.js", "manifest.webmanifest", "icon-180.png",
  "assets/manifest.json", "assets/sheet0.png", "assets/sheet1.png", "assets/sheet2.png", "assets/sheet3.png", "assets/sheet4.png", "assets/sheet5.png", "assets/sheet6.png", "assets/sheet7.png", "assets/sheet_rummy.png", "assets/sheet_tease.png", "assets/sheet_counter.png", "assets/sheet_v4_0.png", "assets/sheet_v4_1.png", "assets/sheet_v4_2.png", "assets/sheet_v4_3.png", "assets/sheet_v4_4.png", "assets/sheet_v4_5.png", "assets/sheet_v4_6.png", "assets/sheet_v4_7.png", "assets/sheet_v4_8.png", "assets/sheet_v4_9.png", "assets/font.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request))));
