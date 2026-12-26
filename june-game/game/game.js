// June: Milestone 1 engine. One 180 x 320 canvas, scaled crisply to the phone.
"use strict";
{
const W = 180, HGT = 320, BOT = 235, BOX = 236;
const INK = "#46322c", CREAM = "#f8f0dc", PINK = "#d6486e";
const BTN = [["talk", "Talk", "#f0b0b8"], ["touch", "Touch", "#f7c8a0"], ["give", "Give", "#fae296"], ["act", "Interact", "#a8d6c4"]];
const SAVE_KEY = "june.save.v1";
const MIN = 60e3, HOUR = 3600e3;

const cv = document.getElementById("screen");
const ctx = cv.getContext("2d");
ctx.imageSmoothingEnabled = false;

let man, sheets = [], fontImg, fontCache = {};
let S;                       // the save
let vis = null;              // June as drawn in the current view
let dlg = { queue: [], cur: null, shown: 0, face: null, faceUntil: 0 };
let menu = null, hits = [], toast = null, fade = null, parts = [], fx = {};
let poseOverride = null, turnedUntil = 0, blinkAt = 0, blinkUntil = 0;
let lastFrame = 0, lastSave = 0;

// ---------------------------------------------------------------- save
function newSave(now) {
  return { v: 1, money: START.money, love: START.love, lastPay: now, lastSeen: now, shift: 9,
    view: "living_couch", outfitReq: null, called: null, awakeUntil: 0, fadeBed: null,
    uses: {}, firsts: {}, seen: {}, lines: {}, tier: 0, intro: false, mood: null, greeted: "", gifts: {}, debugOffset: 0,
    dayKey: "", dayGain: 0, dev: { pace: "real", overlay: false, unlimited: false }, fades: [],
    seed: Math.floor(Math.random() * 1e9), today: null };
}
function load(now) {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) { const o = Object.assign(newSave(now), s);
    if (s.seed === undefined) { o.seed = Math.floor(Math.random() * 1e9); o.lines = {}; }      // v4: old saves get their own shuffle too
    o.dev = Object.assign({ pace: "real", overlay: false }, s.dev); return o; } } catch (e) {}
  return null;
}
function save() {
  S.lastSeen = clock();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
const clock = () => Date.now() + (S ? S.debugOffset : 0);

// ---------------------------------------------------------------- June's time
function juneDate(now) { return new Date(now + S.shift * HOUR); }
function juneInfo(now) {
  const d = juneDate(now);
  return { d, dow: d.getDay(), min: d.getHours() * 60 + d.getMinutes(), dom: d.getDate() };
}
function fmtTime(d) {
  const h = d.getHours(), m = d.getMinutes();
  return `${"Sun Mon Tue Wed Thu Fri Sat".split(" ")[d.getDay()]} ${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
function scheduleFor(dow) { return dow === 6 ? SATURDAY : dow === 0 ? SUNDAY : WEEKDAY; }
function nextBlock(now) {                // epoch ms of the next outfit change in June's day
  const { min } = juneInfo(now);
  const next = OUTFIT_BLOCKS.find(b => b > min);
  const add = next !== undefined ? next - min : 24 * 60 - min + OUTFIT_BLOCKS[0];
  return now + add * MIN;
}

// where June is and what she's doing right now
function plan(now) {
  const { dow, min, dom } = juneInfo(now);
  let act = scheduleFor(dow).find(r => min >= r[0] && min < r[1])[2];
  let a = ACTIVITIES[act];
  let view = a.view, spot = a.spot, awake = a.awake !== false;
  let outfit = scheduledOutfit(dow, min, dom);
  if (S.outfitReq && now < S.outfitReq.until) outfit = S.outfitReq.oid;
  if (!awake && now < S.awakeUntil) { awake = true; spot = "bed"; }
  if (S.fadeBed && now < S.fadeBed.until) { act = "bedtime"; a = ACTIVITIES.bedtime; view = "bedroom_bed"; spot = "bed"; awake = true; }
  else if (S.called && now < S.called.until && awake) {
    act = "called"; a = { doing: "with you", face: "happy" }; view = S.called.view; spot = "stand";
  }
  if (S.rummy && now < S.rummy.until && awake && !(S.fadeBed && now < S.fadeBed.until)) {        // strip rummy on the couch
    act = "rummy"; a = ACTIVITIES.rummy; view = a.view; spot = a.spot; outfit = S.rummy.outfit;
  }
  const sp = spotOf(view, spot);
  if (sp.mattress !== undefined && (!OUTFITS[outfit].night || OUTFITS[outfit].lg)) outfit = scheduledOutfit(dow, H(23), dom);
  return { act, a, view, spot, awake, outfit, min, busy: !!a.busy && act !== "called" };
}
function spotOf(view, name) {
  const s = man.rooms[view].spots[name];
  if (s) return s;
  return { view: "front", pose: "stand_B", x: 90, feet: 226 };       // every view has a place to stand near you
}

// ---------------------------------------------------------------- love and money
function stageOf(love) { let s = STAGES[0]; for (const t of STAGES) if (love >= t.min) s = t; return s; }
function payUp(now) {
  if (now > S.lastPay) { S.money += (now - S.lastPay) / HOUR * PAY_PER_HOUR; S.lastPay = now; }
}
// love pacing: the first few points each day come easily, after that slowly (LOVE_* in data.js)
function paced(g, now) {
  if (g <= 0) return g;
  const { d } = juneInfo(now), key = d.toDateString();
  if (S.dayKey !== key) { S.dayKey = key; S.dayGain = 0; }
  const fast = S.dev && S.dev.pace === "fast";
  let e = g * LOVE_RATE * (1 - S.love / 250) * (fast ? 5 : 1);
  if (!fast && S.dayGain >= LOVE_DAILY_EASY) e *= LOVE_AFTER_EASY;
  S.dayGain += e;
  return e;
}
function addLove(g) {
  const before = stageOf(S.love);
  S.love = Math.max(0, Math.min(100, S.love + g));
  const after = stageOf(S.love);
  if (after.tier > S.tier) {
    S.tier = after.tier;
    showToast(`June is ${after.name.toLowerCase()}! New things to try.`, 4000);
  } else if (after !== before && after.min > before.min) showToast(`June feels ${after.name.toLowerCase()}.`, 3000);
}
function money(x) { return "$" + x.toFixed(2); }

// ---------------------------------------------------------------- assets
async function boot() {
  man = await (await fetch("assets/manifest.json")).json();
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  sheets = await Promise.all(man.sheets.map(n => img("assets/" + n)));
  fontImg = await img("assets/font.png");
  const now = Date.now();
  S = load(now) || newSave(now);
  arrive(clock());
  resize(); addEventListener("resize", resize);
  cv.addEventListener("pointerdown", onTap);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); else arrive(clock()); });
  setupSettings(); setupDev();
  document.getElementById("loading").remove();
  requestAnimationFrame(frame);
}

// on opening the game: pay, neglect, reunion
function arrive(now) {
  const away = now - S.lastSeen;
  const earned = (now - S.lastPay) / HOUR * PAY_PER_HOUR;
  payUp(now);
  if (away > 12 * HOUR) addLove(-Math.min(30, (away - 12 * HOUR) / (2 * HOUR)));
  if (away > 72 * HOUR) S.mood = { kind: "anxious", left: 4 };
  else if (away > 24 * HOUR) S.mood = { kind: "pouty", left: 3 };
  if (S.intro && earned >= 0.5 && away > 30 * MIN) showToast(`You earned ${money(earned)} while away.`, 3500);
  S.lastSeen = now;
  if (!S.intro) { INTRO.forEach(t => say(null, t, "")); S.intro = true; }   // the story first, then her hello
  vis = null; snapJune(now);
  save();
}

// ---------------------------------------------------------------- drawing helpers
function blit(r, x, y) { ctx.drawImage(sheets[r[0]], r[1], r[2], r[3], r[4], x, y, r[3], r[4]); }
function fontFor(color) {
  if (!fontCache[color]) {
    const c = document.createElement("canvas"); c.width = fontImg.width; c.height = fontImg.height;
    const g = c.getContext("2d"); g.drawImage(fontImg, 0, 0);
    g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    fontCache[color] = c;
  }
  return fontCache[color];
}
const ADV = 6;
function textW(s) { return s.length * ADV; }
function text(s, x, y, color = INK) {
  const f = fontFor(color), cell = man.font.cell;
  for (const ch of s) {
    const g = man.font.glyphs[ch] || man.font.glyphs["?"];
    if (ch !== " ") ctx.drawImage(f, g[0] * cell + 2, 0, 6, cell, x, y - man.font.top, 6, cell);
    x += ADV;
  }
}
function wrap(s, w) {
  const out = []; let line = "";
  for (const word of s.split(" ")) {
    const t = line ? line + " " + word : word;
    if (textW(t) > w && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function box(x, y, w, h, fill, line = INK) {
  rect(x + 1, y, w - 2, h, line); rect(x, y + 1, w, h - 2, line);
  rect(x + 1, y + 1, w - 2, h - 2, fill);
}
const HEART = ["01100110", "11111111", "11111111", "01111110", "00111100", "00011000"];
const NOTE = ["0011", "0011", "0010", "0010", "1110", "1110"];
function note(x, y, c) { for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) if (NOTE[r][q] === "1") rect(x + q, y + r, 1, 1, c); }
function spark(x, y, c) { rect(x, y - 1, 1, 3, c); rect(x - 1, y, 3, 1, c); }
function heart(x, y, c, half = false) {
  for (let r = 0; r < HEART.length; r++) for (let q = 0; q < 8; q++)
    if (HEART[r][q] === "1") rect(x + q, y + r, 1, 1, half && q >= 4 ? "#e8d6c8" : c);
}

// ---------------------------------------------------------------- June on screen
function spriteKey(outfit, dir, pose) { return `${outfit}|${dir}|${pose}`; }
function snapJune(now) {
  const p = plan(now);
  if (now < (S.awayUntil || 0)) { vis = null; return; }      // v4: she stepped out (freshening up); she walks back in later
  vis = p.view === S.view ? { view: p.view, spot: p.spot, outfit: p.outfit, act: p.act, mode: "idle" } : null;
  if (vis) greet(p);
}
function greet(p) {
  const key = p.act + "|" + juneInfo(clock()).dom;
  if (S.greeted === key || dlg.cur || dlg.queue.length) return;
  S.greeted = key;
  if (S.mood && p.awake) { sayAll(steps(pickFrom("reunion_" + S.mood.kind, REUNION[S.mood.kind], ctxFor(clock())))); return; }
  if (tryInitiate(p)) return;
  const g = p.awake && GREET[p.act];
  if (g) sayAll(steps(pickFrom("greet_" + p.act, g, ctxFor(clock()))));
}
// she makes the first move (Head over heels): now and then, when you come to her, she asks first.
// "Let her lead you away" then shows in Interact for INITIATE.minutes.
function tryInitiate(p) {
  const now = clock();
  if (!p.awake || p.busy || stageOf(S.love).tier < 3 || ["asleep", "sunday", "breakfast"].includes(p.act)) return false;
  if (S.lastInvite && now - S.lastInvite < INITIATE.gapH * HOUR) return false;
  if (!(S.dev && S.dev.unlimited) && fadeBlocked(now)) return false;
  if (Math.random() >= (S.dev && S.dev.forceInvite ? 1 : INITIATE.chance)) return false;
  S.lastInvite = now; S.invite = { until: now + INITIATE.minutes * MIN };
  sayAll(steps(pickFrom("initiate", INITIATE.lines))); save();
  return true;
}
function ctxFor(now) {
  const p = plan(now), sp = spotOf(p.view, p.spot);
  const here = !!vis && vis.mode === "idle" && vis.view === S.view;
  return { act: p.act, awake: p.awake, busy: p.busy, view: p.view, room: man.rooms[p.view].room,
    sitting: /^(sit|sew)/.test(sp.pose) && here, inBed: sp.mattress !== undefined,
    back: sp.view === "back" && now >= turnedUntil, here, min: p.min, tier: stageOf(S.love).tier,
    missed: !!S.mood, outfit: p.outfit, night: p.min >= H(20) || p.min < H(6, 30),
    lgOwned: lgState().owned.length, lgGarters: lgState().garters.length, lgWearing: lgState().wearing, seen: S.seen, invite: !!(S.invite && now < S.invite.until), kissWoke: !!(S.kissWoke && now < S.kissWoke),
    ...dressCtx(p.outfit, p.act, now) };
}
// v4 (person, 12 Dec): what a line may take for granted. See CONTEXT_RULES in data.js.
function dressCtx(oid, act, now) {
  const o = OUTFITS[oid] || {}, L = lgState(), { min, dow } = juneInfo(now);
  const day = !o.night && !o.lg, cooking = COOKING.includes(act);
  const tod = min < H(5) ? "night" : min < H(11) ? "morning" : min < H(14) ? "midday" : min < H(17) ? "afternoon" : min < H(21) ? "evening" : "night";
  const nx = scheduleFor(dow).find(r => r[0] > min);
  return { dayDress: day, nightwear: !!o.night && !o.lg, lgOut: !!o.lg, lgOnly: oid === "lingerie", chemise: oid === "chemise", robe: oid === "robe",
    sunday: oid.startsWith("sunday"), apron: oid === "housedress" || (day && cooking), skirt: day || oid === "nightgown",
    shoes: day, slippers: !!o.night && !o.lg, bare: !!o.lg, stockings: !!L.garter, set: L.wearing, cooking, tod, dow,
    next: nx ? nx[2] : "asleep", today: todayLog(now).ev };
}
// her day so far (resets at 4 AM, her time): gifts, scenes, games... used by TODAY lines and CONTEXT_RULES
function todayLog(now) {
  const k = dayOf(now);
  if (!S.today || S.today.key !== k) S.today = { key: k, ev: {}, said: {} };
  return S.today;
}
function logToday(ev, val = 1) { const t = todayLog(clock()); t.ev[ev] = val === 1 ? (t.ev[ev] || 0) + 1 : val; }
function lineText(line) { return steps(line).map(b => b[1]).join(" "); }
function fits(line, c) {
  if (!c) return true;
  const t = lineText(line);
  return CONTEXT_RULES.every(r => !r.re.test(t) || r.ok(c));
}
const fitting = (pool, c) => { const f = pool.filter(([, l]) => fits(l, c)); return f.length ? f : pool; };

// her solo dance: a swing step rocking side to side, then a twirl
const DANCE_STEPS = ["dance_A", "dance_A2", "dance_A", "dance_A2", "dance_A", "dance_A2", "dance_B", "dance_B"];
function juneDraw(now) {
  // returns {key, x, y, sprite, face, front overlay} for the frame
  if (!vis) return null;
  const p = plan(now);
  const sp = vis.mode === "idle" ? spotOf(vis.view, vis.spot) : null;
  let dir, pose, x, feet, placed = false;
  if (vis.mode === "in" || vis.mode === "out") {
    const fr = Math.floor(now / 170) % 4 + 1;
    dir = vis.mode === "in" ? "back" : "front"; pose = "walk_" + fr; x = vis.x; feet = vis.feet;
  } else {
    dir = sp.view; pose = sp.pose; x = sp.x; feet = sp.feet;
    const a = ACTIVITIES[vis.act];
    if (a && a.anim && dir === "back" && p.awake) pose = a.anim[Math.floor(now / 420) % a.anim.length];
    if (dir === "back" && now < turnedUntil) { dir = "front"; pose = "stand_B"; }
    const upright = sp.mattress === undefined && !/^(sit|sew)/.test(sp.pose);
    if (upright && now < (fx.dance || 0)) { dir = "front"; pose = DANCE_STEPS[Math.floor(now / 430) % DANCE_STEPS.length]; }
    if (poseOverride && now < poseOverride.until && (upright || poseOverride.force)) {
      dir = poseOverride.dir || "front"; pose = poseOverride.pose;
      if (poseOverride.frames) {
        const i = Math.floor((now - poseOverride.t0) / poseOverride.step);
        pose = poseOverride.frames[poseOverride.loop ? i % poseOverride.frames.length : Math.min(poseOverride.frames.length - 1, i)];
      }
      if (poseOverride.x !== undefined) { x = poseOverride.x; feet = poseOverride.feet; placed = true; }
    }
  }
  const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;     // chemise/robe = lingerie + patches
  let key = spriteKey(so, dir, pose);
  if (!man.sprites[key]) key = man.sprites[spriteKey(so, dir, "stand_B")] ? spriteKey(so, dir, "stand_B") : spriteKey("nightgown", dir, pose);
  let rl = null;                       // strip rummy: her cards-in-hand sprite for what she has taken off
  if (vis.mode === "idle" && vis.act === "rummy" && S.rummy && dir === "front" && man.rummy) {
    rl = rummyLook(); if (man.sprites[rl.key]) key = rl.key; else rl = null;
  }
  const s = man.sprites[key];
  let tx, ty;
  if (sp && sp.mattress !== undefined && !placed) { tx = sp.x - 2; ty = sp.mattress - man.mattress_row; }
  else { tx = Math.floor(x - Math.floor(s.size[0] / 2)); ty = feet - s.feet; }
  // little motions: hop, bounce, shake, sway, dance
  let ox = 0, oy = 0, k;
  if ((k = now - (fx.hop || -1e9)) < 450) oy -= Math.round(7 * Math.sin(Math.PI * k / 450));
  if ((k = now - (fx.bounce || -1e9)) < 700) oy -= Math.round(3 * Math.abs(Math.sin(Math.PI * k / 350)));
  if ((k = now - (fx.shake || -1e9)) < 450) ox += Math.floor(k / 60) % 2 ? 1 : -1;
  if (now < (fx.sway || 0)) ox += Math.round(2 * Math.sin(now / 300));
  if (now < (fx.dance || 0)) { ox += Math.round(2 * Math.sin(now * Math.PI / 860)); oy -= Math.round(1.5 * Math.abs(Math.sin(now * Math.PI / 430))); }
  if (vis.mode === "idle" && sp && sp.mattress !== undefined && !placed) ox = 0;
  tx += ox; ty += oy;
  // the face
  let face = null;
  if (s.overlay && dir === "front") {
    if (now < dlg.faceUntil && dlg.face) face = dlg.face;
    else if (poseOverride && now < poseOverride.until && (pose === poseOverride.pose || (poseOverride.frames || []).includes(pose)) && poseOverride.pose !== "stand_A") face = s.face;
    else if (S.mood && p.awake) face = S.mood.kind;
    else if (vis.mode === "idle" && ACTIVITIES[vis.act] && ACTIVITIES[vis.act].face) face = ACTIVITIES[vis.act].face;
    else if (vis.act === "called") face = "happy";
    else face = s.face;
    if (face === "neutral" && now < blinkUntil) face = "blink";
  }
  if (vis.mussed && /walk_/.test(pose)) { if (face) face = man.faces.glow ? "glow" : face; }    // v4: still flushed and mussed as she walks off
  const pats = rl ? rl.pats : lgPatches(vis.outfit, key);
  if (vis.mussed && man.lg[key + "|mussed"]) pats.push(man.lg[key + "|mussed"]);
  if (wearsBracelet(now) && man.lg[key + "|br"]) pats.push(man.lg[key + "|br"]);
  return { s, tx, ty, face, sp, feet: feet + oy, front: vis.mode === "idle" && sp && sp.front, lg: pats };
}

function updateJune(now, dt) {
  const p = plan(now);
  if (!vis) {
    if (now < (S.awayUntil || 0)) return;          // she's off freshening up
    if (p.view === S.view) {                      // she walks in from under the dialogue box
      const t = spotOf(p.view, p.spot);
      const stand = t.mattress !== undefined ? spotOf("bedroom_bed", "stand") : t;
      vis = { view: p.view, spot: p.spot, outfit: p.outfit, act: p.act, mode: "in", x: stand.x, feet: BOT + 150, target: stand.feet };
    }
    return;
  }
  if (vis.mode === "in") {
    vis.feet -= dt * 0.045;
    if (vis.feet <= vis.target) {
      const done = pendingArrive; pendingArrive = null;
      vis.mode = "idle"; vis.spot = p.spot; vis.act = p.act; vis.outfit = p.outfit;
      if (done) done(now); else greet(p);
    }
    return;
  }
  if (vis.mode === "out") {
    vis.feet += dt * 0.05;
    if (vis.feet > BOT + 170) { const after = vis.after; vis = null; if (after) after(now); }
    return;
  }
  // idle: has her plan moved on?
  if (p.view !== vis.view) {
    poseOverride = null; fx = {};
    const sp = spotOf(vis.view, vis.spot);
    const start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
    vis = { view: vis.view, outfit: vis.outfit, mode: "out", x: start.x, feet: Math.max(start.feet, 200) };
    return;
  }
  if (p.spot !== vis.spot || p.act !== vis.act) { vis.spot = p.spot; vis.act = p.act; greet(p); }
  vis.outfit = p.outfit;
}

// ---------------------------------------------------------------- dialogue
// a step is [face, text, fx, who]; fx is a space-separated list (see FX in nextLine)
// 8 Dec: {under} = what she has on underneath (her set, or her everyday things; plus stockings), capitalised to start a sentence
function underWord() {
  const L = lgState(), set = L.wearing && LINGERIE.sets[L.wearing];
  let w = set ? "the " + set.short + " set you bought me" : "my plain pink cottons";
  if (L.garter && LINGERIE.garters[L.garter]) w += " and my " + LINGERIE.garters[L.garter].short;
  return w;
}
function fillUnder(t) {
  if (!t.includes("{under}")) return t;
  const w = underWord();
  return t.replace(/(^|[.!?] |\.\.\.)\{under\}/g, (m, p) => p + w[0].toUpperCase() + w.slice(1)).replace(/\{under\}/g, w);
}
function say(face, t, who = "June", fxs = "") {
  t = fillTokens(fillUnder(t));
  boxed(t.replace(/\{dress\}/g, vis && OUTFITS[vis.outfit].word ? OUTFITS[vis.outfit].word : vis && OUTFITS[vis.outfit].night ? "nightie" : "dress").replace(/\{Flowers\}/g, FLOWER_KINDS[S.flowerKind || "roses"].name).replace(/\{flowers\}/g, FLOWER_KINDS[S.flowerKind || "roses"].name.toLowerCase()), who)
    .forEach((part, i) => dlg.queue.push({ face, t: part, who, fx: i ? "" : fxs }));
}
// v4 (person, 12 Dec): a beat that would run past its box is split at sentence ends (then at word breaks) into
// more taps. With a name on top the box holds 4 lines, narration 5. Narration keeps its brackets on each part.
const BOX_W = 166, ABBR = /\b(Mrs|Mr|Dr|St)\. /g;
function boxed(t, who) {
  const per = who ? 4 : 5;
  if (wrap(t, BOX_W).length <= per) return [t];
  const paren = /^\(.*\)$/.test(t);
  let body = paren ? t.slice(1, -1) : t;
  body = body.replace(ABBR, "$1\u0001");
  const sents = body.match(/[.!?]*[^.!?]+(?:[.!?]+['"\u0001]*|$)\s*/g) || [body];
  const wrapP = x => (paren ? "(" + x.trim() + ")" : x.trim()).replace(/\u0001/g, ". ");
  const out = []; let cur = "";
  const fitsBox = x => wrap(wrapP(x), BOX_W).length <= per;
  for (const s of sents) {
    if (fitsBox(cur + s)) { cur += s; continue; }
    if (cur) { out.push(wrapP(cur)); cur = ""; }
    if (fitsBox(s)) { cur = s; continue; }
    let line = "";                                   // one very long sentence: break between words
    for (const w of s.split(" ")) { if (fitsBox(line + w + " ")) line += w + " "; else { out.push(wrapP(line)); line = w + " "; } }
    cur = line;
  }
  if (cur.trim()) out.push(wrapP(cur));
  return out.filter(x => x.replace(/[()]/g, "").trim());
}
// v4: {tod} this morning / this afternoon..., {task} what she was busy with, {next} what's next in her day
function fillTokens(t) {
  if (!t.includes("{")) return t;
  const c = dressCtx(vis ? vis.outfit : plan(clock()).outfit, plan(clock()).act, clock());
  return t.replace(/\{tod\}/g, TOD_WORDS[c.tod]).replace(/\{task\}/g, (ACTIVITIES[plan(clock()).act] || {}).task || "the housework")
          .replace(/\{next\}/g, (ACTIVITIES[c.next] || {}).task || "supper");
}
function sayAll(steps) { for (const st of steps) say(st[0], st[1], st[3] === undefined ? "June" : st[3], st[2] || ""); }
function steps(line) { return Array.isArray(line[0]) ? line.map(x => x.slice()) : [line.slice()]; }
function nextLine(now) {
  if (dlg.cur && dlg.cur.fade && !fade) startFade(now);
  dlg.cur = dlg.queue.shift() || null; dlg.shown = 0; dlg.page = 0; dlg.doneAt = 0;
  if (!dlg.cur) return;
  if (dlg.cur.face) { dlg.face = dlg.cur.face; dlg.faceUntil = now + 6000; }
  const fxs = (dlg.cur.fx || "").split(" ").filter(Boolean);
  for (const f of fxs) runFx(f, now);
  // a little life on her own: a gasp when she's surprised, arms crossed or a stamp when she pouts
  const posed = fxs.some(f => POSE_FX[f.replace(/\d+$/, "")] || ["back", "dance", "tsway", "hem"].includes(f));
  if (!posed && dlg.cur.who === "June") {
    if (dlg.cur.face === "surprised" && Math.random() < 0.6) runFx("gasp", now);
    else if (dlg.cur.face === "pouty" && Math.random() < 0.5) runFx("pout", now);
  }
}
// pose fx: a name, or a list to pick from at random. flowers_* get the bouquet he brought (S.flowerKind)
const POSE_FX = { kiss: "kiss_A", model: "model_A", hips: "model_B", standA: "stand_A", standB: "stand_B",
  hug: "hug_A", jump: "jump_B", gasp: ["gasp_A", "gasp_B"], mouth: "gasp_A", chest: "gasp_B",
  pout: ["pout_A", "pout_B"], cross: "pout_A", stamp: "pout_B",
  flowers: ["flowers_A", "flowers_B"], bouquet: "flowers_A", smell: "flowers_B", choc: ["gift_A", "gift_B"], chocbox: "gift_B",
  slip: "undress_1", strap: "strap_A", undressA: "undress_A", undressB: "undress_B", undress: ["undress_A", "undress_B"] };
const POSE_HOLD = { jump: 900, gasp: 2600, mouth: 2600, chest: 2600, stamp: 2600,
  slip: 30000, strap: 12000, undressA: 30000, undressB: 30000, undress: 30000 };
// fade-scene lead-ups (approved art 8 Dec): she bends over the counter / table and her skirt goes up;
// she kneels and ties her hair up. These hold (keep) until the fade, and nothing else may replace them.
const BEND_AT = { kitchen_sink: [95, 186], kitchen_stove: [112, 186], dining: [112, 207] };
const SCENE_FX = { bend: "", hike: "_up", kneel: "kneel_A", tie: "tie_A", wakeopen: "bed_B_open", perch: "sit_A", part: "counter_part", aftera: "after_A" };
// 8 Dec: sitting on the counter (front view). x per kitchen view; COUNTER_TY = the sprite's top row in the room, the
// same for both poses (her body sits at the same sprite rows), so her seat rests on the counter's front edge (row 124)
const COUNTER_AT = { kitchen_sink: 95, kitchen_stove: 100 }, COUNTER_TY = 25;
function sceneFx(name, now) {
  if (!vis || vis.mode !== "idle") return;
  if (name === "wakeopen") {          // in bed: her mouth opens wide over three frames, then holds till the fade
    const frames = [1, 2, 3].map(i => "bed_B_open" + i);
    if (!man.sprites[spriteKey(OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit, "front", frames[0])]) return;
    turnedUntil = 0; fx.dance = 0;
    poseOverride = { pose: frames[0], frames, t0: now, step: 700, dir: "front", force: true, keep: true, until: now + 10 * MIN };
    return;
  }
  let pose, dir = "front", x, feet;
  if (name === "perch" || name === "part") {
    if (COUNTER_AT[vis.view] === undefined) return;
    const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
    const sp = man.sprites[spriteKey(so, "front", SCENE_FX[name])]; if (!sp) return;
    turnedUntil = 0; fx.dance = 0; fx.sway = 0;
    poseOverride = { pose: SCENE_FX[name], dir, x: COUNTER_AT[vis.view], feet: COUNTER_TY + sp.feet, force: true, keep: true, noShadow: true, until: now + 10 * MIN };
    return;
  }
  if (name === "bend" || name === "hike") {
    const at = BEND_AT[vis.view]; if (!at) return;
    pose = (vis.view === "dining" ? "bend_table" : "bend_counter") + SCENE_FX[name]; dir = "back"; [x, feet] = at;
  } else {
    const st = spotOf(vis.view, "stand"); pose = SCENE_FX[name]; x = st.x; feet = st.feet;
  }
  const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;       // v4: lingerie outfits have these too
  if (!man.sprites[spriteKey(so, dir, pose)]) return;
  turnedUntil = 0; fx.dance = 0;
  if (name === "aftera") { S.afterLook = "after_A"; poseOverride = { pose, dir, x, feet, force: true, keep: true, until: now + 30 * MIN }; return; }
  poseOverride = { pose, dir, x, feet, force: true, keep: true, until: now + 10 * MIN };
}
const held = now => poseOverride && poseOverride.keep && now < poseOverride.until;
// tease dance (8 Dec): tsway = hands behind her head, hips rocking (two frames, looped, with a side-to-side sway);
// hem = she draws the side of her skirt up her thigh (day dresses), else hands on hips
function teaseFx(name, now) {
  if (!vis || vis.mode !== "idle") return;
  const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
  turnRound(now, null); fx.dance = 0;
  if (name === "tsway") {
    const frames = ["tease_sway", "tease_sway2"];
    if (!man.sprites[spriteKey(so, "front", frames[0])]) { runFx("dance", now); return; }
    poseOverride = { pose: frames[0], frames, loop: true, t0: now, step: 650, until: now + 9000 };
    fx.sway = 0;                       // v2: the frames carry the hip sway themselves (her feet stay planted)
  } else {
    fx.sway = 0;
    poseOverride = { pose: man.sprites[spriteKey(so, "front", "tease_hem_A")] ? "tease_hem_A" : "model_B", until: now + 9000 };
  }
}
function runFx(f, now) {
  const m = f.match(/^([a-z]+)(\d*)$/i); if (!m) return;
  const name = m[1], n = +(m[2] || 3);
  if (SCENE_FX[name] !== undefined) { sceneFx(name, now); return; }
  if (name === "freshen") { freshenUp(now); return; }
  if (name === "strip" || name === "bare" || name === "rummyend") { rummyFx(name, now); return; }
  if (name === "tsway" || name === "hem") { if (!held(now)) teaseFx(name, now); return; }
  if (held(now) && (POSE_FX[name] || name === "back" || name === "turn" || name === "dance")) return;   // a lead-up pose holds
  if (POSE_FX[name]) {
    let pose = POSE_FX[name]; if (Array.isArray(pose)) pose = rnd(pose);
    if (pose.startsWith("flowers_")) pose += "_" + (S.flowerKind || "roses");
    turnRound(now, null); fx.dance = 0; poseOverride = { pose, until: now + (POSE_HOLD[name] || 4000) };
    if (name === "jump") fx.hop = now;
  }
  else if (name === "back") { turnedUntil = 0; poseOverride = { pose: "stand_A", dir: "back", until: now + 6000 }; }
  else if (name === "turn") turnRound(now, null);
  else if (name === "hop" || name === "bounce" || name === "shake") fx[name] = now;
  else if (name === "sway") fx.sway = now + 5000;
  else if (name === "dance") { turnRound(now, null); poseOverride = null; fx.dance = now + 8000; burst("note", 7, now, 900); }
  else if (name === "hearts") burst("heart", n, now, 180);
  else if (name === "notes") burst("note", n, now, 400);
  else if (name === "sparkle") burst("spark", n + 3, now, 90);
  else if (name === "bang") burst("bang", 1, now, 0);
  else if (name === "dots") burst("dots", 1, now, 0);
  else if (name === "zzz") burst("z", n, now, 600);
  else if (name === "fade") dlg.cur.fade = true;
}
// ---------------------------------------------------------------- lines that don't repeat (a shuffle bag)
// Every action remembers which of its lines she has already said (S.lines, kept in the save).
// She picks at random from the ones she hasn't said yet. Once a set is used up it starts over
// in a fresh random order, and never opens with the line she just said.
// Lines for her stage = the list for the highest stage <= hers plus the one below it.
function poolOf(t, tier, pre = "") {
  if (!t) return [];
  if (Array.isArray(t)) return t.map((l, i) => [pre + i, l]);
  const all = Object.keys(t).map(Number).sort((x, y) => y - x);
  let ks = all.filter(k => k <= tier).slice(0, 2);
  if (!ks.length) ks = [all[all.length - 1]];
  return ks.flatMap(k => t[k].map((l, i) => [pre + k + "." + i, l]));
}
let bagInfo = "";
function bagOf(id) { S.lines = S.lines || {}; return S.lines[id] || (S.lines[id] = { u: [], l: "" }); }
function fresh(id, pool) { const b = bagOf(id); return pool.filter(([k]) => !b.u.includes(k)); }
function drawLine(id, pool, resetAll = false) {
  const b = bagOf(id);
  let left = fresh(id, pool);
  if (!left.length) {                    // all used: start over, but not with the line she just said
    const mine = new Set(pool.map(x => x[0]));
    b.u = resetAll ? [] : b.u.filter(k => !mine.has(k)); b.n = (b.n || 0) + 1;
    left = pool.length > 1 ? pool.filter(([k]) => k !== b.l) : pool;
  }
  // v4 (person, 12 Dec): each new game shuffles every list into its own order (S.seed); after a full round the
  // order reshuffles (b.n). Within that order she says the first line that fits right now (pools come pre-filtered).
  if (!left.length) left = pool;
  b.n = b.n || 0;
  const rank = k => hash32(S.seed + "|" + id + "|" + k + "|" + b.n);
  const [k, line] = left.reduce((m, x) => rank(x[0]) < rank(m[0]) ? x : m);
  b.u.push(k); b.l = k;
  bagInfo = `${id} ${pool.length - left.length + 1}/${pool.length}`;
  return line;
}
const pickFrom = (id, arr, c) => drawLine("@" + id, fitting(poolOf(arr, 0), c));
function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const rnd = arr => arr[Math.floor(Math.random() * arr.length)];
function situations(c, a) {
  const out = [];
  if (a && a.sits) for (const [k, f] of Object.entries(a.sits)) if (f(c)) out.push(k);
  if (c.busy) out.push("busy");
  if (c.sitting) out.push("sitting");
  if (c.inBed) out.push("bed");
  if (c.back) out.push("back");
  if (c.min >= H(20) || c.min < H(5)) out.push("night");
  if (c.min >= H(5) && c.min < H(11)) out.push("morning");
  if (c.min >= H(13) && c.min < H(17)) out.push("afternoon");
  if (c.min >= H(17) && c.min < H(21)) out.push("evening");
  if (c.lgOut) out.push("lg");                  // v4: just her lingerie / chemise / robe
  if (c.sunday) out.push("sunday");
  if (c.cooking) out.push("cooking");
  if (S.mood) out.push(S.mood.kind);
  return out;
}

// ---------------------------------------------------------------- actions
// first: a scene that plays once, or {stage: scene} so a new stage brings its own first time
function firstScene(a, tier, c) {
  if (!a.first) return null;
  const f = Array.isArray(a.first) ? { [a.tier]: a.first } : a.first;
  for (const k of Object.keys(f).map(Number).sort((x, y) => x - y)) {
    if (k > tier) break;
    const key = k === a.tier ? a.id : a.id + ":" + k;
    if (!S.firsts[key]) {
      S.firsts[key] = 1;
      // v4.1 (person, 12 Dec): a new game picks its own version of each first time (S.seed), one that suits the moment
      const vs = [f[k]].concat(k === a.tier && typeof FIRST_ALT !== "undefined" && FIRST_ALT[a.id] || []);
      const order = vs.map((v, i) => [hash32(S.seed + "|first|" + key + "|" + i), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
      return order.find(v => fits(v, c)) || order[0];
    }
  }
  return null;
}
const keepsBack = (a, c) => typeof a.keepBack === "function" ? a.keepBack(c) : !!a.keepBack;
function available(b, c) {
  return ACTIONS.filter(a => a.b === b && a.tier <= c.tier && (c.here || a.call) && a.when(c));
}
function doAction(a, now) {
  const c = ctxFor(now);
  menu = null;
  if (a.menu === "outfits") { openOutfits(c); return; }
  if (a.menu === "lingerie") { openLingerieShop(c); return; }
  if (a.menu === "wear") { openWearMenu(c); return; }
  if (a.menu === "slip") { openSlipMenu(c); return; }
  if (a.cost) {
    if (S.money < a.cost) { say(null, `You need ${money(a.cost)}. You have ${money(S.money)}.`, ""); return; }
    S.money -= a.cost; S.gifts[a.id] = (S.gifts[a.id] || 0) + 1;
  }
  S.seen[a.id] = 1;
  if (a.logs) logToday(a.logs);
  dlg.queue = []; dlg.cur = null;
  // fade-to-black scenes: at most FADE_LIMIT.perDay a day (her day), at least FADE_LIMIT.gapH hours apart
  if (a.fade && !(S.dev && S.dev.unlimited)) {
    const why = fadeBlocked(now);
    if (why) { turnRound(now, a); sayAll(steps(pickFrom("fade_" + why, FADE_LIMIT[why]))); addLove(paced(0.5, now)); save(); return; }
  }
  if (a.id === "flowers") S.flowerKind = pickFrom("flowerkind", Object.keys(FLOWER_KINDS));
  if (a.busyNo && c.busy && Math.random() < 0.3) {
    turnRound(now, a); sayAll(steps(pickFrom("notnow", NOT_NOW))); addLove(paced(0.5, now)); save(); return;
  }
  const uses = (S.uses[a.id] || []).filter(t => now - t < 4 * HOUR);
  let g = a.love * Math.pow(0.5, uses.length);
  if (a.gift) g *= 1.5 - S.love / 100;                 // gifts count most when she's low
  uses.push(now); S.uses[a.id] = uses;
  if (S.mood && --S.mood.left <= 0) S.mood = null;
  // which line: the first-time scene, a line for this situation, or her usual lines for her stage
  let line = firstScene(a, c.tier, c);
  const sit = situations(c, a).filter(k => a.situ && a.situ[k]);
  const only = sit.find(k => (a.only || []).includes(k));          // situations that always use their own lines
  if (line) {}
  else if (only) line = drawLine(a.id, fitting(poolOf(a.situ[only], c.tier, only + ":"), c));
  else {
    const ok = pool => pool.filter(([, l]) => fits(l, c));
    const soft = ok(sit.flatMap(k => poolOf(a.situ[k], c.tier, k + ":")));
    const again = uses.length > 2 ? ok(poolOf(a.again, c.tier, "again:")) : [];
    const fa = fresh(a.id, again), fs = fresh(a.id, soft);
    if (fa.length && Math.random() < 0.5) line = drawLine(a.id, fa);           // she notices you repeating
    else if (fs.length && Math.random() < (a.situP ?? 0.6)) line = drawLine(a.id, fs);
    else line = drawLine(a.id, fitting(poolOf(a.lines, c.tier), c), true);
  }
  const st = steps(line);
  contextBeats(a, c, st, now);
  const extra = [only && a.situFx ? a.situFx[only] : a.fx, a.pose && Object.keys(POSE_FX).find(k => POSE_FX[k] === a.pose), a.hearts && "hearts" + a.hearts].filter(Boolean).join(" ");
  if (extra) st[0][2] = ((st[0][2] || "") + " " + extra).trim();
  if (a.call || a.goto) S.fadeBed = null;             // calling her always gets her up and moving
  if (a.rummy) { startRummy(now, st); addLove(paced(g, now)); save(); return; }
  if (a.tease && c.tier >= 3 && ((S.dev && S.dev.unlimited) || !fadeBlocked(now)) && Math.random() < TEASE.bedChance) {
    st.push(...steps(pickFrom("tease_bed", TEASE.toBed)));            // she leads you to bed: fade (daily limit applies)
    S.fadeStay = false;
    const last = st[st.length - 1]; last[2] = ((last[2] || "") + " fade").trim();
  }
  if (a.call) { S.called = { view: S.view, until: now + 20 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 20 * MIN); sayAll(st); addLove(paced(g, now)); save(); return; }
  if (a.goto) { S.called = { view: a.goto, until: now + 30 * MIN }; }
  if (a.wake) { S.awakeUntil = now + 15 * MIN; }
  if (a.kissWake) S.kissWoke = now + 15 * MIN;
  if (a.clears) S[a.clears] = null;
  if (a.fade) S.fadeStay = typeof a.fadeStay === "function" ? a.fadeStay(c) : !!a.fadeStay;   // stays in this room afterwards
  if (a.fade && a.lead) {          // the lead-up plays out before the fade
    const lead = typeof a.lead === "function" ? a.lead(c) : a.lead;
    if (lead) st.push(...steps(pickFrom("lead_" + a.id + (typeof a.lead === "function" ? "_" + lead.length : ""), lead, c)));   // a bag per lead list
  }
  if (a.fade) { const last = st[st.length - 1]; last[2] = ((last[2] || "") + " fade").trim(); logToday("fade"); logToday("fade_" + a.id); }
  if (a.gift) { logToday("gift_" + a.id); S.giftAt = S.giftAt || {}; S.giftAt[a.id] = now; if (a.id === "flowers") S.vaseKind = S.flowerKind; }
  if (keepsBack(a, c)) turnedUntil = 0; else turnRound(now, a, c);
  sayAll(st);
  addLove(paced(g, now));
  save();
}
// v4 (person, 12 Dec): beats that tie a line to what she's doing and to her day:
//  SETDOWN: she puts down what she was busy with first (touches, gifts, activities while she's busy);
//  FADE_PREP: before a fade-to-black she always sees to the stove / her sewing / the sink;
//  TODAY_LINES: now and then she brings up something from earlier today (once per thing per day);
//  DAY_RECAP: "Ask about her day" opens with what actually happened today.
function contextBeats(a, c, st, now) {
  const N = "";
  const t = todayLog(now);
  if (a.fade && FADE_PREP[c.act]) st.unshift(...steps(pickFrom("prep_" + c.act, FADE_PREP[c.act], c)));
  else if (!a.fade && ["touch", "give", "act"].includes(a.b) && c.busy && SETDOWN[c.act] && Math.random() < 0.55 && !a.keepBack)
    st.unshift(...steps(pickFrom("setdown_" + c.act, SETDOWN[c.act], c)));
  if (a.id === "day" && !t.said.recap) {
    const evs = Object.keys(t.ev).filter(k => DAY_RECAP[k]);
    if (evs.length) { t.said.recap = 1; const k = rnd(evs); st.unshift(...steps(pickFrom("recap_" + k, DAY_RECAP[k], c))); }
  }
  if (["talk", "touch"].includes(a.b) && !a.fade && !a.menu && Math.random() < 0.3) {
    const evs = Object.keys(t.ev).filter(k => TODAY_LINES[k] && !t.said[k]);
    for (const k of evs) {
      const pool = poolOf(TODAY_LINES[k], c.tier).filter(([, l]) => fits(l, c));
      if (!pool.length) continue;
      t.said[k] = 1; st.push(...steps(drawLine("@today_" + k, pool))); break;
    }
  }
}
function turnRound(now, a, c) {
  if (a && c && keepsBack(a, c)) return;
  if (vis && vis.mode === "idle" && spotOf(vis.view, vis.spot).view === "back") turnedUntil = now + 12000;
}
function openOutfits(c) {
  const night = c.min >= H(20) || c.min < H(6, 30);
  const items = Object.entries(OUTFITS).filter(([id, o]) => id !== (vis && vis.outfit) && (!o.night || night || c.tier >= 2) && !o.lg)
    .map(([id, o]) => ({ label: o.name, fn: now => {
      const line = OUTFITS[id].night && !night ? pickFrom("change_nightie", CHANGE_LINES.nightieDay) : pickFrom("change_go", CHANGE_LINES.go);
      const back = pickFrom("change_back_" + (OUTFITS[id].night ? "night" : "day"), CHANGE_LINES.back[OUTFITS[id].night ? "night" : "day"]);
      changeInto(id, now, line, back);
    } }));
  menu = { title: "Change into...", items, page: 0 };
}
// lingerie outfits need something to wear: any set for "lingerie", the chemise or the robe itself for those
function outfitOwned(id, o) {
  if (!o.lg) return true;
  const L = lgState();
  if (!L.owned.length) return false;
  return !o.needs || L.negs.includes(o.needs);
}
// she says `line`, slips out to change (walks off toward you) and comes back in `id`, saying `back`
function changeInto(id, now, line, back, until, then) {     // then(): runs once she's out of sight (e.g. swap her underwear)
  menu = null; dlg.queue = []; dlg.cur = null;
  sayAll(steps(line)); addLove(paced(1, now)); S.seen.change = 1;
  const req = t => ({ oid: id, until: until ? t + until : nextBlock(t) });
  if (vis && vis.mode === "idle") {
    const sp = spotOf(vis.view, vis.spot);
    const start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
    poseOverride = null; turnedUntil = 0;
    vis = { view: vis.view, outfit: vis.outfit, mode: "out", x: start.x, feet: Math.max(start.feet, 200), why: "going to change",
      after: t => { if (then) then(); if (until !== -1) S.outfitReq = req(t); pendingArrive = n => { if (back) sayAll(steps(back)); burst("spark", 8, n, 60); }; save(); } };
  } else { if (then) then(); if (until !== -1) S.outfitReq = req(now); }
  save();
}

// ---------------------------------------------------------------- lingerie (8 Dec): gifts that become her underwear
function lgState() {
  if (!S.lg) S.lg = { owned: [], wearing: null, garters: [], garter: null, negs: [] };
  return S.lg;
}
// the patches laid over a sprite: her set (her underwear layer), then garter + negligee on the lingerie outfits
function lgPatches(outfit, key) {
  const L = lgState(), out = [];
  if (!man.lg) return out;
  if (L.wearing) { const p = man.lg[key + "|" + L.wearing]; if (p) out.push(p); }
  const o = OUTFITS[outfit];
  if (L.garter && !(o && o.lg)) { const g = man.lg[key + "|g" + L.garter]; if (g) out.push(g); }   // stockings under her clothes
  if (o && o.lg && L.wearing) {
    const gn = L.garter && o.neg && man.lg[key + "|" + L.wearing + "|g" + L.garter + "|n" + o.neg];
    if (gn) { out.push(gn); return out; }        // v4: one patch, stockings + belt seen through the sheer cloth
    if (L.garter) { const g = man.lg[key + "|" + L.wearing + "|g" + L.garter]; if (g) out.push(g); }
    if (o.neg) { const n = man.lg[key + "|" + L.wearing + "|n" + o.neg]; if (n) out.push(n); }
  }
  return out;
}
// v4 (person, 12 Dec): every change of what she has on (a new set, stockings on or off, a set under her clothes,
// slipping into lingerie) happens the same way: she says she'll go change, walks out of sight, changes, and comes
// back wearing it. Nothing changes on her while you watch. Lines: LINGERIE (data.js).
function changeUnder(now, line, back, then, outfit) {         // keep (or put on) her clothes; change what's underneath
  const cur = vis ? vis.outfit : plan(now).outfit;
  const keep = S.outfitReq && now < S.outfitReq.until ? S.outfitReq.until - now : 0;
  changeInto(outfit || cur, now, line, back, outfit ? 0 : (keep || -1), then);     // -1: she stays on her own schedule
}
function openLingerieShop(c) {
  const L = lgState();
  const items = [];
  for (const [id, it] of Object.entries(LINGERIE.sets)) if (!L.owned.includes(id)) items.push({ id, kind: "set", it });
  for (const [id, it] of Object.entries(LINGERIE.garters)) if (!L.garters.includes(id)) items.push({ id, kind: "garter", it });
  if (L.owned.length) for (const [id, it] of Object.entries(LINGERIE.negs)) if (!L.negs.includes(id)) items.push({ id, kind: "neg", it });   // a negligee needs a set to go under it
  menu = { title: "Lingerie...", page: 0, items: items.map(({ id, kind, it }) => ({
    label: it.name, price: it.cost, dim: S.money < it.cost, isNew: true,
    fn: now => {
      if (S.money < it.cost) { menu = null; say(null, `You need ${money(it.cost)}. You have ${money(S.money)}.`, ""); return; }
      S.money -= it.cost; S.gifts["lg_" + id] = 1; logToday("lingerie"); logToday("lg_" + kind);
      if (kind === "set") L.owned.push(id);
      if (kind === "garter") L.garters.push(id);
      if (kind === "neg") L.negs.push(id);
      addLove(paced(LINGERIE.love * (1.5 - S.love / 100), now));
      const c2 = ctxFor(now);
      const open = pickFrom("lg_open_" + id, it.lines, c2);
      if (kind === "garter") {          // stockings: on under whatever she's wearing now
        changeUnder(now, open, pickFrom("lg_back_st", LINGERIE.backStockings, c2), () => { L.garter = id; }, c2.lgOut ? "lingerie" : null);
      } else {                          // a set (try it on alone for a while), a negligee (over the set she has on)
        const wear = kind === "neg" ? id : "lingerie";
        changeInto(wear, now, open, pickFrom("lg_back", LINGERIE.back, c2), LINGERIE.showMin * MIN, () => {
          if (kind === "set") L.wearing = id; if (!L.wearing) L.wearing = L.owned[0]; });
      }
      save();
    } })) };
  if (!items.length) menu.empty = "You've bought her everything!";
}
// "Ask her to slip into..." = just lingerie (a set, the chemise, the robe) + stockings on/off
const lgOnlyLines = id => [[["bashful", `Just my ${LINGERIE.sets[id].short}? Nothing else?`], ["bashful", "Give me a minute to change.", "hearts2"]],
                           [["bashful", "Only that? Around the house?"], ["down", "...Alright. For you. Let me go put it on.", "hearts3"]],
                           [["bashful", "I was hoping you'd ask."], ["down", "Don't go anywhere. I'll go change.", "hearts3"]]];
function garterItems(L, c) {
  return L.garters.map(id => ({ label: (L.garter === id ? "Take off: " : "Put on: ") + LINGERIE.garters[id].short, fn: now => {
    menu = null; const on = L.garter !== id;
    changeUnder(now, pickFrom(on ? "lg_gon" : "lg_goff", on ? LINGERIE.garterOn : LINGERIE.garterOff, c),
      pickFrom(on ? "lg_back_st" : "lg_back_bare", on ? LINGERIE.backStockings : LINGERIE.backBare, c), () => { L.garter = on ? id : null; });
    addLove(paced(1, now)); save(); } }));
}
function openSlipMenu(c) {
  const L = lgState(), items = [];
  // in bed she gets up first (lingerie is never worn in bed): she stands by the bed for half an hour
  const up = now => { if (c.inBed) { S.fadeBed = null; S.called = { view: S.view, until: now + 30 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 30 * MIN); } };
  const cur = vis && vis.outfit;
  for (const id of L.owned) if (!(cur === "lingerie" && L.wearing === id)) items.push({ label: LINGERIE.sets[id].name, fn: now => {
    up(now);
    changeInto("lingerie", now, pickFrom("lg_only", lgOnlyLines(id), c), pickFrom("lg_back", LINGERIE.back, c), 0, () => { L.wearing = id; }); } });
  for (const nid of L.negs) if (cur !== nid) items.push({ label: OUTFITS[nid].name.replace(/^Her s/, "S"), fn: now => {
    up(now);
    changeInto(nid, now, pickFrom("lg_neg_" + nid, LINGERIE.negs[nid].ask, c), pickFrom("lg_back", LINGERIE.back, c), 0, () => { if (!L.wearing) L.wearing = L.owned[0] || null; }); } });
  items.push(...garterItems(L, c));
  menu = { title: "Slip into...", items, page: 0 };
  if (!items.length) menu.empty = L.owned.length ? "She's already wearing it." : "Buy her a set first (Give).";
}
function openWearMenu(c) {
  const L = lgState(), items = [];
  const inLg = (OUTFITS[vis && vis.outfit] || {}).lg;
  const pick = (id, lines) => now => {
    menu = null;
    if (inLg) {                       // she's in just her lingerie: she gets dressed again, with this underneath
      const keep = S.outfitReq; S.outfitReq = null; const o = plan(now).outfit; S.outfitReq = keep;
      changeInto(OUTFITS[o].lg ? "housedress" : o, now, pickFrom("lg_wear", lines, c), pickFrom("lg_back_under", LINGERIE.backUnder, c), 0, () => { L.wearing = id; });
    } else changeUnder(now, pickFrom("lg_wear", lines, c), pickFrom("lg_back_under", LINGERIE.backUnder, c), () => { L.wearing = id; });
    addLove(paced(1, now)); save();
  };
  for (const id of L.owned) if (id !== L.wearing || inLg) items.push({ label: LINGERIE.sets[id].name, fn: pick(id, LINGERIE.wear) });
  if (L.wearing || inLg) items.push({ label: "Her everyday underthings", fn: pick(null, LINGERIE.plain) });
  items.push(...garterItems(L, c));
  menu = { title: "Wear underneath...", items, page: 0 };
}
let pendingArrive = null;
function burst(kind, n, now, gap) {
  const d = juneDraw(now); if (!d) return;
  const cx = d.tx + d.s.size[0] / 2, top = d.ty + d.s.o[1];
  for (let i = 0; i < n; i++) {
    const p = { kind, t0: now + i * gap, life: 1400, x: cx - 4 + (Math.random() * 26 - 13), y: top + 6 + Math.random() * 6, vx: Math.random() * 0.01 - 0.005, vy: 0.03 };
    if (kind === "spark") { p.x = d.tx + d.s.o[0] + Math.random() * d.s.r[3]; p.y = top + Math.random() * d.s.r[4] * 0.8; p.life = 700; p.vy = 0.005; }
    if (kind === "bang" || kind === "dots") { p.x = cx + 10; p.y = top - 4; p.life = 1100; p.vy = 0.004; p.vx = 0; }
    if (kind === "z") { p.x = d.tx + 30; p.y = d.ty + 10; p.vx = 0.006; p.vy = 0.012; p.life = 2200; }
    parts.push(p);
  }
}
function dayOf(t) { const d = juneDate(t - 4 * HOUR); return d.toDateString(); }   // her day turns over at 4 AM
function fadeBlocked(now) {
  const f = (S.fades || []).filter(t => t <= now);
  if (f.length && now - Math.max(...f) < FADE_LIMIT.gapH * HOUR) return "soon";
  if (f.filter(t => dayOf(t) === dayOf(now)).length >= FADE_LIMIT.perDay) return "day";
  return null;
}
function freshenUp(now) {             // she slips out to tidy herself up and comes back looking like herself
  if (!vis || vis.mode !== "idle") { poseOverride = null; return; }
  const st = poseOverride && poseOverride.x !== undefined ? { x: poseOverride.x, feet: poseOverride.feet } : spotOf(vis.view, "stand");
  poseOverride = null; turnedUntil = 0;
  S.called = { view: S.view, until: now + 25 * MIN };
  vis = { view: vis.view, outfit: vis.outfit, mode: "out", x: st.x, feet: Math.max(st.feet, 200), mussed: true, why: "slipping out to freshen up",
    after: t => { S.awayUntil = t + 15000; S.awayWhy = "stepped out to freshen up"; pendingArrive = n => { sayAll(steps(pickFrom("freshen_back", FRESHEN.back))); burst("spark", 8, n, 60); }; save(); } };
}
function startFade(now) { if (!fade) fade = { t0: now, done: false }; }
function fadeMid(now) {
  S.rummy = null;                      // a strip rummy game ends with the fade
  if (S.fadeStay) {                    // a scene outside the bedroom: afterwards she's still right here with you
    S.fadeStay = false;
    S.fades = (S.fades || []).filter(t => now - t < 3 * 24 * HOUR).concat([now]);
    S.called = { view: S.view, until: now + 20 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 20 * MIN);
    dlg.queue = []; dlg.cur = null; poseOverride = null; turnedUntil = 0; fx = {};
    if (vis) {                         // she fades back in dishevelled (A: dressed again, B: dress still off her shoulders)
      const look = (!OUTFITS[vis.outfit].night && Math.random() < 0.5) ? "after_B" : "after_A";
      const st = spotOf(vis.view, "stand");
      vis.mode = "idle"; vis.spot = "stand"; vis.act = "called";
      const so = OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
      if (man.sprites[spriteKey(so, "front", look)])
        poseOverride = { pose: look, dir: "front", x: st.x, feet: st.feet, force: true, keep: true, until: now + 30 * MIN };
      S.afterLook = look;
    }
    const c = ctxFor(now);
    sayAll(steps(pickFrom("afterglow_stay", AFTERGLOW_STAY, c)));
    sayAll(steps(pickFrom(S.afterLook === "after_B" ? "freshen_goB" : "freshen_go", S.afterLook === "after_B" ? FRESHEN.goB : FRESHEN.go, c)));
    burst("heart", 4, now, 200);
    save(); return;
  }
  S.fadeBed = { until: now + 30 * MIN };
  S.fades = (S.fades || []).filter(t => now - t < 3 * 24 * HOUR).concat([now]);
  const { dom } = juneInfo(now);
  const night = (vis && OUTFITS[vis.outfit].night) ? vis.outfit : scheduledOutfit(0, H(23), dom);
  S.outfitReq = { oid: night, until: now + 30 * MIN };
  S.view = "bedroom_bed"; S.called = null;
  dlg.queue = []; dlg.cur = null; poseOverride = null; turnedUntil = 0; fx = {};
  S.greeted = "bedtime|" + juneInfo(now).dom;
  vis = null; snapJune(now);
  sayAll(steps(pickFrom("afterglow", AFTERGLOW)));
  burst("heart", 4, now, 200);
  save();
}

// ---------------------------------------------------------------- strip rummy (8 Dec): a card game on the couch
// Quick 7-card rummy (RUMMY in data.js has the lines and rules text). The game lives in S.rummy (saved):
// deck, pile (top = last), you, her (card ids 0-51: rank = id % 13, A low; suit = id / 13: spade heart diamond club),
// phase deal | you_draw | you_discard | her | between | final, off = her pieces taken off, youOff = yours.
// Her sprite: rummyLook() picks june_rummy's cards_k / lingerie cards / bare sprite + her lingerie patches.
const PIPS = [["00100", "01110", "11111", "00100", "01110"], ["01010", "11111", "11111", "01110", "00100"],
              ["00100", "01110", "11111", "01110", "00100"], ["00100", "01110", "10101", "11111", "00100"]];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const CARD_RED = "#c8324a";
const rk = c => c % 13, su = c => Math.floor(c / 13), cval = c => Math.min(10, rk(c) + 1);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function meldsOf(hand) {               // every set (3-4 of a rank) and run (3+ in a row, one suit) in a hand
  const out = [], byR = {};
  for (const c of hand) (byR[rk(c)] = byR[rk(c)] || []).push(c);
  for (const g of Object.values(byR)) if (g.length >= 3) { out.push(g.slice()); if (g.length === 4) for (let i = 0; i < 4; i++) out.push(g.filter((_, j) => j !== i)); }
  for (let s = 0; s < 4; s++) {
    const have = new Set(hand.filter(c => su(c) === s).map(rk));
    for (let a = 0; a < 13; a++) for (let b = a + 2; b < 13; b++) {
      let ok = true; for (let r = a; r <= b; r++) if (!have.has(r)) { ok = false; break; }
      if (!ok) break;
      const m = []; for (let r = a; r <= b; r++) m.push(s * 13 + r); out.push(m);
    }
  }
  return out;
}
function bestMelds(hand) {             // the most cards in melds (then the least deadwood): {used, groups, dead}
  const ms = meldsOf(hand);
  let best = { used: [], groups: [], dead: hand.reduce((t, c) => t + cval(c), 0) };
  const go = (i, used, groups) => {
    const dead = hand.filter(c => !used.has(c)).reduce((t, c) => t + cval(c), 0);
    if (used.size > best.used.length || (used.size === best.used.length && dead < best.dead)) best = { used: [...used], groups: groups.map(g => g.slice()), dead };
    for (let j = i; j < ms.length; j++) {
      if (ms[j].some(c => used.has(c))) continue;
      ms[j].forEach(c => used.add(c)); groups.push(ms[j]);
      go(j + 1, used, groups);
      groups.pop(); ms[j].forEach(c => used.delete(c));
    }
  };
  go(0, new Set(), []);
  return best;
}
const goesOut = h => h.length === 7 && bestMelds(h).used.length === 7;
function handScore(h) {                // how good a hand is (her brain): melds, then near-melds, then low deadwood
  const b = bestMelds(h), loose = h.filter(c => !b.used.includes(c));
  let pot = 0;
  for (let i = 0; i < loose.length; i++) for (let j = i + 1; j < loose.length; j++) {
    const a = loose[i], c = loose[j];
    if (rk(a) === rk(c)) pot += 6; else if (su(a) === su(c) && Math.abs(rk(a) - rk(c)) <= 2) pot += 4;
  }
  return b.used.length * 30 + pot - b.dead * 0.5;
}
function bestDiscard(h, keep) {
  let best = null, bs = -1e9;
  for (const c of h) { if (c === keep) continue; const sc = handScore(h.filter(x => x !== c)); if (sc > bs) { bs = sc; best = c; } }
  return [best, bs];
}
function drawDeck(R) {
  if (!R.deck.length) { const top = R.pile.pop(); R.deck = shuffle(R.pile); R.pile = [top]; }
  return R.deck.pop();
}
// what she can take off, in order (june_rummy.STRIP, stockings just before the dress)
function herPieces(outfit) {
  const L = lgState(), o = OUTFITS[outfit] || {};
  if (o.lg) { const p = []; if (o.neg) p.push(outfit); if (L.garter && L.wearing) p.push("stockings"); return p; }
  const p = ((man.rummy && man.rummy.strip[outfit]) || ["dress"]).slice();
  if (L.garter) p.splice(p.length - 1, 0, "stockings");
  return p;
}
function startRummy(now, st) {
  const outfit = plan(now).outfit;
  S.rummy = { until: now + RUMMY.minutes * MIN, outfit, pieces: herPieces(outfit), off: [], youOff: 0, first: "her",
    phase: "deal", you: [], her: [], deck: [], pile: [], hands: 0 };
  S.called = null; S.fadeBed = null; S.awakeUntil = Math.max(S.awakeUntil, now + RUMMY.minutes * MIN);
  goTo("living_couch");
  dlg.queue = []; dlg.cur = null;
  sayAll(st);
  if (!S.seen.rummyHow) { S.seen.rummyHow = 1; RUMMY.how.forEach(t => say(null, t, "")); }
  save();
}
const rummyOn = () => !!(S.rummy && vis && vis.mode === "idle" && vis.act === "rummy" && vis.view === S.view);
function rummyBubble(line, now) {
  const st = steps(line)[0];
  S.rummy.bubble = { t: st[1], until: now + 2400 };
  if (st[0]) { dlg.face = st[0]; dlg.faceUntil = now + 2600; }
}
function dealHand(now) {
  const R = S.rummy;
  if (R.pending) { R.off.push(R.pending); R.pending = null; }
  R.deck = shuffle([...Array(52).keys()]); R.you = R.deck.splice(0, 7); R.her = R.deck.splice(0, 7); R.pile = [R.deck.pop()];
  R.first = R.first === "you" ? "her" : "you";
  R.phase = R.first === "you" ? "you_draw" : "her";
  R.sel = null; R.took = null; R.drew = null; R.t = now + 1300; R.hs = 0; R.hands++;
  if (R.hands > 1) rummyBubble(pickFrom("rummy_deal", RUMMY.deal), now);
  save();
}
function bareOK(now) { return stageOf(S.love).tier >= 3 && ((S.dev && S.dev.unlimited) || !fadeBlocked(now)); }
function fillPiece(st, piece) {
  const P = piece.charAt(0).toUpperCase() + piece.slice(1);
  return st.map(b => { b[1] = b[1].replace(/\{piece\}/g, piece).replace(/\{Piece\}/g, P); return b; });
}
function rummyHandOver(winner, now) {
  const R = S.rummy; if (!R) return;
  R.phase = "between"; R.sel = null; R.bubble = null;
  addLove(paced(1, now));
  if (winner === "you") {
    say(null, rnd(RUMMY.youWinHand), "");
    if (R.off.length < R.pieces.length) {
      const piece = R.pieces[R.off.length]; R.pending = piece;
      sayAll(steps(pickFrom("rummy_" + piece, RUMMY.herLoses[piece] || RUMMY.herLoses.dress)));
    } else if (bareOK(now)) { R.phase = "final"; S.fadeStay = true; sayAll(steps(pickFrom("rummy_bare", RUMMY.bare))); }
    else { R.phase = "final"; sayAll(steps(pickFrom("rummy_stop", RUMMY.stop))); }
  } else {
    say(null, rnd(RUMMY.herWinHand), "");
    R.youOff++;
    if (R.youOff >= RUMMY.yourPieces.length) { R.phase = "final"; sayAll(steps(pickFrom("rummy_youout", RUMMY.youOut))); }
    else sayAll(fillPiece(steps(pickFrom("rummy_youlose", RUMMY.youLose)), RUMMY.yourPieces[R.youOff - 1]));
  }
  save();
}
function rummyFx(name, now) {
  const R = S.rummy; if (!R) return;
  if (name === "strip" && R.pending) { R.off.push(R.pending); R.pending = null; burst("spark", 8, now, 60); }
  if (name === "bare") R.bare = true;
  if (name === "rummyend") S.rummy = null;
  save();
}
function rummyTick(now) {
  const R = S.rummy; if (!R) return;
  if (now >= R.until && R.phase !== "final") { S.rummy = null; return; }
  if (!rummyOn() || dlg.cur || dlg.queue.length) return;
  if (R.phase === "deal" || R.phase === "between") { dealHand(now); return; }
  if (R.phase !== "her" || now < R.t) return;
  const smart = Math.random() < RUMMY.herSkill;
  if (R.hs === 0) {                    // she draws: the top of the pile if it helps her, else the deck
    const top = R.pile[R.pile.length - 1];
    const take = smart ? bestDiscard([...R.her, top], top)[1] > handScore(R.her) + 3 : Math.random() < 0.25;
    if (take) { R.her.push(R.pile.pop()); R.took = top; rummyBubble(["flirty", rnd(RUMMY.bubble.take)], now); }
    else { R.her.push(drawDeck(R)); R.took = null; rummyBubble([null, rnd(Math.random() < 0.5 ? RUMMY.bubble.think : RUMMY.bubble.draw)], now); }
    R.hs = 1; R.t = now + 1300; return;
  }
  let c = R.her.find(x => x !== R.took && goesOut(R.her.filter(y => y !== x)));     // she never misses going out
  if (c === undefined) {
    if (smart) c = bestDiscard(R.her, R.took)[0];
    else { const used = bestMelds(R.her).used; const loose = R.her.filter(x => !used.includes(x) && x !== R.took); c = rnd(loose.length ? loose : R.her.filter(x => x !== R.took)); }
  }
  R.her = R.her.filter(x => x !== c); R.pile.push(c); R.hs = 0; R.took = null;
  if (goesOut(R.her)) { rummyHandOver("her", now); return; }
  R.phase = "you_draw";
  if (Math.random() < 0.3) rummyBubble([null, rnd(R.off.length >= R.pieces.length - 1 ? RUMMY.bubble.nervous : RUMMY.bubble.yourTurn)], now);
  save();
}
// your hand, laid out: melds first (grouped), then the loose cards by suit and rank
function arranged(h) {
  const b = bestMelds(h), groups = b.groups.map(g => g.slice().sort((x, y) => rk(x) - rk(y)));
  const loose = h.filter(c => !b.used.includes(c)).sort((x, y) => su(x) - su(y) || rk(x) - rk(y));
  return { groups, loose, used: new Set(b.used) };
}
function rummyLook() {                 // which sprite + lingerie patches show what she has taken off
  const R = S.rummy, L = lgState(), o = vis.outfit, O = OUTFITS[o] || {}, off = R.off, set = L.wearing, pats = [];
  const push = k => { const p = man.lg && man.lg[k]; if (p) pats.push(p); };
  const hose = L.garter && !off.includes("stockings") ? "g" + L.garter : null;
  if (R.bare) { const key = "lingerie|front|bare"; if (set) push(key + "|" + set); return { key, pats }; }
  const last = R.pieces[R.pieces.length - 1];
  if (O.lg || (["dress", "nightie"].includes(last) && off.includes(last))) {
    const key = "lingerie|front|cards";
    if (set) { push(key + "|" + set); if (hose) push(key + "|" + set + "|" + hose); if (O.neg && !off.includes(o)) push(key + "|" + set + "|n" + O.neg); }
    else if (hose) push(key + "|" + hose);
    return { key, pats };
  }
  const strip = man.rummy.strip[o] || [];
  const k = off.filter(p => strip.includes(p)).length;
  const key = `${o}|front|cards_${Math.min(k, Math.max(0, strip.length - 1))}`;
  if (set) push(key + "|" + set);
  if (hose) push(key + "|" + hose);
  return { key, pats };
}
function rummyProps() {                // her shoes on the rug, the rest folded on the couch beside her
  if (!S.rummy || !man.rummy || !vis || vis.act !== "rummy" || vis.view !== S.view || vis.mode !== "idle") return;
  let y = man.rummy.pile_at[1];
  for (const piece of S.rummy.off) {
    const p = man.rummy.props[vis.outfit + "|" + piece]; if (!p) continue;
    if (p.where === "floor") blit(p.r, man.rummy.shoes_at[0], man.rummy.shoes_at[1]);
    else { y -= p.r[4] - 1; blit(p.r, man.rummy.pile_at[0] + Math.floor((15 - p.r[3]) / 2), y); }
  }
}
function pip(g, x, y, c, k = 1) { for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) if (g[r][q] === "1") rect(x + q * k, y + r * k, k, k, c); }
function cardFace(c, x, y, line = INK) {
  box(x, y, 20, 28, "#fffdf6", line);
  const col = su(c) === 1 || su(c) === 2 ? CARD_RED : INK;
  text(RANKS[rk(c)], x + 3, y + 3, col);
  pip(PIPS[su(c)], x + 3, y + 13, col);
  pip(PIPS[su(c)], x + 9, y + 15, col, 2);
}
function cardBack(x, y) {
  box(x, y, 20, 28, "#fffdf6");
  for (let r = 0; r < 22; r++) for (let q = 0; q < 14; q++) rect(x + 3 + q, y + 3 + r, 1, 1, (q + r) % 4 < 2 ? "#c44462" : "#9a2a48");
}
function rummyUI(now) {                // the card table: deck, pile, your hand (in the dialogue band)
  const R = S.rummy;
  rect(0, BOX, W, HGT - BOX, CREAM); rect(0, BOX, W, 1, INK);
  const y0 = BOX + 4, mine = R.phase === "you_draw";
  if (R.deck.length) cardBack(4, y0); else box(4, y0, 20, 28, CREAM, "#b8a49a");
  if (mine) rect(4, y0 + 29, 20, 2, PINK);
  hits.push({ x: 2, y: y0 - 2, w: 24, h: 34, fn: n => rummyTake("deck", n) });
  if (R.pile.length) cardFace(R.pile[R.pile.length - 1], 28, y0, mine ? PINK : INK); else box(28, y0, 20, 28, CREAM, "#b8a49a");
  hits.push({ x: 26, y: y0 - 2, w: 24, h: 34, fn: n => rummyTake("pile", n) });
  const msg = R.phase === "you_draw" ? "Your turn: take a card from the deck or the pile."
    : R.phase === "you_discard" ? (R.sel !== null && R.sel !== undefined ? "Tap it again to throw it away." : "Tap a card to throw away.")
    : R.phase === "her" ? "June's turn..." : "Dealing...";
  wrap(msg, 120).slice(0, 3).forEach((l, i) => text(l, 54, y0 + 1 + i * 10, R.phase === "her" ? "#8a7066" : INK));
  const a = arranged(R.you), cards = [];
  a.groups.forEach((g, gi) => g.forEach((c, i) => cards.push({ c, gap: i === 0 && gi > 0 })));
  a.loose.forEach((c, i) => cards.push({ c, gap: i === 0 && cards.length > 0 }));
  const gaps = cards.filter(x => x.gap).length, step = 21, gapW = Math.min(3, Math.floor((W - 4 - cards.length * step + 1) / Math.max(1, gaps)));
  let x = Math.floor((W - (cards.length * step - 1 + gaps * gapW)) / 2);
  const hy = BOX + 44;
  for (const { c, gap } of cards) {
    if (gap) x += gapW;
    const sel = R.sel === c, cx = x;
    cardFace(c, cx, hy - (sel ? 5 : 0), sel ? PINK : INK);
    if (R.drew === c || R.took === c) rect(cx + 2, hy - (sel ? 5 : 0) - 2, 16, 1, "#f2c94c");
    if (a.used.has(c)) rect(cx + 8, hy + 30, 4, 2, "#3e9a6a");          // fits a set or run
    hits.push({ x: cx, y: hy - 6, w: step, h: 40, fn: n => rummyTapCard(c, n) });
    x += step;
  }
}
function rummyRoom(now) {              // over the room: the score, a Quit button, her speech bubble
  const R = S.rummy; if (!R) return;
  const sc = `Her: ${R.off.length}  You: ${R.youOff}`;
  box(W - textW(sc) - 11, 25, textW(sc) + 8, 14, "rgba(248,240,220,0.92)");
  text(sc, W - textW(sc) - 7, 28);
  if (R.phase !== "final") {
    box(W - 36, 41, 33, 14, "#fae296"); text("Quit", W - 32, 44);
    hits.push({ x: W - 40, y: 38, w: 40, h: 20, fn: () => { R.phase = "final"; dlg.queue = []; sayAll(steps(pickFrom("rummy_quit", RUMMY.quit))); save(); } });
  }
  if (R.bubble && now < R.bubble.until && !dlg.cur) {
    const lines = wrap(R.bubble.t, 110).slice(0, 2), w = Math.max(...lines.map(textW)) + 10, h = lines.length * 10 + 7;
    const bx = Math.max(3, Math.min(W - w - 3, 75 - Math.floor(w / 2))), by = 60;
    box(bx, by, w, h, "#fffaf0");
    rect(73, by + h - 1, 5, 2, "#fffaf0"); rect(74, by + h + 1, 3, 1, INK); rect(73, by + h, 1, 1, INK); rect(77, by + h, 1, 1, INK); rect(75, by + h + 2, 1, 1, INK);
    lines.forEach((l, i) => text(l, bx + 5, by + 4 + i * 10));
  }
}
function rummyTake(from, now) {
  const R = S.rummy; if (!R || R.phase !== "you_draw") return;
  if (from === "pile" && R.pile.length) { const c = R.pile.pop(); R.you.push(c); R.took = c; R.drew = null; }
  else { const c = drawDeck(R); R.you.push(c); R.drew = c; R.took = null; }
  R.phase = "you_discard"; R.sel = null; save();
}
function rummyTapCard(c, now) {
  const R = S.rummy; if (!R || R.phase !== "you_discard") return;
  if (R.sel !== c) { R.sel = c; return; }
  if (c === R.took) { showToast("You just picked that one up. Throw away a different card.", 2500); R.sel = null; return; }
  R.you = R.you.filter(x => x !== c); R.pile.push(c); R.sel = null; R.drew = null; R.took = null;
  if (goesOut(R.you)) { rummyHandOver("you", now); return; }
  R.phase = "her"; R.t = now + 900; R.hs = 0; save();
}

// ---------------------------------------------------------------- frame
function frame(t) {
  const now = clock();
  const dt = Math.min(100, t - (lastFrame || t)); lastFrame = t;
  payUp(now);
  updateJune(now, dt);
  if (!dlg.cur && dlg.queue.length) nextLine(now);
  rummyTick(now);
  if (dlg.cur) {
    dlg.shown = Math.min(dlg.cur.t.length, dlg.shown + dt * 0.06);
    if (dlg.shown >= dlg.cur.t.length && !dlg.doneAt) dlg.doneAt = now;
    if (dlg.cur.fade && dlg.doneAt && now - dlg.doneAt > 2600 && !fade) { dlg.cur.fade = false; startFade(now); }
  }
  if (now < (fx.dance || 0) && Math.random() < dt / 700) burst("note", 1, now, 0);
  if (vis && vis.mode === "idle" && vis.view === S.view && !plan(now).awake && Math.random() < dt / 1800) burst("z", 1, now, 0);
  if (now > blinkAt) { blinkUntil = now + 140; blinkAt = now + 2500 + Math.random() * 3500; }
  if (now - lastSave > 5000) { save(); lastSave = now; }
  draw(now);
  requestAnimationFrame(frame);
}

function draw(now) {
  hits = [];
  rect(0, 0, W, HGT, CREAM);
  const room = man.rooms[S.view];
  blit(room.bg, 0, 0);
  giftProps(now);
  rummyProps();
  const d = juneDraw(now);
  if (d) {
    if ((!d.sp || d.sp.mattress === undefined) && !(poseOverride && poseOverride.noShadow && now < poseOverride.until)) {        // a soft shadow under her feet (none while perched on the counter)
      ctx.fillStyle = "rgba(60,40,30,0.18)";
      const fy = Math.round(d.feet);
      ctx.fillRect(Math.round(d.tx + d.s.size[0] / 2 - 11), fy - 1, 22, 3);
      ctx.fillRect(Math.round(d.tx + d.s.size[0] / 2 - 8), fy - 2, 16, 1);
    }
    const s = d.s;
    blit(s.r, Math.round(d.tx + s.o[0]), Math.round(d.ty + s.o[1]));
    for (const p of d.lg) blit(p.r, Math.round(d.tx + p.o[0]), Math.round(d.ty + p.o[1]));
    if (d.face && man.faces[d.face]) {
      const f = man.faces[d.face];
      blit(f.r, Math.round(d.tx + f.o[0] + s.head[0]), Math.round(d.ty + f.o[1] + s.head[1]));
    }
    if (d.front) blit(d.front, d.front[5], d.front[6]);
    if (!rummyOn()) hits.push({ x: d.tx + s.o[0], y: d.ty + s.o[1], w: s.r[3], h: s.r[4], fn: () => { if (!menu) openMenu("talk"); } });
  }
  // little effects: hearts, music notes, sparkles, "!", "...", zzz
  parts = parts.filter(h => now - h.t0 < h.life);
  for (const h of parts) {
    const k = now - h.t0; if (k < 0) continue;
    const x = Math.round(h.x + k * h.vx * 10), y = Math.round(h.y - k * h.vy);
    const late = k > h.life * 0.7;
    if (h.kind === "heart") heart(x, y, late ? "#f0b0b8" : PINK);
    else if (h.kind === "note") note(x, y, late ? "#a8d6c4" : "#3d8c8c");
    else if (h.kind === "spark") spark(x, y, Math.floor(k / 120) % 2 ? "#fff8d0" : "#f2c94c");
    else if (h.kind === "bang") { box(x - 2, y - 2, 9, 13, "#fffaf0", PINK); text("!", x, y, PINK); }
    else if (h.kind === "dots") { box(x - 3, y - 2, 21, 11, "#fffaf0"); text("...", x - 1, y - 1); }
    else if (h.kind === "z") text("z", x, y, late ? "#8aa0d0" : "#5a6ab0");
  }
  tint(now);
  // room name + arrows
  const title = room.title;
  box(3, 25, textW(title) + 8, 14, "rgba(248,240,220,0.92)");
  text(title, 7, 28);
  arrow(2, 186, -1); arrow(W - 16, 186, 1);
  statusBar(now);
  if (rummyOn() && !dlg.cur && !dlg.queue.length) { menu = null; rummyUI(now); } else dialogue(now);
  if (rummyOn()) rummyRoom(now);
  if (menu) drawMenu(now);
  if (toast && now < toast.until) {
    const lines = wrap(toast.t, 160);
    box(6, 44, 168, lines.length * 11 + 8, "#fff8ec", PINK);
    lines.forEach((l, i) => text(l, 12, 49 + i * 11, PINK));
  }
  drawOverlay(now);
  if (fade) drawFade(now);
}
// v4 (person, 12 Dec): what you buy her shows up around the house (GIFT_PROPS in data.js; art man.props),
// and she wears the charm bracelet some days (wearsBracelet)
function giftProps(now) {
  if (!man.props) return;
  for (const g of GIFT_PROPS) {
    if (g.view !== S.view || !g.show(S, now)) continue;
    const name = typeof g.art === "function" ? g.art(S) : g.art, r = man.props[name];
    if (r) blit(r, g.x, g.y - r[4]);
  }
}
function wearsBracelet(now) {
  if (!S.gifts || !S.gifts.bracelet || !vis) return false;
  const { dow, dom } = juneInfo(now), o = vis.outfit;
  if (OUTFITS[o] && OUTFITS[o].night && !OUTFITS[o].lg) return false;     // not to bed
  if (o.startsWith("sunday") || OUTFITS[o].lg) return true;               // dressed up, or dressed up for you
  return (hash32(S.seed + "|br|" + dom) % 3) === 0;                         // and now and then on an ordinary day
}
function arrow(x, y, dir) {
  box(x, y, 14, 20, "rgba(248,240,220,0.9)");
  for (let i = 0; i < 5; i++) {
    const cx = dir > 0 ? x + 5 + i : x + 9 - i;
    rect(cx, y + 5 + i, 1, 10 - 2 * i, INK);
  }
  hits.push({ x: x - 2, y: y - 8, w: 20, h: 36, fn: () => step(dir) });
}
function step(dir) {
  const o = man.order, i = o.indexOf(S.view);
  S.view = o[(i + dir + o.length) % o.length];
  leaveRoom(); snapJune(clock()); save();
}
function goTo(view) { S.view = view; leaveRoom(); snapJune(clock()); save(); }
function leaveRoom() {               // what she was saying stays in the room you left
  menu = null; turnedUntil = 0; poseOverride = null; vis = null; fx = {}; pendingArrive = null;
  if (dlg.cur && dlg.cur.who) { dlg.cur = null; dlg.queue = dlg.queue.filter(l => !l.who); }
}

function tint(now) {
  const { min } = juneInfo(now);
  let c = null;
  if (min >= H(20, 30) || min < H(5, 30)) c = "rgba(70,84,160,0.26)";            // blue night
  else if (min >= H(17)) c = "rgba(255,176,96,0.16)";                         // golden evening
  else if (min < H(8)) c = "rgba(255,220,190,0.08)";                          // soft morning
  if (!c) return;
  ctx.save(); ctx.globalCompositeOperation = "multiply"; rect(0, 22, W, BOT - 21, c); ctx.restore();
}

function statusBar(now) {
  rect(0, 0, W, 22, CREAM); rect(0, 21, W, 1, INK);
  text(fmtTime(juneDate(now)), 4, 6);
  const m = money(S.money);
  text(m, 121 - textW(m), 6, "#3e7a5a");
  const st = stageOf(S.love);
  for (let i = 0; i < 5; i++) {
    const v = S.love - i * 20;
    heart(124 + i * 8, 7, v >= 10 ? PINK : "#e8d6c8", v >= 10 && v < 20);
  }
  hits.push({ x: 122, y: 0, w: 42, h: 22, fn: () => showToast(`Love: ${st.name} (${Math.floor(S.love)} of 100)`, 2500) });
  // settings gear
  const gx = 168, gy = 6;
  rect(gx + 2, gy, 4, 8, INK); rect(gx, gy + 2, 8, 4, INK); rect(gx + 1, gy + 1, 6, 6, INK); rect(gx + 3, gy + 3, 2, 2, CREAM);
  hits.push({ x: 162, y: 0, w: 18, h: 22, fn: openSettings });
}

function dialogue(now) {
  rect(0, BOX, W, HGT - BOX, CREAM); rect(0, BOX, W, 1, INK);
  box(2, BOX + 2, W - 4, 62, "#fffaf0");
  const p = plan(now);
  if (dlg.cur) {
    if (dlg.cur.who) text(dlg.cur.who, 7, BOX + 6, PINK);
    const lines = wrap(dlg.cur.t, 166), per = dlg.cur.who ? 4 : 5;      // v4: a box without a name holds 5 lines
    const pages = Math.ceil(lines.length / per);
    const pg = Math.min(dlg.page, pages - 1);
    let left = Math.floor(dlg.shown) - (pg ? lines.slice(0, pg * per).join(" ").length + 1 : 0);
    const y0 = dlg.cur.who ? BOX + 17 : BOX + 8;
    lines.slice(pg * per, pg * per + per).forEach((l, i) => {
      const n = Math.max(0, Math.min(l.length, left)); left -= l.length + 1;
      text(l.slice(0, n), 7, y0 + i * 11);
    });
    if (dlg.shown >= dlg.cur.t.length && Math.floor(now / 400) % 2) rect(W - 11, BOX + 56, 5, 3, PINK);
    hits.push({ x: 0, y: BOX, w: W, h: 64, fn: () => {
      if (dlg.shown < dlg.cur.t.length) dlg.shown = dlg.cur.t.length;
      else if ((dlg.page + 1) * per < lines.length) dlg.page++;
      else nextLine(clock());
    } });
  } else {
    const here = vis && vis.view === S.view;
    const where = ROOM_NAMES[man.rooms[p.view].room];
    const away = !vis && now < (S.awayUntil || 0);            // v4: she stepped out to freshen up (was "June is in <this room>")
    let t;
    if (here && vis.mode === "idle") t = `(June is ${p.a.doing}.)`;
    else if (here && vis.mode === "out") t = vis.why ? `(June is ${vis.why}.)` : p.view === S.view ? "(June is stepping out for a moment.)" : `(June is heading to ${where}.)`;
    else if (here) t = "(June is on her way.)";
    else if (away) t = `(June ${S.awayWhy || "stepped out to freshen up"}. She'll be right back.)`;
    else if (p.view === S.view) t = "(June is on her way.)";
    else t = `June is in ${where}, ${p.a.doing}. Tap here to go to her.`;
    wrap(t, 166).slice(0, 5).forEach((l, i) => text(l, 7, BOX + 8 + i * 11, "#8a7066"));
    if (!here && !away && p.view !== S.view) hits.push({ x: 0, y: BOX, w: W, h: 64, fn: () => goTo(p.view) });
  }
  let bx = 2;
  BTN.forEach(([id, label, col], i) => {
    const w = textW(label) + 10, x = bx, y = BOX + 66, hh = 16;
    bx += w + 3;
    const on = menu && menu.b === id;
    box(x, y, w, hh, col, on ? PINK : INK);
    text(label, x + Math.floor((w - textW(label)) / 2), y + 4);
    hits.push({ x, y: y - 2, w, h: hh + 6, fn: () => openMenu(id) });
  });
}

function openMenu(b) {
  if (menu && menu.b === b) { menu = null; return; }
  const now = clock(), c = ctxFor(now);
  if (dlg.cur) { dlg.queue = []; dlg.cur = null; }
  const list = available(b, c);
  const title = BTN.find(x => x[0] === b)[1];
  if (!list.length) {
    const p = plan(now);
    const why = !c.here ? `June is in ${ROOM_NAMES[man.rooms[p.view].room]}.` : !c.awake ? "June is asleep." : "Nothing for that right now.";
    menu = { b, title, items: [], empty: why, page: 0 }; return;
  }
  if (c.here && b === "talk") turnRound(now, null);      // on Talk she turns straight round
  menu = { b, title, page: 0, items: list.map(a => ({
    label: a.label, price: a.cost, isNew: a.tier > 0 && !S.seen[a.id], dim: a.cost && S.money < a.cost,
    fn: n => doAction(a, n) })) };
}
function drawMenu(now) {
  const per = 8, items = menu.items;
  const pages = Math.max(1, Math.ceil(items.length / per));
  const shown = items.slice(menu.page * per, menu.page * per + per);
  const rows = shown.length + (pages > 1 ? 1 : 0) + (menu.empty ? 1 : 0);
  const h = 16 + rows * 13 + 4, y = BOT - h - 1;
  box(4, y, W - 8, h, "#fffaf0", INK);
  text(menu.title, 10, y + 5, PINK);
  hits.push({ x: 0, y: 22, w: W, h: BOT - 22, fn: () => { menu = null; } });     // tap outside closes
  if (menu.empty) text(menu.empty.slice(0, 27), 10, y + 19, "#8a7066");
  shown.forEach((it, i) => {
    const ry = y + 16 + i * 13;
    rect(8, ry, W - 16, 12, i % 2 ? "#fff3e4" : "#fffaf0");
    if (it.isNew) heart(10, ry + 3, PINK);
    const lab = it.label.length > 22 && it.price ? it.label.slice(0, 21) : it.label.slice(0, 26);
    text(lab, it.isNew ? 20 : 11, ry + 2, it.dim ? "#b8a49a" : INK);
    if (it.price) { const p = money(it.price); text(p, W - 12 - textW(p), ry + 2, it.dim ? "#b8a49a" : "#3e7a5a"); }
    hits.push({ x: 8, y: ry, w: W - 16, h: 12, fn: n => it.fn(n) });
  });
  if (pages > 1) {
    const ry = y + 16 + shown.length * 13;
    text("More...", 11, ry + 2, PINK);
    hits.push({ x: 8, y: ry, w: W - 16, h: 12, fn: () => { menu.page = (menu.page + 1) % pages; } });
  }
}

function showToast(t, ms) { toast = { t, until: clock() + ms }; }

function drawFade(now) {
  const k = now - fade.t0;
  let a = 0;
  if (k < 2200) a = Math.min(1, k / 900);
  else if (k < 4200) a = 1;
  else a = Math.max(0, 1 - (k - 4200) / 900);
  if (k >= 2200 && !fade.done) { fade.done = true; fadeMid(now); }
  ctx.fillStyle = `rgba(20,14,16,${a})`; ctx.fillRect(0, 0, W, HGT);
  if (k > 2400 && k < 4300) text("Later...", W / 2 - textW("Later...") / 2, 150, "#f0b0b8");
  if (k > 5200) fade = null;
  hits = [{ x: 0, y: 0, w: W, h: HGT, fn: () => {} }];        // no taps during the fade
}

// ---------------------------------------------------------------- input
function onTap(e) {
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * HGT / r.height;
  for (let i = hits.length - 1; i >= 0; i--) {
    const h = hits[i];
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { h.fn(clock()); return; }
  }
  if (dlg.cur) nextLine(clock());
}

// crisp integer scaling in device pixels
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const pad = 0;
  const aw = (innerWidth - pad) * dpr, ah = (innerHeight - pad) * dpr;
  let k = Math.floor(Math.min(aw / W, ah / HGT));
  if (k < 1) k = Math.min(aw / W, ah / HGT);
  cv.style.width = (W * k / dpr) + "px"; cv.style.height = (HGT * k / dpr) + "px";
}

// ---------------------------------------------------------------- settings (plain HTML panel)
function setupSettings() {
  const $ = id => document.getElementById(id);
  $("close").onclick = () => { $("settings").hidden = true; vis = null; snapJune(clock()); save(); };
  $("shiftDown").onclick = () => { S.shift = Math.max(-12, S.shift - 1); refresh(); };
  $("shiftUp").onclick = () => { S.shift = Math.min(14, S.shift + 1); refresh(); };
  $("backup").onclick = () => {
    save();
    const data = JSON.stringify(S);
    try {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = `june-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } catch (e) {}
    try { navigator.clipboard.writeText(data).then(() => note("Saved a backup file (and copied the save code).")); }
    catch (e) { note("Saved a backup file."); }
  };
  $("restoreFile").onchange = async ev => {
    const f = ev.target.files[0]; if (f) restoreFrom(await f.text());
  };
  $("restorePaste").onclick = () => restoreFrom($("paste").value);
  $("reset").onclick = () => { $("reset2").hidden = false; };
  $("reset2").onclick = () => { S = newSave(Date.now()); vis = null; dlg.queue = []; dlg.cur = null; arrive(clock()); refresh(); note("Started over."); };
  function restoreFrom(txt) {
    try {
      const s = JSON.parse(txt);
      if (!s || s.v !== 1 || typeof s.love !== "number") throw 0;
      S = Object.assign(newSave(Date.now()), s); vis = null; snapJune(clock()); save(); refresh(); note("Restored.");
    } catch (e) { note("That doesn't look like a June backup."); }
  }
  function note(t) { $("note").textContent = t; }
}
function refresh() {
  const $ = id => document.getElementById(id);
  const st = stageOf(S.love);
  $("shift").textContent = (S.shift >= 0 ? "+" : "") + S.shift + " hours";
  $("jtime").textContent = fmtTime(juneDate(clock()));
  $("stats").textContent = `Love: ${st.name}, ${Math.floor(S.love)} of 100. Money: ${money(S.money)} (pay ${money(PAY_PER_HOUR)} an hour).`;
  $("reset2").hidden = true;
}
function setupDev() {
  const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q);
  const note = t => { $("dNote").textContent = t; };
  const reset = () => { vis = null; poseOverride = null; fx = {}; turnedUntil = 0; snapJune(clock()); save(); devRefresh(); };
  $("openDev").onclick = () => { $("settings").hidden = true; devRefresh(); note(""); $("dev").hidden = false; };
  $("dClose").onclick = () => { $("dev").hidden = true; reset(); };
  all("[data-t]").forEach(b => b.onclick = () => { S.debugOffset += +b.dataset.t * MIN; S.lastPay = clock(); reset(); });
  $("dJumpGo").onclick = () => {
    const m = +$("dJump").value, cur = juneInfo(clock()).min;
    S.debugOffset += (m + 2 - cur) * MIN; S.lastPay = clock(); reset(); };
  $("dReal").onclick = () => { S.debugOffset = 0; S.lastPay = Date.now(); reset(); note("Back on the real clock."); };
  $("dMoneySet").onclick = () => { S.money = Math.max(0, +$("dMoney").value || 0); reset(); };
  all("[data-m]").forEach(b => b.onclick = () => { S.money += +b.dataset.m; reset(); });
  $("dLove").oninput = () => { S.love = +$("dLove").value; S.tier = stageOf(S.love).tier; $("dLoveVal").textContent = S.love + " " + stageOf(S.love).name; };
  $("dLove").onchange = reset;
  all("[data-l]").forEach(b => b.onclick = () => { S.love = +b.dataset.l; S.tier = stageOf(S.love).tier; reset(); });
  $("dPace").onchange = () => { S.dev.pace = $("dPace").value; reset(); };
  $("dMood").onchange = () => { const k = $("dMood").value; S.mood = k ? { kind: k, left: 3 } : null; S.greeted = ""; reset(); };
  $("dOutfit").onchange = () => { const o = $("dOutfit").value; S.outfitReq = o ? { oid: o, until: clock() + 24 * HOUR } : null; reset(); };
  $("dCall").onclick = () => { S.called = { view: $("dRoom").value, until: clock() + 60 * MIN }; S.fadeBed = null; S.awakeUntil = clock() + 60 * MIN; S.view = $("dRoom").value; reset(); note("She's there for an hour."); };
  $("dRoutine").onclick = () => { S.called = null; S.fadeBed = null; S.outfitReq = null; S.awakeUntil = 0; reset(); note("She's back on her schedule."); };
  $("dWake").onclick = () => { S.awakeUntil = clock() + 60 * MIN; reset(); };
  $("dInvite").onclick = () => { const now = clock(); S.lastInvite = 0; S.invite = { until: now + INITIATE.minutes * MIN };
    S.greeted = ""; S.dev.forceInvite = true; const p = plan(now); S.lastInvite = 0;
    if (!tryInitiate(Object.assign({}, p, { awake: true, busy: false, act: p.act === "asleep" ? "evening" : p.act }))) note("Needs Head over heels.");
    S.dev.forceInvite = false; reset(); };
  $("dFirsts").onclick = () => { S.firsts = {}; reset(); note("First-time scenes will play again."); };
  $("dUses").onclick = () => { S.uses = {}; S.dayGain = 0; S.fades = []; S.lines = {}; reset(); note("Repeat, daily and scene limits and line shuffles cleared."); };
  $("dSeen").onclick = () => { ACTIONS.forEach(a => S.seen[a.id] = 1); reset(); };
  all("[data-away]").forEach(b => b.onclick = () => {
    const ms = +b.dataset.away * HOUR; S.lastSeen = clock() - ms; S.lastPay = clock() - ms; S.greeted = "";
    arrive(clock()); devRefresh(); note(`Pretended you were away ${b.textContent.slice(5)}.`); });
  $("dOverlay").onchange = () => { S.dev.overlay = $("dOverlay").checked; save(); };
  $("dUnlim").onchange = () => { S.dev.unlimited = $("dUnlim").checked; save(); devRefresh(); };
  $("dOutfit").innerHTML = '<option value="">Her schedule</option>' + Object.entries(OUTFITS).map(([k, o]) => `<option value="${k}">${o.name}</option>`).join("");
  $("dRoom").innerHTML = man.order.map(v => `<option value="${v}">${man.rooms[v].title}: ${v.split("_")[1] || "table"}</option>`).join("");
}
function devRefresh() {
  const $ = id => document.getElementById(id), now = clock(), p = plan(now), j = juneInfo(now);
  $("dTime").textContent = fmtTime(j.d);
  $("dAct").textContent = `${p.act} in ${p.view} (${p.spot}), ${p.awake ? "awake" : "asleep"}`;
  $("dJump").innerHTML = scheduleFor(j.dow).map(r => `<option value="${r[0]}">${String(Math.floor(r[0] / 60)).padStart(2, "0")}:${String(r[0] % 60).padStart(2, "0")} ${r[2]}</option>`).join("");
  $("dMoney").value = S.money.toFixed(2);
  $("dLove").value = Math.round(S.love); $("dLoveVal").textContent = Math.round(S.love) + " " + stageOf(S.love).name;
  $("dPace").value = S.dev.pace; $("dMood").value = S.mood ? S.mood.kind : "";
  $("dOutfit").value = S.outfitReq && now < S.outfitReq.until ? S.outfitReq.oid : "";
  $("dRoom").value = S.view; $("dOverlay").checked = !!S.dev.overlay; $("dUnlim").checked = !!S.dev.unlimited;
  const fb = fadeBlocked(now), today = (S.fades || []).filter(t => dayOf(t) === dayOf(now)).length;
  $("dFades").textContent = `${today} of ${FADE_LIMIT.perDay} today` + (fb === "soon" ? ", too soon for another" : fb === "day" ? ", done for today" : "");
}
function drawOverlay(now) {
  if (!S.dev || !S.dev.overlay) return;
  const p = plan(now);
  const lines = [`${p.act} ${p.view}/${p.spot}`, `love ${S.love.toFixed(1)} day+${(S.dayGain || 0).toFixed(1)} ${S.dev.pace}`,
    `${p.outfit} ${vis ? vis.mode : "away"}${S.mood ? " " + S.mood.kind : ""}`, `line ${bagInfo}`];
  rect(0, 40, W, lines.length * 9 + 2, "rgba(0,0,0,0.55)");
  lines.forEach((l, i) => text(l.slice(0, 30), 2, 42 + i * 9, "#ffffff"));
}
function openSettings() { refresh(); document.getElementById("note").textContent = ""; document.getElementById("settings").hidden = false; menu = null; }

// test hooks (used by the automated checks)
window.__june = { get S() { return S; }, plan: () => plan(clock()), step, goTo, openMenu, doAction: id => doAction(ACTIONS.find(a => a.id === id), clock()),
  skip: h => { S.debugOffset += h * HOUR; vis = null; snapJune(clock()); }, get vis() { return vis; }, get menu() { return menu; }, get dlg() { return dlg; }, get pose() { return poseOverride; }, ctx: () => ctxFor(clock()), lg: () => lgState(),
  rummy: () => S.rummy, rummyEnd: w => rummyHandOver(w, clock()), melds: h => bestMelds(h), rummyLook: () => rummyLook(),
  initiate: () => { S.lastInvite = 0; S.dev.forceInvite = true; const r = tryInitiate(plan(clock())); S.dev.forceInvite = false; return r; } };

boot().catch(e => { document.getElementById("loading").textContent = "Couldn't load: " + e; });
if ("serviceWorker" in navigator && window.top === window.self && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
}
