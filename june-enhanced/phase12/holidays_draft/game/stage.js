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
const SCRIPTS = ["body.js", "clothes.js", "costumes.js", "lingerie.js", "motion.js", "moves.js", "props.js"];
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
    clothesState: d.cs || null, hair: d.hair || null, clothesHold: d.hold || null });      // round 2: shoulders off, hair up, skirt still flipped/rolled
  return { comp, bk, step(ms) { const r = bk.step(ms); if (onFrame) onFrame(bk.frames.length, comp.frames.length); return r; } };
}
// pack the frames: crop to the box all frames fit in, lay them out in rows
function pack(comp, bk) {
  const { w, h, ox, oy } = bk.size, F = bk.frames;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (const f of F) { const a = f.rgba; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cols = Math.max(1, Math.floor(ATLAS_W / cw)), rows = Math.ceil(F.length / cols);
  const AW = cols * cw, AH = rows * ch, atlas = new Uint8ClampedArray(AW * AH * 4);
  F.forEach((f, i) => {
    const ax = (i % cols) * cw, ay = Math.floor(i / cols) * ch;
    for (let y = 0; y < ch; y++) atlas.set(f.rgba.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + cw) * 4), ((ay + y) * AW + ax) * 4);
  });
  const kits = F.map(f => { if (!f.kit) return null; const k = Object.assign({}, f.kit); k.x0 -= x0; k.y0 -= y0; return k; });
  const lastPose = comp.frames[comp.frames.length - 1].pose;
  return { w: cw, h: ch, ox: ox - x0, oy: oy - y0, n: F.length, fps: comp.fps, loop: !!comp.loop, cols, AW, AH, atlas,
    kits, faces: F.map(f => f.face || "neutral"), checks: bk.checks, ok: comp.report ? comp.report.ok : true, endYaw: (lastPose.root.yaw || 0) + (bk.yaw || 0) };
}

if (IS_WORKER) {
  root.importScripts(...SCRIPTS);
  root.onmessage = e => {
    const { id, d } = e.data;
    try {
      const b = bake(d); while (!b.step(1e9));
      const r = pack(b.comp, b.bk);
      root.postMessage({ id, r }, [r.atlas.buffer]);
    } catch (err) { root.postMessage({ id, err: String(err && err.message || err) }); }
  };
  return;
}

// ------------------------------------------------------------------ the page side
const mem = new Map();          // key -> entry { state: "wait"|"ready"|"fail", ... }
const MEM_MAX = 40;             // baked moves kept for this visit (each is a few hundred KB as a picture)
const queue = [];               // keys waiting for a baker, most wanted first
let workers = null, slice = null, idb = null, idbTried = null, stats = { baked: 0, loaded: 0, failed: 0, ms: 0 };

// her own moves: a deleted move's name can come back with another recipe, so the key carries the recipe's hash
function defHash(def) { const t = JSON.stringify(def.recipe || def.keys || "") + (def.rev || ""); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
// an outfit whose look changed gets fresh pictures by itself (clothes.js rev), the rest keep theirs
const outfitRev = id => { const o = root.JuneClothes && root.JuneClothes.OUTFITS && root.JuneClothes.OUTFITS[id]; return o && o.rev ? "~" + o.rev : ""; };
function keyOf(d) {
  return [VER, d.move, (d.outfit || "") + outfitRev(d.outfit), d.set || "", d.hose || "", d.tier || 0, d.item || "", d.yaw || 0, (+(d.phys === undefined ? 1 : d.phys)).toFixed(2), d.face || "", (d.hide || []).join("+"), d.fps || "", d.look || "", (d.wear || []).join("+") + (d.wear && d.wear.length ? ".gold2" : ""), d.cs ? JSON.stringify(d.cs) : "", d.hair || "", d.hold ? JSON.stringify(d.hold) : "", d.def ? "r" + defHash(d.def) : ""].join("|");      // ".gold2": bracelet frames saved in older colours are not reused
}
function startWorkers() {
  if (workers !== null) return;
  workers = [];
  if (typeof Worker === "undefined") return;
  const n = Math.min(2, Math.max(1, ((navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1)));
  for (let i = 0; i < n; i++) {
    try {
      const w = new Worker("stage.js"); w.busy = null;
      w.onmessage = e => done(w, e.data);
      w.onerror = e => { e.preventDefault && e.preventDefault(); const k = w.busy; w.busy = null; w.dead = true; if (k) { const en = mem.get(k); if (en) { en.state = "queued"; queue.unshift(k); } } };
      workers.push(w);
    } catch (e) { /* workers not allowed here: bake on the page */ }
  }
}
function done(w, msg) {
  const k = w.busy; w.busy = null;
  const en = k && mem.get(k); if (!en) return;
  if (msg.err) { en.state = "fail"; en.err = msg.err; stats.failed++; return; }
  ready(en, msg.r, true);
}
function ready(en, r, fresh) {
  const cv = document.createElement("canvas"); cv.width = r.AW; cv.height = r.AH;
  cv.getContext("2d").putImageData(new ImageData(r.atlas, r.AW, r.AH), 0, 0);
  delete r.atlas;
  Object.assign(en, r, { state: "ready", img: cv, patches: new Map(), ms: performance.now() - en.t0 });
  if (fresh) { stats.baked++; stats.ms += en.ms; save(en); }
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
  en.img.toBlob(blob => {
    if (!blob) return;
    const meta = {}; for (const f of ["w", "h", "ox", "oy", "n", "fps", "loop", "cols", "AW", "AH", "kits", "faces", "checks", "ok", "endYaw"]) meta[f] = en[f];
    try { idb.transaction("bakes", "readwrite").objectStore("bakes").put({ blob, meta }, en.key); } catch (e) { /* full or private: keep it for this visit only */ }
  }, "image/png");
}
function load(en) {
  return openDB().then(db => new Promise(res => {
    if (!db) return res(false);
    try {
      const rq = db.transaction("bakes").objectStore("bakes").get(en.key);
      rq.onsuccess = () => {
        const v = rq.result; if (!v) return res(false);
        createImageBitmap(v.blob).then(bm => { Object.assign(en, v.meta, { state: "ready", img: bm, patches: new Map(), ms: performance.now() - en.t0 }); stats.loaded++; res(true); }, () => res(false));
      };
      rq.onerror = () => res(false);
    } catch (e) { res(false); }
  }));
}
// ---- asking for a move: returns the entry when its frames are ready, else null (and bakes it)
function want(d, urgent) {
  const key = keyOf(d);
  let en = mem.get(key);
  if (en) { mem.delete(key); mem.set(key, en); }       // most recently used last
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
    for (const w of workers) {
      if (w.dead || w.busy || !queue.length) continue;
      const k = queue.shift(), en = mem.get(k); if (!en) continue;
      en.state = "baking"; en.t0 = performance.now(); w.busy = k;
      w.postMessage({ id: k, d: en.d });
    }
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
  const kit = en.kits[i];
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

root.JuneStage = { VER, keyOf, want, tick, draw, frameIndex, duration, stats: () => Object.assign({ mem: mem.size, queue: queue.length, workers: workers ? workers.filter(w => !w.dead).length : 0 }, stats),
  entries: () => [...mem.values()].map(e => ({ key: e.key, state: e.state, ms: Math.round(e.ms || 0), n: e.n, err: e.err })), _bake: bake, _pack: pack };
})(typeof window !== "undefined" ? window : typeof self !== "undefined" ? self : globalThis);
