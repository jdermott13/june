// June (Enhanced): decorations for holidays and special days (22 Dec). Loads after shop.js and dates.js, before light.js.
// A holiday is a set: JuneDecor.add({ ... }). Only one set is up at a time (the first whose when() says yes).
//   id      its art: man.decor[id] (tools/export_decor.py draws june-art/src/decor_<id>.py into assets/sheet_decor_<id>.png)
//   when(d) true on the days it's up. d = June's date, but her day turns over at 4 AM (so New Year's Eve lasts past midnight)
//   snow    true = the weather keeps snow on the ground while it's up (weather.js)
//   fact(now)          one or two sentences for her chat and her thoughts: what the house looks like, what day it is
//   draw(now, LT, front, d)  anything that moves or changes, after the still pieces (front = nearer to you than she is; d = her)
//   tick(now), greet(p), boot(), apply(on), tap     optional hooks, all optional
//   pretend [[label, month, day, hour], ...]        days for the dev panel's "Pretend it's..." list
// A room can be laid out again for the season: man.decor[id].rooms[view][layout] = { bg, mask, spots }, lamps from set.lamps[view][layout].
// layout is "" or "shop" (the shop's own second layout, for a room that has one).
"use strict";
const JuneDecor = (() => {
  const G = {}, link = o => Object.defineProperties(G, Object.getOwnPropertyDescriptors(o));          // what the holidays may use of the game (end of game.js)
  const sets = [], state = { set: undefined, at: 0, rooms: {}, masks: {} };
  // June's date for holidays: her day turns over at 4 AM
  const date = () => new Date(G.juneDate(G.clock()).getTime() - 4 * 3600e3);
  const art = () => { const s = now(); return s && G.man && G.man.decor ? G.man.decor[s.id] || null : null; };
  function now() {
    const t = Date.now() + (G.S ? G.S.debugOffset : 0);
    if (!G.S) return null;
    if (state.set === undefined || Math.abs(t - state.at) > 5000) { state.at = t; const d = date(), was = state.set; state.set = sets.find(s => s.when(d)) || null; if (was !== undefined && was !== state.set) apply(was); }
    return state.set;
  }
  const layoutOf = v => { const R = (G.man.shop || {}).rooms || {}; return R[v] && G.homeHas(R[v].needs) ? "shop" : ""; };
  const owns = v => { const A = art(); return !!(A && A.rooms && A.rooms[v]); };          // this room is laid out by the season just now
  // put the season's rooms in (or give them back). Called when a set goes up or comes down and when furniture arrives
  let busy = false;
  function apply(was) {
    if (busy || !G.man || !G.S) return; busy = true;
    if (was && was.apply) was.apply(false);
    const A = art(), s = state.set, on = {};
    for (const [v, L] of Object.entries((A && A.rooms) || {})) {
      const l = layoutOf(v), o = L[l] || L[""], R = G.man.rooms[v]; on[v] = 1;
      if (R.bg !== o.bg) { R.bg = o.bg; for (const [k, p] of Object.entries(o.spots)) R.spots[k] = Object.assign(R.spots[k] || {}, p); if (G.vis && G.vis.view === v) G.vis = null; }
      state.rooms[v] = 1;
      const m = state.masks[s.id]; if (m && window.JuneLight) JuneLight.setSeason(v, m[o.mask], s.lamps && s.lamps[v] ? s.lamps[v](l) : null);
    }
    const back = Object.keys(state.rooms).filter(v => !on[v]); for (const v of back) { delete state.rooms[v]; if (window.JuneLight) JuneLight.setSeason(v, null); }
    if (back.length) G.shopApply();
    if (s && s.apply) s.apply(true);
    busy = false;
  }
  function boot(img) {          // the surfaces of the re-laid rooms, for the light (each set's own boot() ran before, with the rooms)
    return Promise.all(sets.map(s => img("assets/light_masks_decor_" + s.id + ".png").then(i => {
      const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0);
      state.masks[s.id] = []; for (let x = 0; x < i.width; x += 180) { const a = g.getImageData(x, 0, 180, i.height).data, m = new Uint8Array(180 * i.height); for (let k = 0; k < m.length; k++) m[k] = a[k * 4]; state.masks[s.id].push(m); }
    }).catch(() => {}))).then(() => { if (G.S) apply(); });
  }
  const put = (r, dx = 0, dy = 0) => { if (r) G.roomBlit(r.slice(0, 5), r[5] + dx, r[6] + dy); };
  // back = right after the room itself; front = in front of June (only what stands nearer to you than she does)
  function draw(t, LT, front, d) {
    const s = now(), A = art(); if (!s) return;
    const V = A && A.sets && A.sets[G.S.view], o = V && (V[layoutOf(G.S.view)] || V[""]);
    if (o && (!front || (d && d.front))) for (const r of front ? o.front : o.back) put(r);
    if (o && !front && o.bulbs.length) bulbs(o.bulbs, t, LT, s.bulbs, s.lit ? s.lit(t) : true);
    if (s.draw) s.draw(t, LT, front, d);
  }
  // little colored bulbs: each one is on, and now and then dips. list = [[x, y, colour number]]
  function bulbs(list, t, LT, cols, on) {
    if (!cols || !on) return;
    const dark = LT && LT.L ? Math.max(0, 1 - LT.L.lum) : .5;
    list.forEach(([x, y, c], i) => {
      const k = Math.floor(t / 700 + i * 2.7), dim = (k * 7 + i * 3) % 9 === 0, [hi, lo, glow] = cols[c];
      if (!dim) { G.ctx.fillStyle = glow; G.ctx.globalAlpha = .34 + .6 * dark; G.ctx.fillRect(x - 1, y, 4, 2); G.ctx.fillRect(x, y - 1, 2, 4); G.ctx.globalAlpha = 1; }
      G.ctx.fillStyle = dim ? lo : hi; G.ctx.fillRect(x, y, 2, 2); if (!dim) { G.ctx.fillStyle = "#fffbe8"; G.ctx.fillRect(x, y, 1, 1); }
    });
  }
  const tick = t => { const s = now(); if (s && s.tick) s.tick(t); };
  const greet = p => { const s = now(); return !!(s && s.greet && s.greet(p)); };
  const fact = t => { const s = now(); return s && s.fact ? s.fact(t) : ""; };
  const refresh = () => { const w = state.set; state.set = undefined; now(); apply(w && w !== state.set ? w : null); };
  // dev panel: jump June's clock to a day ("Back to real time" undoes it)
  const days = [];          // days without a set of their own here (holidays.js)
  const pretend = () => sets.flatMap(s => s.pretend || []).concat(days).map(([label, m, d, h]) => ({ label, m, d, h }));
  function jump(i) {
    const P = pretend()[i]; if (!P) return; const n = G.juneDate(G.clock()), to = new Date(n.getFullYear(), P.m - 1, P.d, P.h, 5);
    G.S.debugOffset += to - n; G.S.lastPay = G.clock(); G.S.lastSeen = G.clock(); refresh();
  }
  return { G, link, days, add: s => sets.push(s), sets, date, now, art, owns, layoutOf, apply, boot, draw, put, bulbs, tick, greet, fact, pretend, jump, refresh };
})();
window.JuneDecor = JuneDecor;
