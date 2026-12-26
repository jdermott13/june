// ---------------------------------------------------------------- June (Enhanced): her shower (22 Dec)
// A cozy little moment, never a scene. She shoos you out of the bathroom and the door swings shut across the screen (you're in
// the bedroom). Go back and she's behind the closed curtain, humming in the steam; too early, and the door stays shut. When
// she's done she shoos you out again and then comes to you in the bedroom, dressed. June is never drawn from the moment the
// door shuts until she walks out (no outline, no shadow). No fade, nothing to start.
// SH.ph: "" | go (at the tub, shooing you out) | prep (door shut) | on (curtain shut, water, humming) | shoo (water off,
// shooing you out again) | dress (door shut) | meet (she comes to you in the bedroom). Rooms you're not in just run on time.
// For sounds: window.__june.showering = the water is running and you're there (SH.doorShut: from behind the door).
const SH = { ph: "", t: 0, raw: false, fresh: true, asked: 0, water: false, steam: 0, hum: [], humAt: 0, humI: 0, door: null, doorShut: false, meet: null, until: 0, told: false };
const SHOWER_AT = { view: "front", pose: "stand_B", x: 58, feet: 209 };          // in front of the tub, facing you
const SHOWER_BACK = "bedroom_dresser";            // where the door leaves you
const CURT = { w: 96, top: 45, hem: 197, folds: 9 };
const PREP_MS = 20000, OFF_MS = 1300, DRESS_MS = 8000, MEET_MS = 14000, SAY_MS = 1600, STEAM_UP = 24000, STEAM_DOWN = 45000;
const DOOR = { swing: 520, hold: 620, fade: 450 };
const SHOWER_LINES = {
  go: [["bashful", "Out, out! A lady needs her privacy."], ["bashful", "Shoo, mister! I'm about to have a shower."],
    ["bashful", "Oh no you don't. I'm having a shower. Out you go!"], ["bashful", "Shower time. And you, darling, are leaving!"]],
  early: ["Not yet!", "That door stays shut, mister!", "Knock first, you goose!"],
  dressing: ["Almost ready! Stay right there.", "Two more minutes, darling!", "Nearly done. Don't you dare!"],
  call: ["What's that, dear? I can't hear you over the water!", "Hm? Did somebody say something?", "Is that you, dear? The water's too loud!",
    "I can't hear a word you're saying, honey!", "If that's the telephone, I'm not home!"],
  out: ["Oh! You're in here? I'm getting out now, shoo!", "Goodness, how long have you been there? Out, I'm all done!", "I'm getting out now. Off you go, mister!"],
  done: [["happy", "Ahh. Much better."], ["beaming", "There! Fresh as a daisy."], ["happy", "Goodness, I steamed up the whole room."], ["bashful", "You didn't hear me humming, did you? ...Oh dear."]],
};
const HUMS = ["Hm hm hmm...", "La la la...", "Mm hmm hmm...", "Da dee dum..."];

function showerSpots() { if (man.rooms.bathroom) man.rooms.bathroom.spots.shower = SHOWER_AT; }
const showerBusy = () => /^(prep|on|shoo|dress)$/.test(SH.ph);          // she's in there: not drawn, and nothing else can start
const showerRoom = () => S.view === "bathroom";
const doorIsShut = () => SH.ph === "prep" || SH.ph === "dress" || (SH.ph === "on" && SH.doorShut);
// a shower suits her now? (once a day, and she goes in from a day dress)
const showerOK = now => { const o = OUTFITS[vis ? vis.outfit : plan(now).outfit]; return S.showerDay !== dayOf(now) && !(o && o.night); };
// what plan() asks: she finishes her shower before anything else, then comes to you
function showerPlan(now, act, outfit, own) {
  const fr = () => ({ act: "freshen", a: ACTIVITIES.freshen, view: ACTIVITIES.freshen.view, spot: ACTIVITIES.freshen.spot });
  let r = null;
  if (act === "shower" && !SH.ph && (OUTFITS[outfit].night || (!own && S.showerDay === dayOf(now)))) { act = "freshen"; r = fr(); }
  SH.raw = act === "shower";
  if (showerBusy()) return { act: "shower", a: ACTIVITIES.shower, view: "bathroom", spot: "shower" };
  if (SH.ph === "meet" && !["called", "rummy", "bedtime", "asleep"].includes(act)) return { act: "fresh", a: { doing: "fresh from her shower", face: "beaming" }, view: SH.meet, spot: "stand" };
  return r;
}
// the way to and from the tub: in front of it, never through it
const TUB = { x: 98, line: 199, front: 204 };
function tubWay(view, at, to) { return view === "bathroom" && at.x < TUB.x && at.f < TUB.line && Math.abs(at.x - to[0]) > 0.6 ? [at.x, TUB.front] : to; }
function showerGreet(p) {          // true = nothing else to say here
  if (p.act === "fresh" && !SH.told && !dlg.cur && !dlg.queue.length) { SH.told = true; sayAll(steps(pickFrom("shower_done", SHOWER_LINES.done))); }
  return p.act === "shower" || p.act === "fresh";
}
const showerSay = (k) => { menu = null; dlg.queue = []; dlg.cur = null; say(null, pickFrom("shower_" + k, SHOWER_LINES[k])); };
// you step into the bathroom: too early, and she calls out from behind the shut door
function showerSnap() { SH.doorShut = false; if (!S.date && showerRoom() && doorIsShut()) showerSay(SH.ph === "prep" ? "early" : "dressing"); }
function showerMenu() {            // the buttons while she's in there: true = handled
  if (SH.door || (SH.ph === "go" && SH.asked)) return true;
  if (!showerBusy()) return false;
  if (!showerRoom()) { menu = { b: "", title: "June", items: [], empty: "June is in the shower.", page: 0 }; return true; }
  if (SH.ph !== "shoo") showerSay(SH.ph === "on" ? "call" : SH.ph === "prep" ? "early" : "dressing");
  return true;
}
function showerPhase(ph, now) {
  SH.ph = ph; SH.t = now; SH.asked = 0; SH.water = ph === "on"; if (ph !== "on") { SH.hum = []; SH.doorShut = false; } else SH.humAt = now + 1500;
  if (ph === "prep" || ph === "on") S.showerDay = dayOf(now);
  if (ph !== "meet" && ph !== "dress") { SH.meet = null; SH.told = false; }
}
// the door swings shut in your face, and you're in the bedroom
function showerDoor(now, ph) { menu = null; dlg.queue = []; dlg.cur = null; SH.door = { t0: now, mid: n => { showerPhase(ph, n); if (ph === "dress") SH.meet = SHOWER_BACK; goTo(SHOWER_BACK); } }; }
const lineOver = now => !dlg.queue.length && (!dlg.cur || (dlg.doneAt && now - dlg.doneAt > SAY_MS));
function showerTick(now, dt) {
  const s = SH;
  s.steam = Math.max(0, Math.min(1, s.steam + (s.water ? dt / STEAM_UP : -dt / STEAM_DOWN)));
  s.hum = s.hum.filter(h => now - h.t0 < h.life);
  if (S.date) { if (s.ph) showerPhase("", now); s.door = null; return; }
  plan(now);                                 // (sets s.raw: is a shower what she'd be doing now?)
  if (s.door) {
    const k = now - s.door.t0;
    if (s.door.open) { if (k > DOOR.swing) s.door = null; }
    else { if (k > DOOR.swing + DOOR.hold && !s.door.done) { s.door.done = true; s.door.mid(now); } if (k > DOOR.swing + DOOR.hold + DOOR.fade) s.door = null; }
    return;
  }
  const inBath = showerRoom(), here = !!vis && vis.mode === "idle" && vis.view === "bathroom" && vis.act === "shower";
  const free = !menu && !chatOn && !chatBusy && !fade && !carry && !(poseOverride && now < poseOverride.until) && now > (fx.dance || 0);
  if (!s.raw) s.fresh = false;
  if (!s.ph) {
    if (!s.raw) return;
    if (s.fresh) showerPhase("on", now);                 // the game opens in the middle of it
    else if (inBath) { if (here) showerPhase("go", now); }
    else if (!vis) showerPhase("prep", now);
  } else if (s.ph === "go") {
    if (!s.raw) showerPhase("", now);
    else if (!inBath) showerPhase("prep", now);
    else if (!here) return;
    else if (!s.asked) {
      const there = vis.at && Math.abs(vis.at.x - SHOWER_AT.x) < 1 && Math.abs(vis.at.f - SHOWER_AT.feet) < 3 && (!on3D() || (stg && stg.idx >= stg.chain.length && !/^walk/.test(stg.d.move) && !stageHeld));
      if (there && free && lineOver(now)) { s.asked = now; dlg.cur = null; sayAll(steps(pickFrom("shower_go", SHOWER_LINES.go))); }
    } else if (lineOver(now)) showerDoor(now, "prep");
  } else if (s.ph === "prep") {
    if (now - s.t > PREP_MS) { showerPhase("on", now); s.doorShut = inBath; }
  } else if (s.ph === "on") {
    if (!s.raw) { showerPhase(inBath && !s.doorShut ? "shoo" : "dress", now); return; }
    if (now > s.humAt && inBath) {                 // a phrase, a breath, another phrase
      const n = 5; s.humAt = now + n * 420 + 3600;
      for (let i = 0; i < n; i++) s.hum.push({ note: 1, t0: now + i * 420, life: 2300, x: 60 + i * 9 + Math.random() * 5, y: 58 - (i % 2) * 5, w: i });
      s.hum.push({ t: HUMS[s.humI++ % HUMS.length], t0: now, life: n * 420 + 900 });
    }
  } else if (s.ph === "shoo") {
    if (!inBath) showerPhase("dress", now);
    else if (!s.asked) { if (now - s.t > OFF_MS && lineOver(now)) { s.asked = now; showerSay("out"); } }
    else if (lineOver(now)) showerDoor(now, "dress");
  } else if (s.ph === "dress") {
    if (now - s.t < (s.meet ? DRESS_MS : PREP_MS)) return;
    if (s.meet && S.view === s.meet) { showerPhase("meet", now); s.until = now + 60000; }
    else { showerPhase("", now); if (inBath) s.door = { t0: now, open: true }; }
  } else if (s.ph === "meet") {
    if (vis && vis.mode === "idle" && !s.asked) { s.asked = now; s.until = now + MEET_MS; }
    if (!free || dlg.queue.length || (dlg.cur && !dlg.doneAt)) s.until = Math.max(s.until, now + 6000);
    if (S.view !== s.meet || now > s.until) showerPhase("", now);
  }
}
function showerCaption() {
  if (!showerRoom()) return null;
  return SH.ph === "go" ? "(June is about to have a shower.)" : SH.ph === "prep" || SH.ph === "dress" ? "(The bathroom door is shut.)"
    : SH.ph === "on" ? (SH.doorShut ? "(You can hear the shower running. Tap the door to go in.)" : "(June is humming behind the closed shower curtain.)") : SH.ph === "shoo" ? "(The water has stopped.)" : null;
}

// ---- the pictures. The curtain is cloth of a fixed number of folds, so it gathers and spreads like the real one
const CLOTH = { hi: "#fffefa", mid: "#faf8f2", lo: "#d4ced5", deep: "#a5a0a6", flower: "#ec96a0", heart: "#deba64", ring: "#a6a4b4", ink: "#46322c" };
const curtArt = new Map();
function curtain(w) {
  let c = curtArt.get(w); if (c) return c;
  const h = CURT.hem - CURT.top + 1, y0 = 8; c = document.createElement("canvas"); c.width = w; c.height = h + y0;
  const g = c.getContext("2d"), put = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); };
  const f = w / CURT.folds;
  for (let x = 0; x < w; x++) {
    const p = (x / f) % 1, sag = p > .3 && p < .7 ? 0 : 1;
    put(x, y0, 1, h - sag, p < .5 / f + .02 ? CLOTH.deep : p < .28 ? CLOTH.lo : p > .55 && p < .75 ? CLOTH.hi : CLOTH.mid);
    put(x, y0 + h - 4 - sag, 1, 1, CLOTH.flower); put(x, y0 + h - 1 - sag, 1, 1, CLOTH.ink);
  }
  for (let j = 0, y = y0 + 11; y < y0 + h - 8; y += 13, j++) for (let u = j % 2 ? 1 : .5; u < CURT.folds; u++) {
    const x = Math.round((u + .1) * f); if (x < 2 || x > w - 3) continue;
    if (f > 5) put(x - 1, y, 3, 1, CLOTH.flower); put(x, y - 1, 1, 3, CLOTH.flower); put(x, y, 1, 1, CLOTH.heart);
  }
  put(0, y0, w, 1, CLOTH.ink); put(w - 1, y0, 1, h - 1, CLOTH.ink);
  for (let i = 0; i < CURT.folds; i++) { const x = Math.round((i + .5) * f); put(x - 1, 1, 2, 7, CLOTH.ink); put(x - 1, 3, 2, 3, CLOTH.ring); }
  curtArt.set(w, c); return c;
}
// smooth drifting noise for the steam, 256 wide so it wraps
let mist = null;
function mistMap() {
  if (mist) return mist;
  const N = 256, o = new Float32Array(N * N);
  for (const [cell, amp] of [[64, .5], [32, .3], [16, .2]]) {
    const n = N / cell, v = (x, y) => (hash32("mist" + cell + "," + (x % n) + "," + (y % n)) % 1000) / 1000, e = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x / cell, Y = y / cell, i = Math.floor(X), j = Math.floor(Y), a = e(X - i), b = e(Y - j);
      o[y * N + x] += amp * ((v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b);
    }
  }
  return (mist = o);
}
const steamCv = { c: null, g: null, id: null, key: "" };
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function drawSteam(now, LT) {
  const top = 25, h = BOT - top, st = SH.steam;
  if (st < .02) return;
  if (!steamCv.c) { steamCv.c = document.createElement("canvas"); steamCv.c.width = W; steamCv.c.height = h; steamCv.g = steamCv.c.getContext("2d"); steamCv.id = steamCv.g.createImageData(W, h); }
  const step = Math.floor(now / 130), lc = LT ? JuneLight.onHer("bathroom", LT.L, LT.lamp, 90, 90) : [1, 1, 1];
  const key = step + "|" + lc.map(v => Math.round(v * 60)).join() + "|" + Math.round(st * 60);
  if (key !== steamCv.key) {                       // redrawn about 8 times a second: slow curls, in soft dotted steps
    steamCv.key = key;
    const m = mistMap(), a = steamCv.id.data, r = 246 * lc[0], g = 250 * lc[1], b = 250 * lc[2], ax = step % 256, ay = step % 256, bx = 255 - (step >> 1) % 256;
    for (let y = 0; y < h; y++) {
      const up = 1 - y / h, base = st * (.18 + .46 * up) - .03;            // thickest under the ceiling
      for (let x = 0; x < W; x++) {
        const n = m[((y + ay) & 255) * 256 + ((x + (ax >> 1)) & 255)] * .6 + m[(((y >> 1) + (ay >> 1)) & 255) * 256 + ((x + bx) & 255)] * .4;
        const near = Math.max(0, 1 - Math.hypot(x - 60, (y - 20) * .8) / 90) * .22 * st;       // it rolls over the top of the curtain
        const v = base + near + (n - .5) * 1.5 * st, q = Math.max(0, Math.min(7, Math.floor(v * 9 + DOTS[(y & 3) * 4 + (x & 3)] / 16)));
        const k = (y * W + x) * 4; a[k] = r; a[k + 1] = g; a[k + 2] = b; a[k + 3] = q * 27;
      }
    }
    steamCv.g.putImageData(steamCv.id, 0, 0);
  }
  ctx.drawImage(steamCv.c, 0, top);
}
function showerBack(now, LT) {            // behind her: the mirror fogs over
  if (!showerRoom() || SH.steam < .1) return;
  const lc = LT ? JuneLight.onHer("bathroom", LT.L, LT.lamp, 121, 76) : [1, 1, 1];
  ctx.fillStyle = `rgba(${[232, 240, 238].map((v, i) => Math.round(v * lc[i])).join()},${(.8 * Math.min(1, (SH.steam - .1) * 1.5)).toFixed(2)})`;
  ctx.fillRect(108, 57, 27, 39);
}
function showerFront(now, LT) {           // in front of her: the curtain, then the steam, then her humming (or the shut door)
  if (!showerRoom()) return;
  const shut = doorIsShut();
  if (shut) {
    ctx.drawImage(doorShutArt(), 0, 22);
    if (LT) { const c = JuneLight.onHer("bathroom", LT.L, 0, 90, 120); ctx.save(); ctx.globalCompositeOperation = "multiply"; rect(0, 22, W, BOT - 22, `rgb(${c.map(v => Math.round(255 * v)).join()})`); ctx.restore(); }
    if (SH.water) for (let i = 0; i < 9; i++) {                   // light and a little steam from under the door
      const k = ((now / 2600 + i * .37) % 1), x = 34 + (i * 53 % 112) + Math.round(3 * Math.sin(now / 500 + i * 2)), r = 2 + Math.round(k * 4);
      ctx.fillStyle = `rgba(246,250,250,${(.5 * (1 - k)).toFixed(2)})`; ctx.fillRect(x - r, 216 - Math.round(k * 26), r * 2, r); ctx.fillRect(x - r + 1, 215 - Math.round(k * 26), r * 2 - 2, r + 2);
    }
    if (SH.ph === "on") hits.push({ x: 0, y: 22, w: W, h: BOT - 22, fn: n => { SH.doorShut = false; SH.door = { t0: n, open: true }; } });
  } else {
    if (showerBusy()) {
      const w = CURT.w, c = curtain(w), y = CURT.top - 8, wall = roomArt(man.rooms.bathroom.bg, 0, 0);
      ctx.drawImage(wall.c, wall.x + 28, wall.y + 36, 28, 9, 0, 36, 28, 9);              // (the drawn-back curtain's own rings)
      ctx.drawImage(LT ? JuneLight.piece("bathroom", LT.L, LT.lamp, c, ["shower" + w, 0, 0, c.width, c.height], 0, y, false) : c, 0, y);
      hits.push({ x: 0, y: CURT.top, w, h: CURT.hem - CURT.top, fn: () => { if (!menu) showerMenu(); } });
    }
    drawSteam(now, LT);
  }
  for (const h of SH.hum) {
    const k = now - h.t0; if (k < 0) continue;
    if (h.note) note(Math.round(h.x + k * .012 + 2 * Math.sin(k / 260 + h.w)), Math.round(h.y - k * .012), k > h.life * .75 ? "#7fbcae" : "#2c7474");
    else { const x = 100, y = 104; box(x - 4, y - 4, textW(h.t) + 7, 14, "#fffaf0"); text(h.t, x, y - 1, "#2c7474"); if (!shut) rect(x - 7, y + 2, 3, 1, INK); }
  }
}
// ---- the door: white, four panels, a brass knob
const doorArts = {};
function paintDoor(g, x, y, w, h) {
  const put = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a, b, c, d); };
  put(x, y, w, h, CLOTH.ink); put(x + 1, y + 1, w - 2, h - 1, "#f4efe2"); put(x + 1, y + 1, 2, h - 1, "#fffdf6"); put(x + w - 4, y + 1, 3, h - 1, "#d9d0c2");
  const pw = Math.floor((w - 48) / 2), top = Math.round(h * .5), panel = (a, b, c, d) => { put(a, b, c, d, "#a89d90"); put(a + 1, b + 1, c - 1, d - 1, "#fffdf6"); put(a + 1, b + 1, c - 2, d - 2, "#ddd5c7"); put(a + 4, b + 4, c - 8, d - 8, "#f4efe2"); put(a + 4, b + 4, c - 8, 1, "#fffdf6"); put(a + 4, b + d - 5, c - 8, 1, "#c4baac"); };
  for (const a of [x + 18, x + w - 18 - pw]) { panel(a, y + 16, pw, top - 26); panel(a, y + top + 14, pw, h - top - 34); }
  const kx = x + w - 13, ky = y + top + 1;
  put(kx - 3, ky - 8, 7, 17, CLOTH.ink); put(kx - 2, ky - 7, 5, 15, "#c49a3c"); put(kx - 4, ky - 4, 9, 8, CLOTH.ink); put(kx - 3, ky - 3, 7, 6, "#e2bc58"); put(kx - 2, ky - 2, 2, 2, "#fff0b8"); put(kx - 3, ky + 2, 7, 1, "#a87c28");
}
function doorArt() {                // the door by itself, as big as the screen
  if (doorArts.full) return doorArts.full;
  const c = doorArts.full = document.createElement("canvas"); c.width = W; c.height = HGT; paintDoor(c.getContext("2d"), 0, 0, W, HGT); return c;
}
function doorShutArt() {           // seen from outside: the frame, the wall round it, the floorboards
  if (doorArts.shut) return doorArts.shut;
  const h = BOT - 22, c = doorArts.shut = document.createElement("canvas"); c.width = W; c.height = h; const g = c.getContext("2d"), put = (a, b, x, y, col) => { g.fillStyle = col; g.fillRect(a, b, x, y); };
  put(0, 0, W, h, "#e6d9c0"); for (let x = 4; x < W; x += 10) put(x, 0, 1, h - 18, "#dccdb1");
  put(0, h - 28, W, 10, "#f4efe2"); put(0, h - 29, W, 1, CLOTH.ink); put(0, h - 18, W, 18, "#b07c54"); put(0, h - 18, W, 1, CLOTH.ink); put(0, h - 11, W, 1, "#8f6040"); put(0, h - 4, W, 1, "#8f6040"); for (const [x, y] of [[40, -17], [128, -17], [84, -10], [160, -10], [20, -10]]) put(x, h + y, 1, 6, "#8f6040");
  put(15, 8, 150, h - 26, CLOTH.ink); put(16, 9, 148, h - 27, "#fffdf6"); put(23, 16, 134, h - 34, "#c4baac");
  paintDoor(g, 25, 18, 130, h - 38); put(25, h - 20, 130, 2, "#ffe9b0"); return c;
}
function drawDoor(now) {           // swinging: hinged on the left, its free edge nearer to you, so it's taller there
  const D = SH.door; if (!D) return;
  const k = now - D.t0; let u, a = 1;
  if (D.open) u = 1 - Math.min(1, k / DOOR.swing);
  else { u = Math.min(1, k / DOOR.swing); u = u * u; if (k > DOOR.swing + DOOR.hold) a = Math.max(0, 1 - (k - DOOR.swing - DOOR.hold) / DOOR.fade); }
  const c = doorArt(), w = Math.max(1, Math.round(W * u)), bump = u >= 1 && !D.open && k < DOOR.swing + 90 ? 1 : 0;          // a little thud
  ctx.save(); ctx.globalAlpha = a; if (D.open) { ctx.beginPath(); ctx.rect(0, 22, W, BOT - 22); ctx.clip(); }
  for (let x = 0; x < w; x++) { const f = x / w, hh = Math.round(HGT * (1 + (1 - u) * .45 * f)); ctx.drawImage(c, Math.min(W - 1, Math.floor(f * W)), 0, 1, HGT, x, Math.round((HGT - hh) / 2) + bump, 1, hh); }
  const LT = D.open ? lightNow(now) : null;          // (the same evening light it had while it was shut)
  if (LT) { const c = JuneLight.onHer("bathroom", LT.L, 0, 90, 120); ctx.globalCompositeOperation = "multiply"; rect(0, 0, w, HGT, `rgb(${c.map(v => Math.round(255 * v)).join()})`); ctx.globalCompositeOperation = "source-over"; }
  if (u < 1) { rect(0, 0, w, HGT, `rgba(40,28,34,${(.38 * (1 - u)).toFixed(2)})`); rect(w, 0, 3, HGT, "#d9d0c2"); rect(w + 3, 0, 1, HGT, INK); rect(w + 4, 0, 9, HGT, "rgba(40,28,34,.22)"); }
  ctx.restore(); hits = [{ x: 0, y: 0, w: W, h: HGT, fn: () => {} }];
}

