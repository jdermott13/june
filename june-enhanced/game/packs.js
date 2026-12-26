// June (Enhanced): her everyday moves, drawn ahead of time (23 Dec, person: she froze 30-60 s the first time she used a move).
// tools/packs/build.js draws every everyday move in every everyday outfit with the same code the game uses and saves the
// finished pixels in packs/ (a few files per outfit: a = standing, walking, sitting and her usual chores, b = the rest, c = carrying things; about 2 MB at most each). stage.js asks here first; only what isn't in a pack is drawn on the device.
// One entry per move: the plain picture, plus thin layers laid over it for stockings, a lingerie set showing at the
// neckline and the bracelet, so every combination comes out exactly as the game would draw it (checked by the build).
// If her body, clothes, props or moves change, run the build again. A pack only counts while its version (stage.js VER) and the
// outfit's own rev (clothes.js) match; otherwise the game draws her on the device, as it did before.
"use strict";
(function (root) {
const PHYS = 0.5;                  // drawn with Gentle body movement (the default); other settings are drawn on the device
const NAMES = ["", "face", "forearm1", "torso"];          // all faceSwap needs to know about a pixel: face, arm, or other
const LIFT = 3;                    // clothes.js LIFT_TIER: her skirt only cares whether he's this close or not
const PART_MAX = 7;                // parts kept open (about 2 MB each); the others wait on the device
const parts = new Map();           // file name -> promise of { move key: entry }
let indexWait = null;

// her own approved moves carry their recipe's stamp, so a move he has since changed or remade is never taken from a pack
const specOf = d => [d.move + (d.def && root.JuneStage ? "#" + root.JuneStage.defHash(d.def) : ""), d.yaw || 0, d.look || "", (d.hide || []).join("+"), d.item || ""].join("|");
const unb64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
async function inflate(s) {
  if (!s) return null;
  return new Uint8Array(await new Response(new Blob([unb64(s)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}
const canUse = () => typeof DecompressionStream !== "undefined" && typeof fetch !== "undefined";
// which layers go over the plain picture for what she's wearing; null when this pack doesn't have the combination
function layersFor(m, d) {
  const out = [], put = k => { const v = m.L[k]; if (v === undefined) return false; if (v) out.push(v); return true; };
  if (d.hose && !put(d.hose)) return null;
  if (d.set && !put((d.hose || "") + "+" + d.set)) return null;
  if ((d.wear || []).length && !put("w")) return null;
  return out;
}
// the entry in a pack for what the game asks for, or null
function entryIn(moves, d) {
  const k = keyFor(d, k => moves[k] !== undefined), m = k && moves[k];
  return m && layersFor(m, d) ? m : null;
}
function keyFor(d, has) {
  if (d.cs || d.hold || d.hair || d.face || d.fps) return null;
  if (Math.abs((d.phys === undefined ? 1 : d.phys) - PHYS) > 1e-6) return null;
  if ((d.wear || []).some(w => w !== "bracelet")) return null;
  const k = specOf(d); if ((d.tier || 0) >= LIFT && has(k + "|t3")) return k + "|t3";
  return has(k) ? k : null;
}
const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
function getIndex() {
  return indexWait || (indexWait = (async () => {
    if (!canUse()) return null;
    for (let i = 0; i < 3; i++) { try { const r = await fetch("packs/index.json"); if (r.ok) { const x = await r.json(); x.at = {}; x.keys.forEach((k, j) => x.at[k] = j);
      for (const o in x.outfits) for (const p in x.outfits[o].parts) { const q = x.outfits[o].parts[p]; q.has = new Set(q.k); }
      if (root.JuneStage && x.ver !== root.JuneStage.VER) return null;
      const names = new Set(Object.values(x.outfits).flatMap(o => Object.values(o.parts).map(q => "pack|" + q.f))); if (root.JuneStage) root.JuneStage.textKeep(k => names.has(k));
      return x; } if (r.status === 404) return null; } catch (e) { /* once more */ } await new Promise(r => setTimeout(r, 600)); }
    indexWait = null; return null;
  })());
}
const outfitIn = (x, id) => { const o = x && x.outfits[id], c = root.JuneClothes && root.JuneClothes.OUTFITS[id]; return o && c && (c.rev || 0) === (o.rev || 0) ? o : null; };
const fetching = new Map();
function text(f) {                 // a pack file: from the device if it's been here before, else downloaded once and kept
  if (fetching.has(f)) return fetching.get(f);
  const p = (async () => { const S = root.JuneStage, t = S && await S.textGet("pack|" + f); if (t) return t; const r = await fetch("packs/" + f); if (!r.ok) return null; const s = await r.text(); if (S) S.textPut("pack|" + f, s); return s; })();
  fetching.set(f, p); const end = () => fetching.delete(f); p.then(end, end); return p;
}
function part(f) {
  let p = parts.get(f);
  if (p) { parts.delete(f); parts.set(f, p); return p; }
  p = text(f).then(t => t ? JSON.parse(t) : null).catch(() => null); parts.set(f, p); p.then(v => { if (!v) parts.delete(f); });
  while (parts.size > PART_MAX) parts.delete(parts.keys().next().value);
  return p;
}
// the entry for what the game asks for, once its file is here; null = not in the packs (or no connection): she's drawn on the device
async function find(d) {
  if (!d.outfit || !canUse()) return null;
  const x = await timeout(getIndex(), 12000), o = outfitIn(x, d.outfit); if (!o) return null;
  for (const p in o.parts) { const q = o.parts[p], k = keyFor(d, k => q.has.has(x.at[k])); if (k) { const m = await timeout(part(q.f), 25000); return m ? entryIn(m, d) : null; } }
  return null;
}
// download ahead, one file at a time: what she's wearing first, then what she'll change into
let ahead = Promise.resolve(); const asked = new Set();
// The files of an outfit she hasn't worn for KEEP_DAYS (real days) leave the device; they're downloaded again when she needs them.
const KEEP_DAYS = 21, WORN_KEY = "june-enh.worn.v1", dayNo = () => Math.floor(Date.now() / 864e5); let tidied = false;
const wornRead = () => { try { return JSON.parse(localStorage.getItem(WORN_KEY)) || {}; } catch (e) { return {}; } };
function worn(ids) { const w = wornRead(), d = dayNo(); if (ids.every(o => w[o] === d)) return; for (const o of ids) w[o] = d; try { localStorage.setItem(WORN_KEY, JSON.stringify(w)); } catch (e) { /* fine */ } }
async function tidy() {
  const x = await getIndex(); if (!x || !root.JuneStage) return 0;
  const w = wornRead(), d = dayNo(), of = {}; for (const o in x.outfits) { for (const p in x.outfits[o].parts) of[x.outfits[o].parts[p].f] = o; if (!(w[o] <= d)) w[o] = d; }          // (first time here: they all start counting today)
  try { localStorage.setItem(WORN_KEY, JSON.stringify(w)); } catch (e) { return 0; }
  const now = () => wornRead(), old = Object.keys(x.outfits).filter(o => d - w[o] > KEEP_DAYS);
  return root.JuneStage.sweep(f => old.includes(of[f]) && d - now()[of[f]] > KEEP_DAYS);
}
function prefetch(ids) {
  worn(ids); if (!tidied) { tidied = true; setTimeout(() => tidy().catch(() => {}), 30000); }          // once a visit, when the start is over
  for (const id of ids) { if (asked.has(id)) continue; asked.add(id);
    ahead = ahead.then(async () => { const o = outfitIn(await getIndex(), id); if (!o) return; for (const p in o.parts) { const f = o.parts[p].f; if (!parts.has(f) && !(await text(f))) asked.delete(id); } }).catch(() => { asked.delete(id); }); }
}
// unpack one move: { w, h, ox, oy, n, fps, loop, cols, AW, AH, atlas, kitAt, faces, ... } like stage.js pack()
async function unpack(m, d, atlasW) {
  const Ls = layersFor(m, d), got = await Promise.all([inflate(m.f), inflate(m.k)].concat(Ls.map(inflate)));
  const px = got[0], kb = got[1], { w, h, n } = m, wear = (d.wear || []).length && m.L.w;
  let body = px;                  // her picture before the bracelet goes on (a face never paints over it)
  got.slice(2).forEach((l, j) => { if (wear && j === Ls.length - 1) body = px.slice(); for (let i = 0; i < px.length; i++) if (l[i]) px[i] = l[i] - 1; });
  const cols = Math.max(1, Math.floor(atlasW / w)), rows = Math.ceil(n / cols), AW = cols * w, AH = rows * h, atlas = new Uint8ClampedArray(AW * AH * 4), out = new Uint32Array(atlas.buffer);
  const rgba = new Uint32Array(m.pal.map(c => { const v = c ? parseInt(c, 16) : 0; return c ? (255 << 24 | (v & 255) << 16 | (v & 0xff00) | v >>> 16) >>> 0 : 0; }));        // (little-endian, like every phone and computer)
  for (let i = 0, q = 0; i < n; i++) { const ax = (i % cols) * w, ay = Math.floor(i / cols) * h; for (let y = 0; y < h; y++) { let o = (ay + y) * AW + ax; for (let x = 0; x < w; x++) out[o++] = rgba[px[q++]]; } }
  // face kits are put together when a frame needs another face (body.js faceSwap)
  const css = m.pal.map(c => c ? "#" + c : null), at = []; let off = 0;
  for (const k of m.kits) { at.push(off); if (k) off += k[2] * k[3] * 3; }
  const made = new Map();
  const kitAt = i => {
    const k = m.kits[i]; if (!k) return null; if (made.has(i)) return made.get(i);
    const [x0, y0, kw, kh, ox, oy, q, mode, Mf] = k, N = kw * kh, o = at[i], bare = new Array(N), after = new Array(N), final = new Array(N), name = new Array(N);
    for (let j = 0; j < N; j++) {
      const x = x0 + j % kw, y = y0 + Math.floor(j / kw), p = x >= 0 && y >= 0 && x < w && y < h ? (i * h + y) * w + x : -1;
      const f = p < 0 ? null : css[body[p]], b = kb[o + N + j], a = kb[o + 2 * N + j];
      final[j] = p < 0 ? null : css[px[p]]; name[j] = NAMES[kb[o + j]];
      bare[j] = b ? css[b - 1] : f; after[j] = a ? css[a - 1] : f;
    }
    const kit = { x0, y0, w: kw, h: kh, ox, oy, Mf, mode, q, bare, after, final, name }; made.set(i, kit); return kit;
  };
  return { w, h, ox: m.ox, oy: m.oy, n, fps: m.fps, loop: m.loop, cols, AW, AH, atlas, kitAt, kits: null, faces: m.faces.i.map(j => m.faces.u[j]), checks: { underwear: 0, nipple: 0 }, ok: true, endYaw: m.endYaw, packed: true };
}
root.JunePacks = { PHYS, LIFT, NAMES, specOf, entryIn, layersFor, unpack, canUse, find, prefetch, tidy, index: getIndex };
})(typeof window !== "undefined" ? window : globalThis);
