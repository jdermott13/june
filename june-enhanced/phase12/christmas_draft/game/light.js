// June (Enhanced): time-of-day lighting. The locked room art is never changed; this file re-colours it as it's drawn.
// How it works: LIGHT_DAY says what the daylight is like at each hour of June's day (it slides smoothly between rows).
// Each room view has a window (the sky and the sun or moon patch it throws) and lamps. From those the room picture is
// re-lit once a minute and kept, so a normal frame only draws a ready picture. June gets one light colour for her whole
// body (the light where she's standing), so her drawn shading stays exactly as approved, plus a thin warm edge near a lamp.
// Which pixel is wall, floor, sky or lampshade comes from assets/light_masks.png (tools/export_light.py).
"use strict";
(function (root) {
const W = 180, HT = 236, TOP = 25;           // (rows above TOP are the ceiling edge and the status bar)
const H = (h, m = 0) => h * 60 + m;
// time, room light (red, green, blue: 1 = the original colours), sun strength, how far the sun patch leans, sky name
const LIGHT_DAY = [
  [H(0),      [.50, .55, .76], 0,   0,  "night"],
  [H(5),      [.50, .55, .76], 0,   0,  "night"],
  [H(6),      [.74, .72, .86], 0,   34, "dawn"],
  [H(7),      [.97, .89, .86], .20, 30, "morning"],
  [H(8, 30),  [1, .97, .92],   .24, 22, "day"],
  [H(10, 30), [1, 1, 1],       .15, 8,  "day"],
  [H(15),     [1, 1, 1],       .15, -10, "day"],
  [H(16, 45), [1, .94, .83],   .26, -24, "day"],
  [H(18),     [1, .88, .74],   .28, -34, "golden"],
  [H(19, 15), [.88, .74, .76], .08, -40, "sunset"],
  [H(20, 15), [.62, .60, .78], 0,   -40, "dusk"],
  [H(21),     [.50, .55, .76], 0,   0,  "night"],
  [H(24),     [.50, .55, .76], 0,   0,  "night"],
];
// the sky from top to bottom (null = the window as it was drawn)
const SKIES = {
  day: null,
  night: ["#1b2348", "#222c57", "#2a3666", "#334275"],
  dawn: ["#8a94c8", "#b8a8d0", "#e8b8c4", "#f8d0b4"],
  morning: ["#a8d0ec", "#c4dcec", "#f0dcd4", "#fce4c4"],
  golden: ["#a8c8dc", "#ecd4a8", "#f8c484", "#f4a868"],
  sunset: ["#7878b4", "#c084ac", "#ec8c8c", "#f8b07c"],
  dusk: ["#343c74", "#4c4c88", "#74609c", "#a878a0"],
};
// the windows (glass edges) and lamps in each view. kind "ceiling" lamps are above the picture (rooms without a drawn lamp).
const VIEWS = {
  kitchen_stove:   { win: [75, 109, 54, 72], lamps: [{ x: 90, y: 14, r: 330, k: .86, c: [1, .93, .78] }] },
  kitchen_sink:    { win: [77, 113, 54, 74], lamps: [{ x: 95, y: 14, r: 330, k: .86, c: [1, .93, .78] }] },
  dining:          { win: [133, 159, 49, 101], lamps: [{ x: 112, y: 52, r: 150, k: .66, c: [1, .86, .62] }], bulbs: [[100, 46], [108, 46], [116, 46], [124, 46]] },
  living_couch:    { win: [141, 163, 43, 95], lamps: [{ x: 152, y: 108, r: 150, k: .74, c: [1, .84, .58] }] },
  living_radio:    { win: null, lamps: [{ x: 30, y: 68, r: 160, k: .74, c: [1, .84, .58] }] },
  bedroom_bed:     { win: [77, 107, 43, 89], lamps: [{ x: 26, y: 66, r: 125, k: .72, c: [1, .84, .62] }, { x: 154, y: 66, r: 125, k: .72, c: [1, .84, .62] }] },
  bedroom_dresser: { win: [67, 87, 45, 93], lamps: [{ x: 196, y: 70, r: 190, k: .66, c: [1, .84, .62] }] },      // (the bedside light, from the side)
  // the rest of the house (22 Dec). out: outdoors, so no window patch on the ground; the whole sky is the "window"
  bathroom:        { win: [151, 171, 49, 75], lamps: [{ x: 121, y: 44, r: 190, k: .84, c: [1, .92, .76] }] },
  study:           { win: [123, 153, 47, 97], lamps: [{ x: 14, y: 97, r: 130, k: .72, c: [1, .84, .58] }, { x: 110, y: 14, r: 200, k: .5, c: [1, .9, .72] }] },
  porch:           { win: null, out: true, lamps: [{ x: 80, y: 75, r: 135, k: .78, c: [1, .84, .56] }] },
  backyard:        { win: [0, 179, 25, 125], out: true, lamps: [{ x: 90, y: 262, r: 170, k: .62, c: [1, .86, .62] }] },      // (light from the kitchen door behind you)
};
const MOON = { dining: [150, 58], living_couch: [158, 52], bedroom_bed: [99, 51], bedroom_dresser: [82, 53], bathroom: [166, 55], study: [145, 55], backyard: [146, 44] };
const LAMP_DARK = .87;          // lamps go on once the room's light is darker than this
const mix = (a, b, t) => a + (b - a) * t;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---- what the light is like at a minute of June's day
function dayLight(min) {
  min = ((min % 1440) + 1440) % 1440;
  let i = 0; while (i < LIGHT_DAY.length - 2 && min >= LIGHT_DAY[i + 1][0]) i++;
  const a = LIGHT_DAY[i], b = LIGHT_DAY[i + 1], t = (min - a[0]) / (b[0] - a[0]);
  const amb = a[1].map((v, j) => mix(v, b[1][j], t));
  const lum = amb[0] * .35 + amb[1] * .5 + amb[2] * .15;
  // moonlight through the window once it's properly dark
  const moon = Math.max(0, Math.min(1, (.62 - lum) / .08));
  // the moon and stars come out slowly while the sky darkens (about 7:50 to 9 PM) and fade away again before dawn
  const n = Math.max(0, Math.min(1, (.70 - lum) / .13)), stars = n * n * (3 - 2 * n);
  return { amb, lum, stars, sun: mix(a[2], b[2], t), lean: mix(a[3], b[3], t), sky: [a[4], b[4], t], moon, dark: lum < LAMP_DARK };
}
// how much lamp light reaches a pixel (one strength, 0..1), squashed a little so pools are rounder on the wall
function lampAt(v, x, y) {
  let s = 0;
  for (const l of v.lamps) { const dx = x - l.x, dy = (y - l.y) * .92; s += l.k * Math.pow(Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / l.r), 1.15); }
  return Math.min(1, s);
}
const COZY = [.70, .60, .60];    // with a lamp on, the far corners of the room are dim and warm instead of blue
// lamp strength q on top of the room's light, as a colour. It fills toward the lamp's own warm white.
function withLamp(amb, V, q, lamp) {
  const c = V.lamps[0].c, base = amb.map((v, i) => mix(v, Math.max(COZY[i], v * .9), lamp)), t = Math.min(1, q * 1.5) * lamp;
  return base.map((v, i) => mix(v, Math.max(v, [1.05, .99, .90][i] * mix(c[i], 1, .55)), t));
}
// is this floor pixel inside the patch the window throws on the floor? (the panes, stretched toward you, leaning with the sun)
function patchAt(win, lean, x, y) {
  if (y < 176 || y > 228) return 0;
  const v = (y - 176) / 52, cx = (win[0] + win[1]) / 2 + lean * (.35 + v * .9), half = (win[1] - win[0]) / 2 + 3 + v * 7, u = (x - cx) / half;
  if (Math.abs(u) > 1 || Math.abs(u) < .07 || Math.abs(v - .48) < .035) return 0;
  return 1;
}

const over = {}; let clouds = null;     // weather (22 Dec): a view's surfaces in another season, and the cloud banks of a grey sky
const seas = {};                        // a room laid out for a holiday (decor.js): its surfaces, and its lamps as they were
function setSeason(v, mask, lamps) {
  if (seas[v]) { VIEWS[v].lamps = seas[v].lamps; delete seas[v]; }
  if (mask) { seas[v] = { mask, lamps: VIEWS[v].lamps }; if (lamps) VIEWS[v].lamps = lamps; }
  out.clear();
}
const maskOf = v => over[v] || (seas[v] && seas[v].mask) || (masks && masks[v]);
const GREY = [[224, 229, 236], [206, 213, 223], [190, 199, 211], [174, 184, 198]];
let masks = null;               // Uint8 per view, or null until loaded (then the rooms draw as before)
const src = new Map(), out = new Map();
function setMasks(img, order) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const m = {};
  order.forEach((name, i) => { const a = g.getImageData(i * W, 0, W, HT).data, o = new Uint8Array(W * HT); for (let k = 0; k < o.length; k++) o[k] = a[k * 4]; m[name] = o; });
  masks = m;
}
// a room laid out again round something new (22 Dec): its own surfaces and its lamp in another place; the windows stay where they are
const SHOP_LAMPS = { living_couch: [{ x: 112, y: 68, r: 160, k: .74, c: [1, .84, .58] }], living_radio: [{ x: 105, y: 68, r: 160, k: .74, c: [1, .84, .58] }] };
const first = {}, second = {}, relaid = {};
function setShopMasks(img, rooms) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const tile = i => { const a = g.getImageData(i * W, 0, W, HT).data, m = new Uint8Array(W * HT); for (let k = 0; k < m.length; k++) m[k] = a[k * 4]; return m; };
  for (const [v, o] of Object.entries(rooms)) { second[v] = tile(o.mask); if (o.base) { first[v] = { lamps: (first[v] || VIEWS[v]).lamps, mask: tile(o.base.mask) }; if (masks) masks[v] = first[v].mask; } }
  out.clear();
  for (const v of Object.keys(relaid)) setLayout(v, relaid[v]);
}
function setLayout(v, on) {
  relaid[v] = on; if (!first[v]) first[v] = { lamps: VIEWS[v].lamps };
  VIEWS[v].lamps = on && SHOP_LAMPS[v] ? SHOP_LAMPS[v] : first[v].lamps;
  if (masks) { if (!first[v].mask) first[v].mask = masks[v]; masks[v] = on && second[v] ? second[v] : first[v].mask; }
  out.clear();
}
function pixels(sheet, r) {       // a piece of a sheet as pixels, read once
  const k = r.join(",");
  let d = src.get(k);
  if (!d) {
    const c = document.createElement("canvas"); c.width = r[3]; c.height = r[4];
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(sheet, r[1], r[2], r[3], r[4], 0, 0, r[3], r[4]);
    d = g.getImageData(0, 0, r[3], r[4]); src.set(k, d);
  }
  return d;
}
function skyAt(name, f, ids) { const s = SKIES[name]; if (!s) return ids; const i = Math.min(3, Math.floor(f * 4)); return hex(s[i]); }

// the light on every pixel of a view: { r,g,b } floats, in soft steps (pixel art, no smooth gradients)
const STEPS = 11;
function relight(view, L, lamp, sheet, r, ox, oy, isRoom) {
  const V = VIEWS[view], id = maskOf(view), S = pixels(sheet, r), w = r[3], h = r[4], D = new ImageData(w, h), a = S.data, o = D.data;
  const spill = V.win && !V.out ? [(V.win[0] + V.win[1]) / 2, (V.win[2] + V.win[3]) / 2] : null;
  const ms = L.moon * .22 * (1 - .75 * lamp), patch = L.sun + ms, pc = [[1, .55], [.76, .85], [.46, 1.35]].map(([s, m]) => patch ? (L.sun * s + ms * m) / patch : 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4; if (!a[k + 3]) continue;
    const X = x + ox, Y = y + oy, kind = isRoom && Y < HT ? id[Y * W + X] : 0;
    let R = a[k], G = a[k + 1], B = a[k + 2];
    o[k + 3] = a[k + 3];
    if (isRoom && Y < TOP) { o[k] = R; o[k + 1] = G; o[k + 2] = B; continue; }
    if (kind === 3) {                                  // the sky
      const f = (Y - V.win[2]) / (V.win[3] - V.win[2] + 1), base = [R, G, B], f2 = Math.max(0, Math.min(.999, f + (BAYER[Y & 3][X & 3] / 16 - .5) * .12));
      const p = skyAt(L.sky[0], f2, base), q = skyAt(L.sky[1], f2, base);
      let c = p.map((v, i) => mix(v, q[i], L.sky[2]));
      if (L.cover > 0 && clouds) { const g = GREY[Math.min(3, clouds[Y * W + X])], n = 1 - L.stars0; c = c.map((v, i) => mix(v, g[i] * (Math.min(1, L.amb[i]) * mix(.62, 1, n)), L.cover)); }      // a grey sky (weather.js)
      if (L.stars > 0) {
        const glow = to => { c = c.map((v, i) => mix(v, to[i], L.stars)); };
        const s = ((Math.imul(X * 374761 + Y * 668265, 1274126177) >>> 0) >>> 9) % 97;       // a scatter, never in rows
        if (s === 5 && f < .8) glow([214, 222, 246]);
        const m = MOON[view];
        if (m) { const d1 = Math.hypot(X - m[0], Y - m[1]), d2 = Math.hypot(X - m[0] + 2, Y - m[1] - 1); if (d1 < 3.6 && d2 > 2.7) glow([250, 240, 206]); }
      }
      o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2]; continue;
    }
    let lr = L.amb[0], lg = L.amb[1], lb = L.amb[2];
    if (lamp > 0) {
      const dit = (BAYER[Y & 3][X & 3] / 16 - .47) * .45, q = Math.max(0, Math.round(lampAt(V, X, Y) * STEPS + dit) / STEPS);
      [lr, lg, lb] = withLamp(L.amb, V, q, lamp);
    }
    if (kind === 4 && lamp > 0) { lr = mix(lr, 1.12, lamp); lg = mix(lg, 1.05, lamp); lb = mix(lb, .92, lamp); }
    if (kind === 5 && lamp > 0) { o[k] = mix(R * lr, 252, .85 * lamp); o[k + 1] = mix(G * lg, 218, .85 * lamp); o[k + 2] = mix(B * lb, 140, .85 * lamp); continue; }      // a lit house window seen from outside
    if (spill && kind === 1 && L.sun > 0) {            // the wall round the window is a touch brighter
      const d = Math.hypot(X - spill[0], (Y - spill[1]) * .8), g = d < 34 ? .5 : d < 46 ? .25 : 0;
      lr += g * L.sun * .16; lg += g * L.sun * .13; lb += g * L.sun * .06;
    }
    if (patch > .01 && kind === 2 && V.win && !V.out && patchAt(V.win, L.lean, X, Y)) { lr += patch * pc[0]; lg += patch * pc[1]; lb += patch * pc[2]; }
    o[k] = Math.min(255, R * lr); o[k + 1] = Math.min(255, G * lg); o[k + 2] = Math.min(255, B * lb);
  }
  if (isRoom && lamp > .4 && V.bulbs) for (const [bx, by] of V.bulbs) for (const [dx, dy, c] of [[0, 0, [255, 246, 206]], [0, -1, [255, 236, 170]], [0, 1, [255, 226, 150]], [-1, 0, [250, 214, 140]], [1, 0, [250, 214, 140]]]) {
    const k = ((by + dy) * W + bx + dx) * 4; o[k] = c[0]; o[k + 1] = c[1]; o[k + 2] = c[2];
  }
  const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(D, 0, 0);
  return c;
}
const lkey = (L, lamp) => [Math.round(L.amb[0] * 200), Math.round(L.amb[1] * 200), Math.round(L.amb[2] * 200), Math.round(L.sun * 100), Math.round(L.lean * 2), L.sky[0] === L.sky[1] ? L.sky[0] : L.sky[0] + L.sky[1] + Math.round(L.sky[2] * 40), Math.round(L.moon * 60), Math.round(L.stars * 60), Math.round((L.cover || 0) * 20), Math.round((L.stars0 || 0) * 20), Math.round(lamp * 12)].join(",");
// a room piece (background, the table in front of her, her bed cover, a gift) in this light, ready to draw
function piece(view, L, lamp, sheet, r, ox, oy, isRoom) {
  lamp = Math.round(lamp * 12) / 12;
  const k = view + "|" + r.join(",") + "|" + ox + "," + oy + "|" + lkey(L, lamp);
  let c = out.get(k);
  if (c) { out.delete(k); out.set(k, c); return c; }
  c = relight(view, L, lamp, sheet, r, ox, oy, isRoom);
  out.set(k, c); if (out.size > 24) out.delete(out.keys().next().value);
  return c;
}
// the one light colour June gets where she is: a little softer than the room's, so her face always reads
function onHer(view, L, lamp, x, y) {
  const V = VIEWS[view], soft = v => mix(Math.min(1, v), 1, .18);
  return withLamp(L.amb, V, lamp > 0 ? lampAt(V, x, y) : 0, lamp).map(soft);
}
// which side the nearest light is on, for the thin lit edge: { dir: -1 left / 1 right, c, a }
function edge(view, L, lamp, x, y) {
  const V = VIEWS[view];
  if (lamp > .3 && L.dark) {
    let best = null, bd = 1e9;
    for (const l of V.lamps) { const d = Math.abs(l.x - x); if (l.y > 20 && d < bd && d > 14) { bd = d; best = l; } }
    if (best) return { dir: best.x > x ? 1 : -1, c: "#ffdc96", a: .42 * (lamp - .3) / .7 * Math.max(.4, 1 - bd / 200) };
    return null;
  }
  if (V.win && L.sun > .15) { const cx = (V.win[0] + V.win[1]) / 2; if (Math.abs(cx - x) > 12) return { dir: cx > x ? 1 : -1, c: "#ffe2a8", a: Math.min(.3, (L.sun - .15) * 3) }; }
  if (V.win && L.moon > 0) { const cx = (V.win[0] + V.win[1]) / 2; if (Math.abs(cx - x) > 12) return { dir: cx > x ? 1 : -1, c: "#a8c4ff", a: .4 * L.moon }; }
  return null;
}
// June (whatever fn draws) in that light. Two small off-screen pictures; her outline and shading stay as drawn.
let A = null, B = null;
const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = HT; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; return g; };
function drawHer(ctx, fn, c, e) {
  if (!A) { A = mk(); B = mk(); }
  const g = A; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, HT); fn(g);
  // B = her shape, coloured with the light
  const b = B, col = `rgb(${c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(",")})`;
  const plain = c.every(v => v > .995);
  if (e) {                 // the lit edge: pixels 2 in from the side facing the light (1 in is her outline)
    b.globalCompositeOperation = "source-over"; b.clearRect(0, 0, W, HT); b.drawImage(A.canvas, -e.dir, 0);
    b.globalCompositeOperation = "destination-out"; b.drawImage(A.canvas, -2 * e.dir, 0);
    b.globalCompositeOperation = "destination-in"; b.drawImage(A.canvas, 0, 0);
    b.globalCompositeOperation = "source-in"; b.fillStyle = e.c; b.fillRect(0, 0, W, HT);
  }
  if (!plain) {
    if (!drawHer.C) drawHer.C = mk();
    const k = drawHer.C; k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, W, HT); k.drawImage(A.canvas, 0, 0);
    k.globalCompositeOperation = "source-in"; k.fillStyle = col; k.fillRect(0, 0, W, HT);
    g.globalCompositeOperation = "multiply"; g.drawImage(k.canvas, 0, 0);
  }
  if (e) { g.globalCompositeOperation = "source-atop"; g.globalAlpha = e.a; g.drawImage(b.canvas, 0, 0); g.globalAlpha = 1; }
  ctx.drawImage(g.canvas, 0, 0);
}
root.JuneLight = { VIEWS, LIGHT_DAY, dayLight, setMasks, setShopMasks, mask: maskOf, setClouds: t => { clouds = t; out.clear(); }, setLook: (v, m) => { over[v] = m; }, setLayout, setSeason, piece, onHer, edge, drawHer, get on() { return !!masks; } };
})(typeof window !== "undefined" ? window : globalThis);
