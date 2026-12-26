// June (Enhanced): weather and seasons (22 Dec 2026). What the weather is, how it changes the light, the look of the backyard
// and porch, and everything that falls. Loads after light.js and before game.js. The rest (what June does and says about it)
// is in the section "weather and seasons" at the end of this file (lines) and of game.js (hooks).
// The weather is worked out from June's date alone, so it's the same every time you look, on any device:
// JuneWeather.at(date) -> { kind: clear|cloudy|rain|storm|snow, k: how hard it falls 0..1, cover: how grey the sky is 0..1,
//   season: spring|summer|autumn|winter, ground: snow lying 0..1, wet, cold }
// Dev mode can force a kind or a season (S.dev.wx, S.dev.season). Decorations can ask for a white Christmas (JuneDecor.now().snow).
"use strict";
(function (root) {
const W = 180, HT = 236, TOP = 25, MINS = 1440;
const seasonOf = d => { const m = d.getMonth(); return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn"; };
const mixv = (a, b, t) => a + (b - a) * t, clamp = v => Math.max(0, Math.min(1, v));
function hash(a, b) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

// ---- a day's weather: spells [from, to, kind] in minutes; between them it's clear
const days = new Map();
function dayPlan(d) {
  const key = dayKey(d); let P = days.get(key); if (P) return P;
  const s = seasonOf(d), r = n => hash(key, n), at = (a, b, n) => Math.round((a + (b - a) * r(n)) * 60), one = r(1);
  P = [];
  const wet = (kind, from, len) => { P.push([Math.max(0, from), Math.min(MINS, from + len), kind]); P.push([Math.max(0, from - at(.7, 2, 9)), Math.min(MINS, from + len + at(.5, 2, 10)), "cloudy"]); };
  if (s === "winter") { if (one < .32) wet("snow", at(6, 17, 2), at(3, 8, 3)); else if (one < .6) P.push([0, MINS, "cloudy"]); }
  else if (s === "spring") { if (one < .34) { wet("rain", at(7, 18, 2), at(1.2, 3.5, 3)); if (r(4) < .35) wet("rain", at(19, 21, 5), at(1, 2.5, 6)); } else if (one < .5) P.push([at(6, 10, 7), at(13, 19, 8), "cloudy"]); }
  else if (s === "summer") { if (one < .13) wet("storm", at(14, 18, 2), at(.8, 1.8, 3)); else if (one < .23) wet("rain", at(8, 17, 2), at(.7, 2, 3)); else if (one < .33) P.push([at(8, 12, 7), at(14, 18, 8), "cloudy"]); }
  else { if (one < .32) wet("rain", at(7, 18, 2), at(1.5, 5, 3)); else if (one < .56) P.push([at(0, 9, 7), at(15, 24, 8), "cloudy"]); }
  const md = (d.getMonth() + 1) * 100 + d.getDate();            // a white Christmas, every year
  const XM = { 1222: [[930, 1350]], 1223: [[540, 840]], 1224: [[840, 1440]], 1225: [[0, 690]] }[md];
  if (XM) P = XM.map(([a, b]) => [a, b, "snow"]).concat([[0, MINS, "cloudy"]]);
  days.set(key, P); if (days.size > 60) days.delete(days.keys().next().value);
  return P;
}
const RANK = { storm: 4, snow: 3, rain: 2, cloudy: 1 };
// strength of a spell at a minute, easing in and out over `ease` minutes (spells that touch midnight carry on)
const ramp = (m, [a, b], ease) => clamp(Math.min(a <= 0 ? 1 : (m - a) / ease, b >= MINS ? 1 : (b - m) / ease));
function skyAt(d) {
  const m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; let kind = "clear", k = 0, cover = 0;
  for (const s of dayPlan(d)) { if (m < s[0] || m >= s[1]) continue;
    cover = Math.max(cover, ramp(m, s, s[2] === "cloudy" ? 40 : 15));
    if (RANK[s[2]] > (RANK[kind] || 0)) kind = s[2];
    if (s[2] !== "cloudy") k = Math.max(k, ramp(m, s, 20)); }
  return { kind, k: kind === "clear" || kind === "cloudy" ? 0 : Math.max(.15, k), cover };
}
// snow lying: what has fallen in the last two weeks, less what has melted. Worked out once an hour.
const depth = new Map();
function depthAt(d) {
  const h0 = new Date(d); h0.setMinutes(0, 0, 0); const key = h0.getTime(); let v = depth.get(key);
  const step = (x, t) => { const s = skyAt(t), h = t.getHours(); return clamp((x + (s.kind === "snow" ? .3 * s.k : seasonOf(t) !== "winter" ? -.2 : s.cover < .3 && h > 9 && h < 17 ? -.022 : -.004)) / 1.4) * 1.4; };
  if (v === undefined) { v = 0; for (let i = 14 * 24; i > 0; i--) v = step(v, new Date(key - i * 3600e3)); depth.set(key, v); if (depth.size > 50) depth.delete(depth.keys().next().value); }
  return mixv(v, step(v, d), (d - h0) / 3600e3);
}
let memo = null;
const force = { kind: null, season: null };
function at(d) {
  const key = Math.floor(d.getTime() / 4000) + "|" + force.kind + force.season; if (memo && memo.key === key) return memo.w;
  const deco = root.JuneDecor && root.JuneDecor.now ? root.JuneDecor.now() : null, white = !!(deco && deco.snow);
  const season = force.season || (white ? "winter" : seasonOf(d));
  let s = skyAt(d), ground = season !== "winter" ? 0 : clamp(depthAt(d));
  if (force.season && force.season !== seasonOf(d) && s.k) s.kind = season === "winter" ? "snow" : "rain";
  if (white) { ground = 1; if (s.k) s.kind = "snow"; }
  if (force.kind) { s = { kind: force.kind, k: force.kind === "clear" || force.kind === "cloudy" ? 0 : 1, cover: force.kind === "clear" ? 0 : 1 }; if (force.kind === "snow") ground = 1; }
  const w = { ...s, season, ground: Math.round(ground * 24) / 24, wet: s.k > .1 && s.kind !== "cloudy", cold: season === "winter" };
  memo = { key, w }; return w;
}

// ---- the light under a grey sky (game.js lightNow)
const DIM = { cloudy: [.93, .94, .96], rain: [.80, .83, .90], storm: [.70, .74, .84], snow: [.94, .96, 1] };
function light(L, w) {
  if (!w) return L;
  const c = w.cover, dim = DIM[w.kind] || DIM.cloudy, base = w.k ? DIM.cloudy.map((v, i) => mixv(v, dim[i], w.k)) : DIM.cloudy;
  const grey = L.lum, amb = L.amb.map((v, i) => mixv(v, grey * [1, 1, 1.03][i], c * .45) * mixv(1, base[i], c) + (w.ground > 0 ? w.ground * .05 * (1 - Math.min(1, L.lum)) : 0));
  const lum = amb[0] * .35 + amb[1] * .5 + amb[2] * .15;
  return { ...L, amb, lum, sun: L.sun * (1 - c), moon: L.moon * (1 - .7 * c), stars: L.stars * (1 - c), stars0: L.stars, dark: lum < .87, cover: Math.round(c * 20) / 20, snowy: w.kind === "snow" };
}

// ---- how the yard and porch look: summer is the room as it was painted, the other seasons are assets/sheet_weather.png
let sheet = null, info = null; const looks = new Map();
function load(img, j) {
  sheet = img; info = j; looks.clear();
  if (root.JuneLight) root.JuneLight.setClouds(tile(j.clouds));
}
function tile([x, y]) { const c = document.createElement("canvas"); c.width = W; c.height = HT; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(sheet, x, y, W, HT, 0, 0, W, HT); const a = g.getImageData(0, 0, W, HT).data, o = new Uint8Array(W * HT); for (let i = 0; i < o.length; i++) o[i] = a[i * 4]; return o; }
function cut([x, y, w, h]) { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d", { willReadFrequently: true }).drawImage(sheet, x, y, w, h, 0, 0, w, h); return c; }
// where snow settles first: small clumps, the same every time
const settle = (x, y) => .55 * hash((x >> 2) + 91, (y >> 1) + 17) + .3 * hash((x >> 1) + 5, y + 71) + .15 * hash(x, y);
// { bg, bare: { c: canvas, r: [name, 0, 0, w, h] }, mask } for a view in this weather, or null = as it was painted
function look(view, w) {
  const V = info && info.looks[view]; if (!V || !w) return null;
  const name = w.season === "winter" ? (w.ground >= 1 ? "snow" : "winter") : w.season; if (!V[name]) return null;
  const g = name === "winter" ? w.ground : 0, key = view + "|" + name + "|" + g; let o = looks.get(key); if (o) return o;
  const blend = (a, b, x0, y0) => { if (!(g > 0)) return a; const A = a.getContext("2d"), p = A.getImageData(0, 0, a.width, a.height), q = b.getContext("2d").getImageData(0, 0, a.width, a.height);
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (settle(x + x0, y + y0) < g) { const i = (y * a.width + x) * 4; for (let j = 0; j < 4; j++) p.data[i + j] = q.data[i + j]; }
    A.putImageData(p, 0, 0); return a; };
  const part = (k, x0, y0) => { const c = blend(cut(V[name][k]), g > 0 ? cut(V.snow[k]) : null, x0, y0); return { c, r: ["wx|" + key + "|" + k, 0, 0, c.width, c.height] }; };
  o = { key, bg: part("bg", 0, 0), mask: tile(V[name].mask) };
  if (g > 0) { const m = tile(V.snow.mask); for (let y = 0; y < HT; y++) for (let x = 0; x < W; x++) if (settle(x, y) < g) o.mask[y * W + x] = m[y * W + x]; }
  o.bare = (x0, y0) => o.b || (o.b = part("bare", x0, y0));
  looks.set(key, o); if (looks.size > 8) looks.delete(looks.keys().next().value);
  return o;
}

// ---- what falls. Everything is worked out from the time, so nothing is stored. col: a colour in the room's light
const tint = (c, L, f) => { const a = L ? L.amb : [1, 1, 1]; return "rgb(" + c.map((v, i) => Math.round(v * mixv(Math.min(1, a[i]), 1, f))).join() + ")"; };
const mod = (a, b) => ((a % b) + b) % b;
// n things falling through a box; fn(x, y, i, depth 0..1). sp: pixels a second, drift: pixels sideways over the whole fall
function falling(t, n, [x0, x1, y0, y1], sp, drift, sway, salt, fn) {
  const h = y1 - y0 + 8, w = x1 - x0 + 1;
  for (let i = 0; i < n; i++) { const a = hash(i, salt), b = hash(i, salt + 1), v = sp * (.75 + .5 * hash(i, salt + 2)), q = t * v / 1000 + a * h, fall = Math.floor(q / h), y = mod(q, h);
    const x = mod(b * w + hash(i, fall + salt * 7) * w + drift * y / h + (sway ? Math.sin(t / 700 + i * 2.1) * sway : 0), w); fn(Math.floor(x0 + x), Math.floor(y0 + y - 4), i, a); }
}
const px = (c, x, y, w, h) => c.fillRect(x, y, w, h);
// behind June: the glass of a window, or the far part of the yard
function back(ctx, view, w, L, t) {
  const J = root.JuneLight, V = J && J.VIEWS[view]; if (!V || !w || !w.k) return;
  const snow = w.kind === "snow", hard = w.kind === "storm" ? 1.6 : 1;
  if (view === "porch") return;
  if (view === "backyard") {
    ctx.fillStyle = tint(snow ? [250, 252, 255] : [204, 220, 236], L, .3);
    if (snow) { falling(t, Math.round(80 * w.k), [0, 179, 25, 228], 15, 10, 1.2, 11, (x, y) => { if (y >= TOP) px(ctx, x, y, 1, 1); }); falling(t, Math.round(34 * w.k), [0, 179, 25, 232], 23, 14, 2, 31, (x, y, i) => { if (y >= TOP) px(ctx, x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }); }
    else { ctx.globalAlpha = .75; falling(t, Math.round(70 * w.k * hard), [0, 179, 25, 215], 210, -14, 0, 11, (x, y) => { if (y >= TOP) { px(ctx, x, y, 1, 3); px(ctx, x - 1, y + 3, 1, 2); } }); ctx.globalAlpha = 1; splashes(ctx, w, L, t, 174, 233, 16); }
    return;
  }
  if (!V.win) return;
  const m = J.mask(view); if (!m) return;
  const [x0, x1, y0, y1] = V.win, area = (x1 - x0) * (y1 - y0), ok = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && m[y * W + x] === 3;
  ctx.fillStyle = tint(snow ? [255, 255, 255] : [226, 238, 248], L, .35);
  if (snow) falling(t, Math.round(area / 42 * w.k) + 2, [x0, x1, y0, y1], 11, 5, 1, 51, (x, y) => { if (ok(x, y)) px(ctx, x, y, 1, 1); });
  else {
    ctx.globalAlpha = .8; falling(t, Math.round(area / 60 * w.k * hard) + 2, [x0, x1, y0, y1], 120, -4, 0, 51, (x, y) => { for (let i = 0; i < 3; i++) if (ok(x, y + i)) px(ctx, x, y + i, 1, 1); });
    ctx.globalAlpha = 1;                                                    // drops on the pane: they sit a while, then run down
    for (let i = 0, n = Math.round(area / 110) + 2; i < n; i++) { const T = 7000 + 5000 * hash(i, 3), q = t / T + hash(i, 4), turn = Math.floor(q), f = q - turn, x = Math.floor(mixv(x0 + 1, x1 - 1, hash(i, turn + 60))), y = Math.floor(mixv(y0, y1 - 8, hash(i, turn + 61)) + (f > .6 ? (f - .6) * 45 : 0));
      if (hash(i, turn + 62) < w.k && ok(x, y)) { px(ctx, x, y, 1, 1); if (ok(x, y + 1)) px(ctx, x, y + 1, 1, 1); } }
  }
}
function splashes(ctx, w, L, t, y0, y1, n, x0 = 0, x1 = 179) {
  ctx.fillStyle = tint([226, 238, 248], L, .3);
  for (let i = 0; i < n * w.k; i++) { const q = t / 420 + hash(i, 8) * 9, turn = Math.floor(q), f = q - turn, x = Math.floor(mixv(x0 + 2, x1 - 3, hash(i, turn))), y = Math.floor(mixv(y0, y1, hash(i, turn + 5)));
    if (f < .3) px(ctx, x, y, 1, 1); else if (f < .65) { px(ctx, x - 1, y - 1, 1, 1); px(ctx, x + 1, y - 1, 1, 1); } }
}
const LEAVES = [[214, 120, 60], [196, 82, 66], [228, 176, 78]];
// in front of June: the near part of the yard, the front of the porch
function front(ctx, view, w, L, t, min) {
  if (!w || (view !== "backyard" && view !== "porch")) return;
  const porch = view === "porch", snow = w.kind === "snow", hard = w.kind === "storm" ? 1.6 : 1;
  ctx.save(); ctx.beginPath(); ctx.rect(0, TOP, W, HT - TOP); ctx.clip();
  if (w.k && snow) { ctx.fillStyle = tint([255, 255, 255], L, .4); falling(t, Math.round((porch ? 46 : 22) * w.k), [0, 179, 25, 240], 32, 18, 2.5, 71, (x, y, i) => { if (porch && i % 2) px(ctx, x, y, 1, 1); else { px(ctx, x, y, 2, 2); } }); }
  else if (w.k) {
    ctx.fillStyle = tint([214, 228, 242], L, .3); ctx.globalAlpha = .7;
    falling(t, Math.round((porch ? 30 : 26) * w.k * hard), [0, 179, 25, 240], 270, -16, 0, 71, (x, y) => { px(ctx, x, y, 1, 4); px(ctx, x - 1, y + 4, 1, 3); }); ctx.globalAlpha = 1;
    if (porch) {                                                            // running off the edge of the roof
      for (let i = 0; i < 20; i++) { const T = 900 + 900 * hash(i, 21), f = mod(t / T + hash(i, 22), 1), x = 5 + i * 9 + (i % 3); if (hash(i, 23) > w.k * .9) continue;
        if (f < .35) px(ctx, x, 35, 1, 1 + Math.round(f * 5)); else { const y = 36 + (f - .35) * (f - .35) / .4225 * 190; px(ctx, x, Math.round(y), 1, 3); } }
      splashes(ctx, w, L, t, 226, 234, 9); }
  }
  if (!w.wet && w.season === "autumn") falling(t, porch ? 3 : 7, [0, 179, porch ? 60 : 84, 236], 17, 46, 6, 91, (x, y, i) => { const f = Math.floor(t / 260 + i) % 4; ctx.fillStyle = tint(LEAVES[i % 3], L, .15); px(ctx, x, y, f % 2 ? 1 : 3, f % 2 ? 2 : 1); if (f === 2) px(ctx, x + 1, y + 1, 2, 1); });
  if (!w.wet && w.season === "spring" && !porch) { ctx.fillStyle = tint([250, 208, 220], L, .15); falling(t, 9, [0, 179, 88, 236], 12, 40, 5, 93, (x, y, i) => px(ctx, x, y, Math.floor(t / 300 + i) % 2 ? 2 : 1, 1)); }
  if (!w.wet && w.season === "summer" && w.cover < .5 && min >= 1230 && min < 1380) for (let i = 0; i < (porch ? 4 : 9); i++) {        // fireflies on summer evenings
    const q = mod(t / (2600 + 900 * hash(i, 41)) + hash(i, 42), 1); if (q > .4) continue; const y0 = porch ? 200 : 120, x = Math.round(90 + 84 * Math.sin(t / 9000 + i * 1.9) * (porch ? 1 : 1)), y = Math.round(y0 + 26 + 40 * hash(i, 43) + 10 * Math.sin(t / 4100 + i * 2.7)); if (porch && x > 10 && x < 170 && y < 226) continue;
    ctx.fillStyle = q > .08 && q < .3 ? "#f8f0a0" : "#b8c070"; px(ctx, x, y, 1, 1); if (q > .12 && q < .26) { ctx.globalAlpha = .35; px(ctx, x - 1, y, 3, 1); px(ctx, x, y - 1, 1, 3); ctx.globalAlpha = 1; } }
  ctx.restore();
}
root.JuneWeather = { at, light, load, look, back, front, force, seasonOf, dayPlan, get on() { return !!info; } };
})(typeof window !== "undefined" ? window : globalThis);
