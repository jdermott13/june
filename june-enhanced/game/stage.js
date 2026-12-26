// June (Enhanced) phase 8: the game draws her 3D body.
// The game asks for a move (what she's doing, in what clothes); the frames are drawn once in the background
// (a Web Worker, or small slices on the page when workers aren't allowed), packed into one picture, kept for
// this visit and saved on the device (IndexedDB) so the next visit starts instantly. Faces are swapped on the
// drawn frames (dialogue faces, blinks) with face kits, so talking never re-draws her body.
// Loaded by the page and by its own worker (stage.js is both).
"use strict";
(function (root) {
const VER = "p8c-12";                         // bump when her body, clothes, props or moves change (old saved frames are dropped)
const IS_WORKER = typeof root.document === "undefined" && typeof root.importScripts === "function";
const SCRIPTS = ["body.js", "clothes.js", "costumes.js", "holiday_outfits.js", "lingerie.js", "motion.js", "moves.js", "props.js"];
const ATLAS_W = 2048;

// ------------------------------------------------------------------ baking (page or worker)
// d: { move, def?, outfit, set, hose, tier, item, yaw, phys, face, hide, fps }
function bake(d, onFrame) {
  const JM = root.JuneMotion;
  let mv = d.def || JM.byName[d.move]; if (!mv) throw new Error("no move " + d.move);
  // d.look: the same move with her eyes on you the whole time (she talks to you over her sewing or mixing bowl)
  if (d.look) mv = Object.assign({}, mv, { name: mv.name + "_look", layers: (mv.layers || []).concat([{ name: "look", t0: -1, dur: mv.seconds + 2, fin: 0.05, fout: 0.05, keys: [{ t: 0, look: d.look }] }]) });
  const comp = JM.compile(mv, { outfit: d.outfit || null, item: d.item || undefined, fps: d.fps || undefined });
  const bk = new JM.Baker(comp, { strength: d.phys === undefined ? 1 : d.phys, yaw: d.yaw || 0, face: d.face || null, outfit: d.outfit || null,
    tier: d.tier || 0, lingerie: { set: d.set || null, hose: d.hose || null, bra: !(d.cs && d.cs.bra === "off"), push: !!(d.cs && d.cs.push) }, item: d.item || undefined, faceKit: true, hideProps: d.hide || null, wear: d.wear || null,
    clothesState: d.cs || null, hair: d.hair || null, clothesHold: d.hold || null, part: d.part || null });      // round 2: shoulders off, hair up, skirt still flipped/rolled
  return { comp, bk, step(ms) { const r = bk.step(ms); if (onFrame) onFrame(bk.frames.length, comp.frames.length); return r; } };
}
// pack the frames: crop to the box all frames fit in, lay them out in rows
function pack(comp, bk) {
  const { w, h, ox, oy } = bk.size, F = bk.frames;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (const f of F) { if (!f) continue; const a = f.rgba; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cols = Math.max(1, Math.floor(ATLAS_W / cw)), rows = Math.ceil(F.length / cols);
  const AW = cols * cw, AH = rows * ch, atlas = new Uint8ClampedArray(AW * AH * 4);
  F.forEach((f, i) => {
    if (!f) return;
    const ax = (i % cols) * cw, ay = Math.floor(i / cols) * ch;
    for (let y = 0; y < ch; y++) atlas.set(f.rgba.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + cw) * 4), ((ay + y) * AW + ax) * 4);
  });
  const kits = F.map(f => { if (!f || !f.kit) return null; const k = Object.assign({}, f.kit); k.x0 -= x0; k.y0 -= y0; return k; });
  const lastPose = comp.frames[comp.frames.length - 1].pose;
  return { w: cw, h: ch, ox: ox - x0, oy: oy - y0, n: F.length, fps: comp.fps, loop: !!comp.loop, cols, AW, AH, atlas,
    kits, faces: F.map(f => f && f.face || "neutral"), checks: bk.checks, ok: comp.report ? comp.report.ok : true, endYaw: (lastPose.root.yaw || 0) + (bk.yaw || 0) };
}

if (IS_WORKER) {
  root.importScripts(...SCRIPTS);
  root.onmessage = e => {
    const { id, d, k, of } = e.data;
    try {
      const b = bake(of > 1 ? Object.assign({}, d, { part: [k, of] }) : d); while (!b.step(1e9));
      const r = pack(b.comp, b.bk);
      root.postMessage({ id, k: k || 0, r }, [r.atlas.buffer]);
    } catch (err) { root.postMessage({ id, k: k || 0, err: String(err && err.message || err) }); }
  };
  return;
}

// ------------------------------------------------------------------ the page side
const mem = new Map();          // key -> entry { state: "wait"|"ready"|"fail", ... }
const MEM_MAX = 40;             // moves kept in memory (the rest are fetched again from the packs or the device, which is quick)
const queue = [];               // keys waiting for a baker, most wanted first
let workers = null, slice = null, idb = null, idbTried = null, stats = { baked: 0, loaded: 0, packed: 0, failed: 0, ms: 0 };

// her own moves: a deleted move's name can come back with another recipe, so the key carries the recipe's hash
function defHash(def) { const t = JSON.stringify(def.recipe || def.keys || "") + (def.rev || ""); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
// an outfit whose look changed gets fresh pictures by itself (clothes.js rev), the rest keep theirs
const outfitRev = id => { const o = root.JuneClothes && root.JuneClothes.OUTFITS && root.JuneClothes.OUTFITS[id]; return o && o.rev ? "~" + o.rev : ""; };
const PK = () => root.JunePacks || null;
const LIFT = 3, tierOf = d => (d.tier || 0) >= LIFT ? LIFT : 0;          // her pictures only depend on whether he's that close (clothes.js LIFT_TIER)
function keyOf(d) {
  return [VER, d.move, (d.outfit || "") + outfitRev(d.outfit), d.set || "", d.hose || "", tierOf(d), d.item || "", d.yaw || 0, (+(d.phys === undefined ? 1 : d.phys)).toFixed(2), d.face || "", (d.hide || []).join("+"), d.fps || "", d.look || "", (d.wear || []).join("+") + (d.wear && d.wear.length ? ".gold2" : ""), d.cs ? JSON.stringify(d.cs) : "", d.hair || "", d.hold ? JSON.stringify(d.hold) : "", d.def ? "r" + defHash(d.def) : ""].join("|");      // ".gold2": bracelet frames saved in older colours are not reused
}
function startWorkers() {
  if (workers !== null) return;
  workers = [];
  if (typeof Worker === "undefined") return;
  const hc = navigator.hardwareConcurrency || 2, n = hc >= 6 ? 4 : hc >= 4 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    try {
      const w = new Worker("stage.js"); w.busy = null;
      w.onmessage = e => done(w, e.data);
      w.onerror = e => { e.preventDefault && e.preventDefault(); const j = w.busy; w.busy = null; w.dead = true; if (j && !j.off) { j.off = true; again(j.en); } };
      workers.push(w);
    } catch (e) { /* workers not allowed here: bake on the page */ }
  }
}
// a job = one move being drawn; with several free workers each draws every 2nd, 3rd... frame and the page joins them up
function again(en) { en.state = "queued"; if (en.bank) { banking.delete(en.key); return; } if (mem.get(en.key) === en && !queue.includes(en.key)) queue.unshift(en.key); }
function done(w, msg) {
  const j = w.busy; w.busy = null; if (!j || j.off) return;
  if (msg.err) { j.off = true; j.en.state = "fail"; j.en.err = msg.err; banking.delete(j.en.key); stats.failed++; return; }
  j.got[msg.k] = msg.r; if (++j.n < j.of) return;
  ready(j.en, j.of === 1 ? j.got[0] : join(j.got), true);
}
function join(P) {
  const L = Math.max(...P.map(p => p.ox)), T = Math.max(...P.map(p => p.oy)), R = Math.max(...P.map(p => p.w - p.ox)), B = Math.max(...P.map(p => p.h - p.oy));
  const w = L + R, h = T + B, a = P[0], cols = Math.max(1, Math.floor(ATLAS_W / w)), AW = cols * w, AH = Math.ceil(a.n / cols) * h, atlas = new Uint8ClampedArray(AW * AH * 4), kits = [], faces = [];
  for (let i = 0; i < a.n; i++) {
    const p = P[i % P.length], dx = L - p.ox, dy = T - p.oy, sx = (i % p.cols) * p.w, sy = Math.floor(i / p.cols) * p.h, tx = (i % cols) * w + dx, ty = Math.floor(i / cols) * h + dy;
    for (let y = 0; y < p.h; y++) atlas.set(p.atlas.subarray(((sy + y) * p.AW + sx) * 4, ((sy + y) * p.AW + sx + p.w) * 4), ((ty + y) * AW + tx) * 4);
    const k = p.kits[i]; if (k) { k.x0 += dx; k.y0 += dy; } kits.push(k); faces.push(p.faces[i]);
  }
  const checks = { underwear: 0, nipple: 0 }; for (const p of P) for (const k in checks) checks[k] += (p.checks || {})[k] || 0;
  return Object.assign({}, a, { w, h, ox: L, oy: T, cols, AW, AH, atlas, kits, faces, checks });
}
function ready(en, r, fresh) {
  const cv = document.createElement("canvas"); cv.width = r.AW; cv.height = r.AH;
  cv.getContext("2d").putImageData(new ImageData(r.atlas, r.AW, r.AH), 0, 0);
  delete r.atlas;
  Object.assign(en, r, { state: "ready", img: cv, patches: new Map(), ms: performance.now() - en.t0 });
  if (fresh) { stats.baked++; stats.ms += en.ms; save(en); if (en.bank) { banking.delete(en.key); if (mem.get(en.key) !== en) en.img = en.kits = null; } }
}
// ---- saved frames (IndexedDB): the picture as PNG + the numbers
function openDB() {
  if (idbTried) return idbTried;          // (the same promise for everyone: moves asked for while it's still opening wait for it too, instead of being drawn all over again)
  return idbTried = new Promise(res => {
    try {
      const rq = indexedDB.open("june-enh-stage", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("bakes");
      rq.onsuccess = () => { idb = rq.result; prune(); res(idb); };
      rq.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
function prune() {                  // drop frames saved by older versions
  try {
    const st = idb.transaction("bakes", "readwrite").objectStore("bakes"), rq = st.openKeyCursor();
    rq.onsuccess = () => { const c = rq.result; if (!c) return; if (!String(c.key).startsWith(VER + "|")) st.delete(c.key); c.continue(); };
  } catch (e) { /* fine */ }
}
function save(en) {
  if (!idb || !en.img.toBlob) return;
  const kits = en.kits;             // (a move drawn ahead lets go of its picture once it's on its way to the device)
  en.img.toBlob(blob => {
    if (!blob) return;
    const meta = {}; for (const f of ["w", "h", "ox", "oy", "n", "fps", "loop", "cols", "AW", "AH", "kits", "faces", "checks", "ok", "endYaw"]) meta[f] = en[f]; meta.kits = kits;
    try { idb.transaction("bakes", "readwrite").objectStore("bakes").put({ blob, meta }, en.key); } catch (e) { /* full or private: keep it for this visit only */ }
  }, "image/png");
}
// where a move's pictures come from: the packs that ship with the game, then this device, and only then her drawing it
function load(en) {
  return fromPack(en).then(ok => ok || fromDB(en, en.key)).then(ok => ok || ((en.d.tier || 0) % LIFT ? fromDB(en, en.key.split("|").map((v, i) => i === 5 ? en.d.tier : v).join("|")) : false));       // (pictures saved before 23 Dec carried the exact tier)
}
function fromPack(en) {
  const P = PK(); if (!P) return Promise.resolve(false);
  return P.find(en.d).then(m => !m ? false : P.unpack(m, en.d, ATLAS_W).then(r => { ready(en, r, false); en.kitAt = r.kitAt; stats.packed++; return true; })).catch(() => false);
}
function fromDB(en, key) {
  return openDB().then(db => new Promise(res => {
    if (!db) return res(false);
    try {
      const rq = db.transaction("bakes").objectStore("bakes").get(key);
      rq.onsuccess = () => {
        const v = rq.result; if (!v) return res(false);
        createImageBitmap(v.blob).then(bm => { Object.assign(en, v.meta, { state: "ready", img: bm, patches: new Map(), ms: performance.now() - en.t0 }); stats.loaded++; res(true); }, () => res(false));
      };
      rq.onerror = () => res(false);
    } catch (e) { res(false); }
  }));
}
// small text files kept on the device (the packs, so they're only downloaded once)
function textGet(key) { return openDB().then(db => new Promise(res => { if (!db) return res(null); try { const rq = db.transaction("bakes").objectStore("bakes").get(VER + "|" + key); rq.onsuccess = () => res(typeof rq.result === "string" ? rq.result : null); rq.onerror = () => res(null); } catch (e) { res(null); } })); }
function textPut(key, text) { return openDB().then(db => { if (!db) return; try { db.transaction("bakes", "readwrite").objectStore("bakes").put(text, VER + "|" + key); } catch (e) { /* full or private: the browser's own cache will do */ } }); }
function textKeep(keep) { return openDB().then(db => { if (!db) return; try { const st = db.transaction("bakes", "readwrite").objectStore("bakes"), rq = st.openKeyCursor(); rq.onsuccess = () => { const c = rq.result; if (!c) return; const k = String(c.key); if (k.startsWith(VER + "|pack|") && !keep(k.slice(VER.length + 1))) st.delete(c.key); c.continue(); }; } catch (e) { /* fine */ } }); }
// ---- drawing ahead: moves that aren't in the packs are drawn one at a time while nothing else is waiting, and saved on the device
const banking = new Map(), bankList = [], bankSeen = new Set(); let bankLook = false;
function bank(ds) { for (const d of ds) { const k = keyOf(d); if (bankSeen.has(k) || mem.has(k)) continue; bankSeen.add(k); bankList.push([k, Object.assign({}, d)]); } }
function bankTick(free) {
  if (bankLook || banking.size || queue.length || !bankList.length || document.hidden || free < 2) return;       // (always leaves a worker for what she needs now)
  const [key, d] = bankList.shift(); if (mem.has(key)) return;
  const P = PK(); bankLook = true;
  (P ? P.find(d) : Promise.resolve(null)).then(m => m ? true : openDB().then(db => db ? new Promise(res => { const rq = db.transaction("bakes").objectStore("bakes").count(key); rq.onsuccess = () => res(rq.result > 0); rq.onerror = () => res(true); }) : true))
    .catch(() => true).then(have => { bankLook = false; if (have || mem.has(key)) return; const en = { key, d, state: "baking", t0: performance.now(), bank: true }, w = workers.find(w => !w.dead && !w.busy); if (!w) { bankList.unshift([key, d]); return; } banking.set(key, en); start(en, [w]); });
}
function start(en, ws) {
  const job = { en, of: ws.length, n: 0, got: [] }; en.state = "baking"; en.t0 = performance.now();
  ws.forEach((w, k) => { w.busy = job; w.postMessage({ id: en.key, d: en.d, k, of: ws.length }); });
}
// ---- asking for a move: returns the entry when its frames are ready, else null (and bakes it)
function want(d, urgent) {
  const key = keyOf(d);
  let en = mem.get(key);
  if (en) { mem.delete(key); mem.set(key, en); }       // most recently used last
  else if (banking.has(key)) { en = banking.get(key); mem.set(key, en); trim(); }        // being drawn ahead right now
  else {
    en = { key, d: Object.assign({}, d), state: "load", t0: performance.now() };
    mem.set(key, en);
    load(en).then(ok => { if (!ok && en.state === "load") { en.state = "queued"; urgent ? queue.unshift(key) : queue.push(key); } });
    trim();
  }
  if (en.state === "queued" && urgent) { const i = queue.indexOf(key); if (i > 0) { queue.splice(i, 1); queue.unshift(key); } }
  return en.state === "ready" ? en : null;
}
function trim() {
  while (mem.size > MEM_MAX) {
    const k = mem.keys().next().value, en = mem.get(k);
    if (en.state === "baking") { mem.delete(k); mem.set(k, en); if ([...mem.values()].every(e => e.state === "baking")) break; continue; }
    mem.delete(k); const i = queue.indexOf(k); if (i >= 0) queue.splice(i, 1);
  }
}
// call once per animation frame: hands queued moves to free bakers
function tick() {
  startWorkers();
  if (workers.length && workers.some(w => !w.dead)) {
    let free = workers.filter(w => !w.dead && !w.busy);
    while (free.length && queue.length) {
      const en = mem.get(queue.shift()); if (!en || en.state !== "queued") continue;
      const use = Math.max(1, Math.floor(free.length / Math.min(free.length, queue.length + 1)));      // nothing else waiting: they all help with this one
      start(en, free.slice(0, use)); free = free.slice(use);
    }
    bankTick(free.length);
    return;
  }
  // no workers: bake on the page, one frame per animation frame at most
  if (!slice && queue.length) {
    const k = queue.shift(), en = mem.get(k);
    if (en) { try { en.state = "baking"; en.t0 = performance.now(); slice = { en, b: bake(en.d) }; } catch (e) { en.state = "fail"; en.err = String(e.message || e); slice = null; } }
  }
  if (slice) {
    try {
      if (slice.b.step(6)) { const r = pack(slice.b.comp, slice.b.bk); ready(slice.en, r, true); slice = null; }
    } catch (e) { slice.en.state = "fail"; slice.en.err = String(e.message || e); slice = null; }
  }
}
// ---- drawing a frame, with a face swap when the game wants another face than the frame was drawn with
const COL = new Map();
const css = (r, g, b) => { const k = (r << 16) | (g << 8) | b; let c = COL.get(k); if (!c) { c = "rgb(" + r + "," + g + "," + b + ")"; COL.set(k, c); } return c; };
// the bunched-up wash in her hands is drawn once, in white; its six colours are swapped for the piece it is (props.js pr_wash)
const WASH_RAMP = ["#5a6478", "#8a94a6", "#b2bac8", "#d2d8e0", "#e8ecf0", "#f8fafb"];
const WASH_TINT = { shirt: ["#3a5674", "#5a7ea6", "#7ea2ca", "#a0c0e2", "#b8d4f0", "#d2e6f8"], apron: ["#7a4454", "#a8647a", "#cc8698", "#eca4b2", "#f4bcc6", "#fad6dc"] };
function tinted(en, name) {
  en.tints = en.tints || {}; if (en.tints[name]) return en.tints[name];
  const c = document.createElement("canvas"); c.width = en.AW; c.height = en.AH; const g = c.getContext("2d"); g.drawImage(en.img, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), a = im.data, map = new Map(), n = h => parseInt(h.slice(1), 16);
  WASH_RAMP.forEach((h, k) => map.set(n(h), n(WASH_TINT[name][k])));
  for (let q = 0; q < a.length; q += 4) { if (!a[q + 3]) continue; const v = map.get((a[q] << 16) | (a[q + 1] << 8) | a[q + 2]); if (v !== undefined) { a[q] = v >> 16; a[q + 1] = (v >> 8) & 255; a[q + 2] = v & 255; } }
  g.putImageData(im, 0, 0); return en.tints[name] = c;
}
function draw(ctx, en, i, x, y, face, tint) {
  i = Math.max(0, Math.min(en.n - 1, i));
  ctx.drawImage(tint && WASH_TINT[tint] ? tinted(en, tint) : en.img, (i % en.cols) * en.w, Math.floor(i / en.cols) * en.h, en.w, en.h, x, y, en.w, en.h);
  const kit = en.kitAt ? en.kitAt(i) : en.kits[i];
  if (!face || !kit || face === en.faces[i] || !root.JuneBody) return;
  const pk = i + "|" + face;
  let p = en.patches.get(pk);
  if (!p) { p = root.JuneBody.faceSwap(kit, face); en.patches.set(pk, p); if (en.patches.size > 400) en.patches.delete(en.patches.keys().next().value); }
  for (const [px, py, r, g, b] of p) { ctx.fillStyle = css(r, g, b); ctx.fillRect(x + px, y + py, 1, 1); }
}
// is pixel (x, y) of frame i part of her? (taps) — read from the picture once per entry
function frameIndex(en, t) {
  const n = en.n, i = Math.floor(t * en.fps);
  return en.loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
}
const duration = en => en.n / en.fps;

// what's saved here but no longer any use: pictures of an outfit's older look, and whatever drop(key) says yes to
function sweep(drop) { return openDB().then(db => new Promise(res => { if (!db) return res(0); let n = 0; try { const st = db.transaction("bakes", "readwrite").objectStore("bakes"), rq = st.openKeyCursor(); rq.onerror = () => res(n);
  rq.onsuccess = () => { const c = rq.result; if (!c) return res(n); const p = String(c.key).split("|"), o = (p[2] || "").split("~")[0];
    if (p[0] === VER && (p[1] === "pack" ? drop(p[2]) : o && root.JuneClothes && root.JuneClothes.OUTFITS[o] && p[2] !== o + outfitRev(o))) { st.delete(c.key); n++; } c.continue(); }; } catch (e) { res(n); } })); }

root.JuneStage = { VER, sweep, keyOf, defHash, want, bank, textGet, textPut, textKeep, outfitRev, _join: join, tick, draw, frameIndex, duration, stats: () => Object.assign({ mem: mem.size, queue: queue.length, workers: workers ? workers.filter(w => !w.dead).length : 0, bank: bankList.length }, stats),
  entries: () => [...mem.values()].map(e => ({ key: e.key, state: e.state, ms: Math.round(e.ms || 0), packed: !!e.kitAt, n: e.n, err: e.err })), _bake: bake, _pack: pack };
})(typeof window !== "undefined" ? window : typeof self !== "undefined" ? self : globalThis);
