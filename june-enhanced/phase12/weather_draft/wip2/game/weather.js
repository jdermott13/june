// June (Enhanced): weather and seasons (22 Dec 2026). What the weather is, how it changes the light, the look of the backyard
// and porch, and everything that falls. Loads after light.js and before game.js. The rest (what June does and says about it)
// is in the section "weather and seasons" at the end of this file (lines) and of game.js (hooks).
// The weather is worked out from June's date alone, so it's the same every time you look, on any device:
// JuneWeather.at(date) -> { kind: clear|cloudy|rain|storm|snow, k: how hard it falls 0..1, cover: how grey the sky is 0..1,
//   season: spring|summer|autumn|winter, ground: snow lying 0..1, wet, cold }
// Dev mode can force a kind or a season (S.dev.wx; Settings: S.season). Decorations can ask for a white Christmas (JuneDecor.now().snow).
"use strict";
(function (root) {
const W = 180, HT = 236, TOP = 25, MINS = 1440;
const seasonOf = d => { const m = d.getMonth(); return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn"; };
const mixv = (a, b, t) => a + (b - a) * t, clamp = v => Math.max(0, Math.min(1, v));
function hash(a, b) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

// ---- a day's weather: spells [from, to, kind] in minutes; between them it's clear
const force = { kind: null, season: null }, eff = d => force.season || seasonOf(d);
const days = new Map();
function dayPlan(d) {
  const key = dayKey(d), s = eff(d); let P = days.get(s + key); if (P) return P;
  const r = n => hash(key, n), at = (a, b, n) => Math.round((a + (b - a) * r(n)) * 60), one = r(1);
  P = [];
  const wet = (kind, from, len) => { P.push([Math.max(0, from), Math.min(MINS, from + len), kind]); P.push([Math.max(0, from - at(.7, 2, 9)), Math.min(MINS, from + len + at(.5, 2, 10)), "cloudy"]); };
  if (s === "winter") { if (one < .32) wet("snow", at(6, 17, 2), at(3, 8, 3)); else if (one < .6) P.push([0, MINS, "cloudy"]); }
  else if (s === "spring") { if (one < .34) { wet("rain", at(7, 18, 2), at(1.2, 3.5, 3)); if (r(4) < .35) wet("rain", at(19, 21, 5), at(1, 2.5, 6)); } else if (one < .5) P.push([at(6, 10, 7), at(13, 19, 8), "cloudy"]); }
  else if (s === "summer") { if (one < .13) wet("storm", at(14, 18, 2), at(.8, 1.8, 3)); else if (one < .23) wet("rain", at(8, 17, 2), at(.7, 2, 3)); else if (one < .33) P.push([at(8, 12, 7), at(14, 18, 8), "cloudy"]); }
  else { if (one < .32) wet("rain", at(7, 18, 2), at(1.5, 5, 3)); else if (one < .56) P.push([at(0, 9, 7), at(15, 24, 8), "cloudy"]); }
  const md = (d.getMonth() + 1) * 100 + d.getDate();            // a white Christmas, every year
  const XM = { 1222: [[930, 1350]], 1223: [[540, 840]], 1224: [[840, 1440]], 1225: [[0, 690]] }[md];
  if (XM && s === "winter") P = XM.map(([a, b]) => [a, b, "snow"]).concat([[0, MINS, "cloudy"]]);
  // the holidays she spends outdoors stay dry: fireworks on the Fourth, trick-or-treaters, the Easter eggs by the fence
  const ea = typeof easterOf === "function" ? easterOf(d.getFullYear()) : null;
  if (md === 704 || md === 1031 || (ea && md === ea[0] * 100 + ea[1])) P = P.filter(q => q[2] === "cloudy" && md !== 704);
  days.set(s + key, P); if (days.size > 60) days.delete(days.keys().next().value);
  return P;
}
const RANK = { storm: 4, snow: 3, rain: 2, cloudy: 1 };
// strength of a spell at a minute, easing in and out over `ease` minutes (one that touches midnight carries on if the day beside it does)
const ramp = (m, [a, b], ease, before, after) => clamp(Math.min(a <= 0 && before ? 1 : (m - a) / ease, b >= MINS && after ? 1 : (b - m) / ease));
const beside = (d, n, dry) => dayPlan(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)).some(s => (n < 0 ? s[1] >= MINS : s[0] <= 0) && (dry || s[2] !== "cloudy"));
function skyAt(d) {
  const m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; let kind = "clear", k = 0, cover = 0;
  const c0 = beside(d, -1, true), c1 = beside(d, 1, true), f0 = beside(d, -1), f1 = beside(d, 1);
  for (const s of dayPlan(d)) { if (m < s[0] || m >= s[1]) continue;
    cover = Math.max(cover, ramp(m, s, s[2] === "cloudy" ? 40 : 15, c0, c1));
    if (RANK[s[2]] > (RANK[kind] || 0)) kind = s[2];
    if (s[2] !== "cloudy") k = Math.max(k, ramp(m, s, 20, f0, f1)); }
  return { kind, k: kind === "clear" || kind === "cloudy" ? 0 : Math.max(.15, k), cover };
}
// snow lying: what has fallen in the last two weeks, less what has melted. Worked out once an hour.
const depth = new Map();
function depthAt(d) {
  const h0 = new Date(d); h0.setMinutes(0, 0, 0); const key = eff(d) + h0.getTime(), t0 = h0.getTime(); let v = depth.get(key);
  const step = (x, t) => { const s = skyAt(t), h = t.getHours(); return clamp((x + (s.kind === "snow" ? .3 * s.k : eff(t) !== "winter" ? -.2 : s.cover < .3 && h > 9 && h < 17 ? -.05 : -.008)) / 1.4) * 1.4; };
  if (v === undefined) { v = 0; for (let i = 14 * 24; i > 0; i--) v = step(v, new Date(t0 - i * 3600e3 + 18e5)); depth.set(key, v); if (depth.size > 50) depth.delete(depth.keys().next().value); }
  return mixv(v, step(v, new Date(t0 + 18e5)), (d - h0) / 3600e3);
}
let memo = null;
function at(d) {
  const key = Math.floor(d.getTime() / 4000) + "|" + force.kind + force.season; if (memo && memo.key === key) return memo.w;
  const deco = root.JuneDecor && root.JuneDecor.now ? root.JuneDecor.now() : null, white = !!(deco && deco.snow);
  const season = force.season || (white ? "winter" : seasonOf(d));
  let s = skyAt(d), ground = season !== "winter" ? 0 : clamp(depthAt(d));
  if (white && season === "winter") { ground = 1; if (s.k) s.kind = "snow"; }
  if (force.kind) { s = { kind: force.kind, k: force.kind === "clear" || force.kind === "cloudy" ? 0 : 1, cover: force.kind === "clear" ? 0 : 1 }; if (force.kind === "snow") ground = 1; }
  if (s.kind === "snow" && season !== "winter") s.kind = "rain";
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
// where snow settles first: soft-edged patches, wider than tall as they'd lie on the ground, the same every time. Each pixel has
// its place in line (0 first .. 1 last), so at ground .4 four tenths of it is white
let queue = null;
function settle(x, y) {
  if (!queue) {
    const soft = (u, v, n) => { const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g); return mixv(mixv(hash(a + n, b), hash(a + 1 + n, b), p), mixv(hash(a + n, b + 1), hash(a + 1 + n, b + 1), p), q); };
    const v = new Float32Array(W * HT), order = new Uint32Array(W * HT);
    for (let i = 0; i < v.length; i++) { const X = i % W, Y = Math.floor(i / W); order[i] = i; v[i] = .72 * soft(X / 21, Y / 6, 91) + .28 * soft(X / 7, Y / 3, 517); }
    order.sort((a, b) => v[a] - v[b]); queue = new Float32Array(W * HT); order.forEach((i, n) => { queue[i] = n / v.length; });
  }
  return queue[y * W + x];
}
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
// what's still to come today, for the morning forecast: { kind, from, to } in minutes, or null
function coming(d) { if (force.kind) return null; const m = d.getHours() * 60 + d.getMinutes(), n = dayPlan(d).filter(p => p[2] !== "cloudy" && p[1] > m).sort((a, b) => a[0] - b[0])[0]; return n ? { kind: n[2], from: n[0], to: n[1], on: n[0] <= m } : null; }
// on an outdoor date: snow, leaves or petals in front of everything. amb: the light there
function date(ctx, w, t, amb) {
  const L = { amb }; ctx.save(); ctx.beginPath(); ctx.rect(0, 22, W, HT - 22); ctx.clip();
  if (w.snow) { ctx.fillStyle = tint([255, 255, 255], L, .5); falling(t, 60, [0, 179, 22, 236], 16, 10, 1.3, 11, (x, y) => px(ctx, x, y, 1, 1)); falling(t, 22, [0, 179, 22, 238], 30, 18, 2.5, 71, (x, y) => px(ctx, x, y, 2, 2)); }
  else if (w.season === "autumn") falling(t, 6, [0, 179, 40, 236], 17, 46, 6, 91, (x, y, i) => { const f = Math.floor(t / 260 + i) % 4; ctx.fillStyle = tint(LEAVES[i % 3], L, .1); px(ctx, x, y, f % 2 ? 1 : 3, f % 2 ? 2 : 1); });
  else if (w.season === "spring") { ctx.fillStyle = tint([250, 208, 220], L, .1); falling(t, 7, [0, 179, 60, 236], 12, 40, 5, 93, (x, y, i) => px(ctx, x, y, Math.floor(t / 300 + i) % 2 ? 2 : 1, 1)); }
  ctx.restore();
}
root.JuneWeather = { date, at, coming, light, load, look, back, front, force, seasonOf, dayPlan, get on() { return !!info; } };
})(typeof window !== "undefined" ? window : globalThis);

// ================================================================ what June does and says about the weather
// (written like the lines in data.js: [face, words, effects])
if (typeof ACTIVITIES !== "undefined") {
OUTFITS.wintercoat = { name: "Camel winter coat", night: false, shop: true, coat: true, word: "coat" };          // (shop: nothing private in it; only the cold puts it on her, it's never in a menu)
Object.assign(ACTIVITIES, {
  rainsit:   { view: "porch", spot: "sit", doing: "rocking on the front porch, listening to the rain", face: "happy" },
  snowwatch: { view: "porch", spot: "stand", doing: "watching the snow come down from the front porch", face: "happy" },
  snowcatch: { view: "backyard", spot: "stand", doing: "catching snowflakes in the backyard", face: "beaming" },
});
Object.assign(BRAIN_OPTS, {
  rainsit:   { win: [[H(9), H(20, 30)]], mins: [15, 45], sat: { bored: -14, tired: -8, sore: -20 } },
  snowwatch: { win: [[H(8), H(21)]], mins: [10, 25], sat: { bored: -30, sore: 2 } },
  snowcatch: { win: [[H(9), H(17)]], mins: [10, 20], sat: { bored: -40, tired: 4 } },
});
Object.assign(GREET, {
  rainsit: [["happy", "Come and listen. It's drumming on the roof like somebody's fingers."], ["neutral", "I got the wash in just in time. So now I'm allowed to sit."], ["happy", "Everything smells so clean when it rains. Sit with me a minute?"]],
  snowwatch: [["beaming", "Look at it come down! The whole street's gone quiet."], ["happy", "I only came out for a minute. That was ten minutes ago."], ["bashful", "I know, my nose is red. Two more minutes. Please?"]],
  snowcatch: [["beaming", "I caught one! It was a star, I swear it was, and then it was gone."], ["happy", "You're never too old for this. Stick your tongue out!"], ["bashful", "Oh! How long were you standing there? I must look about six years old."]],
});
root_wx();
}
function root_wx() { const g = typeof window !== "undefined" ? window : globalThis; g.JuneWX = {
  // the first time he comes to her while it's like this today
  hello: {
    coat: [["happy", "Hat, scarf, mittens, boots. It takes longer to dress for the yard than for church."], ["bashful", "Is my hat on straight? I can't feel it from in here."], [["happy", "Feel these mittens. No, feel them!"], ["beaming", "I knitted them myself. The left one's a bit long. We don't talk about the left one."]]],
    rain: [["neutral", "Listen to that rain. I'm glad we're both on the dry side of it."], ["happy", "It's good soup weather, don't you think?"], [["neutral", "Is it still coming down?"], ["happy", "Good. Then you have to stay in with me."]]],
    storm: [["anxious", "Did you hear that thunder? ...I'm not scared. I'm only standing near you by coincidence."], [["anxious", "Back home Mother made us all sit in the hallway for a storm."], ["bashful", "You're a good deal nicer than the hallway."]]],
    snow: [["beaming", "It's snowing! Come to the window, quick, before it changes its mind!"], ["happy", "I keep stopping to look at it. Nothing's getting done today."], [["happy", "Your nose is all pink from the cold."], ["bashful", "It suits you."]]],
    lying: [["happy", "Everything's so white out there. It makes the kitchen look positively yellow."], ["neutral", "Stamp your shoes before you come in, please. I just did that floor."]],
    autumn: [["happy", "The trees have gone all red and gold. I could look at them all day."], ["neutral", "Those leaves need raking. ...I'm not hinting. I'm only saying."]],
    spring: [["beaming", "The tulips are up! I counted. Twice."], ["happy", "I've had the windows open all morning. Doesn't it smell green?"]],
    summer: [["happy", "It's too nice to be indoors. Let's have lemonade later."], ["neutral", "Whew. I'm not turning that oven on one minute before I have to."]],
  },
  // it starts while you're in the room with her
  start: {
    rain: [["surprised", "Oh! Is that rain?"], [["neutral", "Hear that? It's starting to rain."], ["happy", "What a cozy sound."]]],
    storm: [["surprised", "Oh! That came on fast. Look how dark it's getting."]],
    snow: [["beaming", "Look! Look, it's snowing!", "hop"], [["surprised", "Is that...?"], ["beaming", "It is! It's snowing!", "hop"]]],
  },
  // she's outside when it starts: in she goes
  dash: {
    wash: [["surprised", "Oh no! The wash! Quick, quick!"], ["surprised", "Rain! Not on my clean sheets, you don't!"]],
    rain: [["surprised", "Eek! That's rain! Inside, before my curls go!"], ["surprised", "Oh! I felt a drop! Come in, come in!"]],
    snow: [["surprised", "Snow! Oh, the wash will freeze stiff as a board!"]],
  },
  nocall: { rain: [["wink", "Out in that? You come in here, where it's dry!"], ["pouty", "And ruin my hair? You'll have to come and get me."]] },
}; }
