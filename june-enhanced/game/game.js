// June: Milestone 1 engine. One 180 x 320 canvas, scaled crisply to the phone.
"use strict";
{
const W = 180, HGT = 320, BOT = 235, BOX = 236;
const INK = "#46322c", CREAM = "#f8f0dc", PINK = "#d6486e";
const BTN = [["talk", "Talk", "#f0b0b8"], ["touch", "Touch", "#f7c8a0"], ["give", "Give", "#fae296"], ["act", "Interact", "#a8d6c4"]];
const SAVE_KEY = "june-enh.save.v1";      // June (Enhanced): its own save, apart from the main game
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
    o.dev = Object.assign({ pace: "real", overlay: false }, s.dev); return dropOld(o); } } catch (e) {}
  return null;
}
// menu clean-up (22 Dec): these switches are gone from Settings, so a save that still has one on doesn't get stuck with it
function dropOld(o) {
  if (o.tg && !TABLE_GAMES[o.tg.k]) o.tg = null; if (o.games) delete o.games.cards;          // plain rummy was only here for an hour (24 Dec): strip rummy is the rummy
  if (o.enh) { delete o.enh.sprites; if (o.enh.off) { o.enh.off = false; if (o.brain) o.brain.limit = 0; } }       // the old 2D look; the old Talk list
  if (o.brain && o.brain.off) { o.brain.off = false; o.brain.limit = 0; }                                            // the fixed schedule: 0 thoughts a day = simple rules
  return o;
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
  const fz = S.frozen || thawing(now); if (fz) return Object.assign({}, fz.p, { a: Object.assign({}, ACTIVITIES[fz.p.act], fz.p.a) });          // frozen: exactly as she was
  const { dow, min, dom } = juneInfo(now);
  let act = scheduleFor(dow).find(r => min >= r[0] && min < r[1])[2];
  const ha = holAct(now); if (ha) act = ha;          // the part of a holiday that has its own place (midnight, fireworks, trick-or-treaters, the feast)
  if (S.ateOut && now < S.ateOut && (act === "supper" || act === "dinner")) act = "evening";      // they ate on their date
  const bs = brainSlot(now, act);           // phase 2: her own choice (or a place you asked her to go) in her free time
  if (bs) act = bs.act;
  let a = ACTIVITIES[act];
  if (bs && bs.doing) a = Object.assign({}, a, { doing: bs.doing });
  let view = bs ? bs.view : a.view, spot = bs ? bs.spot : a.spot, awake = a.awake !== false;
  const om = ha ? Math.max(H(7), Math.min(H(20), min < H(4) ? H(20) : min)) : min;          // up late for the holiday: still in her dress
  const od = holDate(now), hd = ha || holPast12(now);
  let outfit = holDress(now, shopPick(scheduledOutfit(hd ? od.getDay() : dow, om, hd ? od.getDate() : dom), dow, om, dom, now));
  if (S.outfitReq && now < S.outfitReq.until) outfit = S.outfitReq.oid;
  if (!awake && now < S.awakeUntil) { awake = true; spot = "bed"; }
  if (S.fadeBed && now < S.fadeBed.until) { act = "bedtime"; a = ACTIVITIES.bedtime; view = "bedroom_bed"; spot = "bed"; awake = true; }
  else if (S.called && now < S.called.until && awake) {
    act = "called"; a = { doing: "with you", face: "happy" }; view = S.called.view; spot = "stand";
  }
  const tg = awake && !(S.fadeBed && now < S.fadeBed.until) ? togetherNow(now) : null;          // shop: what he asked her to do with him
  if (tg) { act = tg; a = ACTIVITIES[tg]; view = a.view; spot = a.spot; }
  if (act === "records" && S.record && !S.record.on) spot = "hifi";          // she puts the record on first
  if (S.rummy && now < S.rummy.until && awake && !(S.fadeBed && now < S.fadeBed.until)) {        // strip rummy on the couch
    act = "rummy"; a = ACTIVITIES.rummy; view = a.view; spot = a.spot; outfit = S.rummy.outfit;
  }
  if (awake && gameSeat(now, ha) && !(S.fadeBed && now < S.fadeBed.until)) { act = "tablegame"; a = gameDoing(); view = a.view; spot = a.spot; }          // checkers or cards at the dining table (24 Dec)
  if (act === "tablegame" && OUTFITS[outfit].night) outfit = scheduledOutfit(dow, Math.max(H(7), Math.min(H(20), min)), dom);          // dressed for the table: no games in her nightclothes
  const sh = showerPlan(now, act, outfit, !!bs); if (sh) ({ act, a, view, spot } = sh);          // her shower (22 Dec)
  const sp = spotOf(view, spot);
  if (sp.mattress !== undefined && (!OUTFITS[outfit].night || OUTFITS[outfit].lg)) outfit = scheduledOutfit(dow, H(23), dom);
  if (OUTDOORS.has(man.rooms[view].room) && OUTFITS[outfit].night && !(S.dare && S.dare.oid === outfit && now < S.dare.until)) outfit = scheduledOutfit(dow, Math.max(H(7), Math.min(H(20), min)), dom);     // never out in her nightie: the neighbours
  if (act === "hangwash" && holToday(now) === "july4") { act = "yardsit"; a = ACTIVITIES.yardsit; spot = a.spot; }          // no wash on the line on the Fourth
  if (OUTDOORS.has(man.rooms[view].room) && wxCoat(now) && !HOL_COSTUMES[outfit]) outfit = "wintercoat";          // into her coat, hat and boots before she goes out in the cold (her Halloween costume stays on)
  if (act === "hangwash" && OUTFITS[outfit].lg) { act = "dareout"; a = { doing: "standing very still and hoping nobody looks over the fence", face: "bashful" }; spot = "stand"; }      // no chores in her lingerie: she's far too mortified
  return { act, a, view, spot, awake, outfit, min, busy: !!a.busy && act !== "called" };
}
// he dared her (22 Dec): she's outside in a private outfit because he asked. S.dare = { oid, until, said, n, next }
const canDare = (oid, tier) => !!OUTFITS[oid] && !wxTooCold() && tier >= (OUTFITS[oid].lg ? DARE_TIER.lg : DARE_TIER.night);
const dared = now => !!(S.dare && now < S.dare.until && vis && vis.outfit === S.dare.oid && OUTDOORS.has(man.rooms[vis.view].room));
function dareTick(now, p) {          // back indoors: it's over, and she has a word to say about it
  if (!S.dare) return;
  if (!OUTDOORS.has(man.rooms[p.view].room) || now > S.dare.until) { S.dareAfter = S.dare.said ? now : 0; S.dare = null; save(); return; }
  if (!dared(now) || vis.mode !== "idle" || dlg.cur || dlg.queue.length || menu || chatOn || fade || held(now) || (wash && wash.hold !== null)) { S.dare.next = Math.max(S.dare.next || 0, now + 25000); return; }
  if (S.dare.said && now > (S.dare.next || 0) && (S.dare.n || 0) < 5) { S.dare.n = (S.dare.n || 0) + 1; S.dare.next = now + 45000 + Math.random() * 45000; sayAll(steps(pickFrom("dare_fidget", DARE.fidget))); }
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
  // a slow or dropped connection retries each file a few times before giving up
  const retry = async (f, n = 4) => { for (let k = 0; ; k++) { try { return await f(k); } catch (e) { if (k >= n - 1) throw e; await new Promise(r => setTimeout(r, 600 * (k + 1))); } } };
  const bust = (src, k) => k ? src + (src.includes("?") ? "&" : "?") + "r=" + Date.now() : src;
  man = await retry(async k => { const r = await fetch(bust("assets/manifest.json", k)); if (!r.ok) throw new Error("manifest " + r.status); return r.json(); });
  const img = src => retry(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("couldn't fetch " + src)); i.src = bust(src, k); }));
  const lazy = new Set(man.lazy || []);          // the old drawings of June (23 Dec): only fetched if one is ever needed (sheetOf)
  sheets = await Promise.all(man.sheets.map((n, i) => lazy.has(i) ? null : img("assets/" + n)));
  await loadDates(img, retry);
  thingSpots(); radioSpots(); showerSpots();
  shopBoot();
  if (window.JuneDecor) for (const s of JuneDecor.sets) if (s.boot) s.boot();          // holidays (22 Dec): their spots and things
  fontImg = await img("assets/font.png");
  img("assets/light_masks.png").then(i => { if (window.JuneLight) JuneLight.setMasks(i, man.order); return img("assets/light_masks_shop.png"); }).then(i => { if (window.JuneLight) JuneLight.setShopMasks(i, man.shop.rooms); return window.JuneDecor && JuneDecor.boot(img); }).catch(() => {});      // lighting (21 Dec): without it the rooms draw as before
  if (window.JuneWeather) img("assets/sheet_weather.png").then(async i => JuneWeather.load(i, await (await fetch("assets/weather.json")).json())).catch(() => {});      // weather (22 Dec): without it the yard stays as painted
  const now = Date.now();
  S = load(now); if (!S && realSave()) { S = realSave(); save(); try { localStorage.removeItem(REAL_KEY); } catch (e) {} } if (!S) { S = newSave(now); S.unsure = true; }
  mendTimes();          // nothing on this device: maybe her account has the game (cloudSync)
  cloud.base = playedOf(S); shopApply(); if (window.JuneDecor) JuneDecor.refresh();
  arrive(clock());
  resize(); addEventListener("resize", resize);
  cv.addEventListener("pointerdown", onTap);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { save(); cloudHide(); } else { if (playedOf(S) <= cloud.base) cloud.from = Date.now(); arrive(clock()); cloudSync(); } });
  for (const k of ["pointerdown", "keydown", "change"]) addEventListener(k, cloudPlayed, true);
  setInterval(cloudTick, 5000);
  setupSettings(); setupDev(); setupChat(); setupMind(); setupPersona();
  setTimeout(() => { if (!sampleChecked && !sampleFn) sampleChecked = true; }, 25000);
  readyGate.t0 = performance.now();          // small fixes (21 Dec): the loading screen stays up until her 3D body is drawn (readyTick)
  requestAnimationFrame(frame);
}

// on opening the game: pay, neglect, reunion
function arrive(now) {
  if (S.frozen) {          // time and pay go on, she doesn't notice a thing
    const got = (now - S.lastPay) / HOUR * PAY_PER_HOUR, gone = now - S.lastSeen; payUp(now); if (got >= 0.5 && gone > 30 * MIN) showToast(`You earned ${money(got)} while away.`, 3500);
    S.lastSeen = now; vis = null; snapJune(now); save(); return;
  }
  if (S.date && now - S.lastSeen > 3 * HOUR) dateHome(now, true);        // left in the middle of a date a long time ago: they're home
  const away = now - S.lastSeen;
  const earned = (now - S.lastPay) / HOUR * PAY_PER_HOUR;
  payUp(now);
  if (away > 12 * HOUR) addLove(-Math.min(30, (away - 12 * HOUR) / (2 * HOUR)));
  if (away > 72 * HOUR) S.mood = { kind: "anxious", left: 4 };
  else if (away > 24 * HOUR) S.mood = { kind: "pouty", left: 3 };
  if (S.intro && earned >= 0.5 && away > 30 * MIN) showToast(`You earned ${money(earned)} while away.`, 3500);
  if (away > 30 * MIN) { const B = brain(); needsCatchUp(S.lastSeen, now); if (!B.off) B.awayFrom = B.awayFrom || S.lastSeen; }   // phase 2: her day while you were gone
  if (!S.homeAt || away > 30 * MIN) { S.homeAt = now; if (S.intro) logDid(`${himName()} came home (he'd been away about ${agoText(away)}).`, now); }      // true to events (23 Dec): since when he's been in the house
  S.lastSeen = now;
  if (!S.intro) { INTRO.forEach(t => say(null, t, "")); S.intro = true; }   // the story first, then her hello
  vis = null; snapJune(now);
  save();
}

// ---------------------------------------------------------------- drawing helpers
// a sheet of her old drawings: they only stand in while her 3D body can't be shown, so they're fetched the first time one is asked for
const sheetAsked = {};
function sheetOf(i) {
  if (!sheets[i] && !sheetAsked[i]) { const im = sheetAsked[i] = new Image(); im.onload = () => { sheets[i] = im; }; im.onerror = () => setTimeout(() => { delete sheetAsked[i]; }, 5000); im.src = "assets/" + man.sheets[i]; }
  return sheets[i];
}
function blit(r, x, y) { const im = r.wx || sheetOf(r[0]); if (im) ctx.drawImage(im, r[1], r[2], r[3], r[4], x, y, r[3], r[4]); }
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

// ---------------------------------------------------------------- frozen (person, 24 Dec): Settings > Calendar > Freeze June
// She stops exactly where she is. The clock, the weather, the days and his pay go on; her needs, her love, her moods and her memories don't move.
//   S.frozen = { at, p: what plan() said at that moment }   S.thaw = { at, ms } she still has to say how odd she feels   thawed (this visit): she says it before she moves on
let thawed = null;
function thawing(now) { if (thawed && (now > thawed.until || (now > thawed.from + 1500 && !dlg.cur && !dlg.queue.length))) thawed = null; return thawed; }
function freezeBlocked(now) { return !!(dating() || SH.ph || fade || tableOn() || chatBusy || reactPending || carry || held(now) || now < (S.awayUntil || 0) || !S.intro); }
function freezeJune() {
  const now = clock(); if (S.frozen) return true; if (freezeBlocked(now)) return false;
  const p = plan(now); S.frozen = { at: now, p: { act: p.act, view: p.view, spot: p.spot, awake: p.awake, outfit: p.outfit, min: p.min, busy: p.busy, a: { doing: p.a.doing, face: p.a.face } } };
  if (chatOn) closeChat(); dlg.queue = []; dlg.cur = null; menu = null; bubble = null; thawed = null; greetDue = false; blinkUntil = 0; fx = {}; parts = [];
  save(); cloudForce(); return true;
}
function unfreezeJune() {
  const f = S.frozen; if (!f) return; const now = clock(), ms = Math.max(0, now - f.at), B = brain(), seen = herHere();
  S.frozen = null; S.thaw = { at: now, ms }; S.lastSeen = S.homeAt = now;
  B.needsAt = B.lastWith = now; B.awayFrom = 0; B.greetLine = null; if (ms > 2 * HOUR) { B.cur = null; B.pos = null; }
  for (const m of memsArr()) if (m.layer === "recent") B.recall[m.id] = now;          // what she'd have forgotten meanwhile stays a week longer
  const L = S.own && S.own.life; if (L && L.at) L.at += ms;
  if (holDate(now).getFullYear() > holDate(f.at).getFullYear()) holS().mid = holDate(now).getFullYear();          // no "you missed midnight"
  if (seen && f.p.awake) { thawed = { from: now, until: now + 60000, p: f.p }; thawGreet(f.p); }          // she says it where she stands, then goes on with the day it is now
  else snapJune(now);
  save(); cloudForce();
}
function thawGreet(p) {
  if (!S.thaw || !p.awake || dlg.cur || dlg.queue.length) return false;
  const late = clock() - S.thaw.at > 30 * MIN; S.thaw = null;
  sayAll(steps(pickFrom(late ? "thaw_late" : "thaw", late ? THAW.late : THAW.now))); logDid("June came over dizzy for a moment, and then it passed. She doesn't know why.", clock()); save(); return true;
}
function frozenNote() { menu = null; showToast("June is frozen. You can unfreeze her in Settings > Calendar.", 3000); }
const THAW = {
  now: [
    [["surprised", "Oh! ...The room went round, just then."], ["neutral", "Give me a second. ...There. It's gone."], ["happy", "Now, where was I?"]],
    [["anxious", "Ooh. I've come over all funny."], ["bashful", "Like I stood up too fast. ...No, I'm all right."], ["happy", "I'm fine! Don't look so worried."]],
    [["sleepy", "Hm? ...Did I drop off?"], ["neutral", "My head's full of cotton wool."], ["happy", "...It's cleared. How silly."]],
    [["surprised", "That's odd. I had the strangest feeling, like I'd missed a stair."], ["happy", "Well! It's passed. What were we saying?"]],
    [["neutral", "Has the light moved? I could have sworn..."], ["anxious", "Oh, I'm a bit dizzy."], ["happy", "There. All better. I probably want a cracker."]],
  ],
  late: [
    [["neutral", "I had the oddest dizzy spell a while ago."], ["happy", "It went as quick as it came. I'm right as rain now."]],
    [["bashful", "I came over all funny earlier. Like I'd lost my place in a book."], ["happy", "I've found it again. Hello, you."]],
  ],
};

// ---------------------------------------------------------------- June on screen
function spriteKey(outfit, dir, pose) { return `${outfit}|${dir}|${pose}`; }
function snapJune(now) {
  if (dating()) { vis = null; return; }          // out on a date: nobody's home
  const p = plan(now);
  if (now < (S.awayUntil || 0)) { vis = null; return; }      // v4: she stepped out (freshening up); she walks back in later
  vis = p.view === S.view && !coatWait(p, now, true) ? { view: p.view, spot: p.spot, outfit: p.outfit, act: p.act, mode: "idle" } : null;
  wash = washing() ? washNew(1, 2, "up") : null;          // you walk in while she's at it: the sheet's up, two to go
  showerSnap();
  if (vis) greet(p);
}
function greet(p) {
  if (S.frozen) return;
  if (gameOn()) { greetDue = false; return; }          // in the middle of a game at the table: the day's hello keeps till later
  if (Date.now() < greetHold) { greetDue = true; return; }          // he may only be passing through (greetTick)
  if (showerGreet(p)) return;
  if (thawGreet(p)) return;
  if (window.JuneDecor && JuneDecor.greet(p)) return;
  if (p.awake && dared(clock()) && !S.dare.said && !dlg.cur && !dlg.queue.length) { S.dare.said = true; sayAll(steps(pickFrom("dare_back", DARE.back))); return; }
  if (p.awake && S.dareAfter && !dlg.cur && !dlg.queue.length) { const late = clock() - S.dareAfter > 60 * MIN; S.dareAfter = 0; if (!late) { sayAll(steps(pickFrom("dare_after", DARE.after))); return; } }
  const key = p.act + "|" + juneInfo(clock()).dom;
  if (dlg.cur || dlg.queue.length) return;
  if (holGreet(p)) { S.greeted = key; return; }
  if (S.greeted === key) return;
  if (S.brain && S.brain.awayFrom && !S.brain.off && S.brain) return;     // phase 2: her catch-up decides what she says first
  S.greeted = key;
  if (S.brain && S.brain.greetLine && p.awake) {          // phase 2: what she decided to say while you were away
    const g = S.brain.greetLine; S.brain.greetLine = null;
    say(S.mood ? S.mood.kind : "beaming", g, "June", "hop"); chatLog("j", g); return;
  }
  if (S.mood && p.awake) { sayAll(steps(pickFrom("reunion_" + S.mood.kind, REUNION[S.mood.kind], ctxFor(clock())))); return; }
  if (tryInitiate(p)) return;
  if (holDayHello(p)) return;
  if (wxHello(p)) return;
  const g = p.awake && (beenHome(clock()) && GREET_HOME[p.act] || GREET[p.act]);          // (no "you're home!" when he's been here all along)
  if (g) { const all = fitting(poolOf(g, 0), ctxFor(clock())), ok = all.filter(([, l]) => !untrue(lineText(l), clock())); sayAll(steps(drawLine("@greet_" + p.act, ok.length ? ok : all))); }
}
// she makes the first move (Head over heels): now and then, when you come to her, she asks first.
// "Let her lead you away" then shows in Interact for INITIATE.minutes.
function tryInitiate(p) {
  const now = clock();
  if (!p.awake || p.busy || (OUTFITS[p.outfit] || {}).shop || stageOf(S.love).tier < 3 || ["asleep", "sunday", "breakfast"].includes(p.act)) return false;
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
    home: Object.fromEntries(Object.keys(SHOP_HOME).filter(homeHas).map(k => [k, true])), homeOwn: S.home || {}, wardrobe: wardrobe(), cake: cakeOn(now),
    lgOwned: lgState().owned.length, lgGarters: lgState().garters.length, lgWearing: lgState().wearing, seen: S.seen, invite: !!(S.invite && now < S.invite.until), kissWoke: !!(S.kissWoke && now < S.kissWoke),
    ...dressCtx(p.outfit, p.act, now) };
}
// v4 (person, 12 Dec): what a line may take for granted. See CONTEXT_RULES in data.js.
function dressCtx(oid, act, now) {
  const o = OUTFITS[oid] || {}, L = lgState(), { min, dow } = juneInfo(now), hol = holToday(now);
  const day = !o.night && !o.lg, cooking = COOKING.includes(act);
  const tod = min < H(5) ? "night" : min < H(11) ? "morning" : min < H(14) ? "midday" : min < H(17) ? "afternoon" : min < H(21) ? "evening" : "night";
  const nx = scheduleFor(dow).find(r => r[0] > min);
  return { dayDress: day, nightwear: !!o.night && !o.lg, lgOut: !!o.lg, lgOnly: oid === "lingerie", chemise: oid === "chemise", robe: oid === "robe",
    sunday: oid.startsWith("sunday"), apron: oid === "housedress" || (day && cooking), skirt: (day && !o.pants) || oid === "nightgown",
    shoes: day, slippers: !!o.night && !o.lg, bare: !!o.lg, stockings: !!L.garter, set: L.wearing, cooking, tod, dow,
    next: nx ? nx[2] : "asleep", today: todayLog(now).ev, hol, worn: oid, holSoon: holSoon(now), costume: holCostumeOf(now), keeps: Object.keys(HOL_KEEPS).filter(k => holKeeps()[k] && holKeeps()[k].up).length };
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
// tables (22 Dec): a seat behind a table has `via` (the x of the way round it) and `front` (the table, drawn over her).
// She walks round by the way in, never through the table, and the table hides her whenever she's behind it.
const TABLE_LINE = { dining: 204, study: 206 };          // the table's own front row on the floor
function tableOf(view) {
  const sp = man.rooms[view].spots.sit;
  return sp && sp.via && sp.front && TABLE_LINE[view] ? { via: sp.via, line: TABLE_LINE[view], front: sp.front } : null;
}
const behindTable = (T, x, f) => !!T && x > T.via + 1 && f < T.line - 0.5;
function roundTable(T, at, gx, gf) {        // where to walk next, from `at` to [gx, gf]
  if (!T) return [gx, gf];
  const goal = behindTable(T, gx, gf), here = behindTable(T, at.x, at.f);
  if (goal && !here && Math.abs(at.f - gf) > 0.6) return [T.via, gf];
  if (goal) return [gx, gf];
  if (here) return [T.via, at.f];
  return at.f < T.line - 0.5 && gx > T.via + 1 ? [T.via, T.line] : [gx, gf];
}
function juneDraw(now) {
  // returns {key, x, y, sprite, face, front overlay} for the frame
  if (!vis) return null;
  const p = plan(now);
  const sp = vis.mode === "idle" ? spotOf(vis.view, vis.spot) : null;
  let dir, pose, x, feet, placed = false, walk = null;
  if (vis.mode === "in" || vis.mode === "out") {
    const fr = Math.floor(now / 170) % 4 + 1;
    dir = vis.mode === "in" ? "back" : "front"; pose = "walk_" + fr; x = vis.x; feet = vis.feet;
    if (vis.mode === "out" && behindTable(tableOf(vis.view), x, feet)) walk = "left";
  } else {
    dir = sp.view; pose = sp.pose; x = washing() && wash ? wash.x : sp.x; feet = sp.feet;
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
  // phase 8 (person, 19 Dec): she never jumps from one place to another. Where she actually is (vis.at) walks toward
  // where she should be (her spot, or where a scene places her) at walking pace; the pose waits until she gets there.
  if (vis.mode === "idle" && sp) {
    const bed = sp.mattress !== undefined && !placed;
    const appr = bed ? spotOf("bedroom_bed", "stand") : null;
    const adj = bed ? [0, 0] : stageAdj(vis.view, vis.spot, placed);
    const gx = (bed ? appr.x : x) + adj[0], gf = (bed ? appr.feet : feet) + adj[1];
    if (!vis.at || vis.at.view !== vis.view) vis.at = { view: vis.view, x: gx, f: gf, t: now };
    const k = Math.min(0.1, Math.max(0, (now - vis.at.t) / 1000)); vis.at.t = now;
    const [wx, wf] = bed ? [gx, gf] : tubWay(vis.view, vis.at, roundTable(tableOf(vis.view), vis.at, gx, gf));
    const ddx = wx - vis.at.x, ddf = wf - vis.at.f, dist = Math.hypot(ddx, ddf);
    if (dist > 0.6 || wx !== gx || wf !== gf) {
      walk = Math.abs(ddx) >= Math.abs(ddf) * 1.2 ? (ddx > 0 ? "right" : "left") : ddf < 0 ? "away" : "toward";
      if (!stageBusy(now) && !heldUp(now)) { const st = Math.min(dist, WALK_PX_S * k); if (dist > 0) vis.at.x += ddx / dist * st; if (dist > 0) vis.at.f += ddf / dist * st; }
      if (dist <= 0.6) { vis.at.x = wx; vis.at.f = wf; }          // at the corner: on to the next stretch
    } else { vis.at.x = gx; vis.at.f = gf; }
    if (walk) { x = vis.at.x; feet = vis.at.f; placed = true; }            // walking: drawn right where she is (no spot offset)
    else if (!bed) { x = vis.at.x - adj[0]; feet = vis.at.f - adj[1]; }
    if (walk) { dir = walk === "away" ? "back" : "front"; pose = "walk_" + (Math.floor(now / 170) % 4 + 1); }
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
    else if (dared(now)) face = "bashful";
    else if (vis.act === "called") face = "happy";
    else face = s.face;
    if (face === "neutral" && now < blinkUntil) face = "blink";
  }
  if (vis.mussed && /walk_/.test(pose)) { if (face) face = man.faces.glow ? "glow" : face; }    // v4: still flushed and mussed as she walks off
  const pats = rl ? rl.pats : lgPatches(vis.outfit, key);
  if (vis.mussed && man.lg[key + "|mussed"]) pats.push(man.lg[key + "|mussed"]);
  if (wearsBracelet(now) && man.lg[key + "|br"]) pats.push(man.lg[key + "|br"]);
  // phase 8: her 3D body, when its frames are ready (the old sprite shows meanwhile, and for scenes not rebuilt yet)
  let face3 = now < dlg.faceUntil && dlg.face ? dlg.face : poseOverride && now < poseOverride.until ? null : face;
  if (vis.mussed && /walk_/.test(pose) && man.faces.glow) face3 = "glow";
  if (vis.mode === "idle" && !p.awake) face3 = null;            // asleep: the move's own closed eyes
  if (poseOverride && poseOverride.faces3 && now < poseOverride.until) face3 = poseOverride.faces3[Math.min(poseOverride.faces3.length - 1, Math.floor((now - poseOverride.t0) / poseOverride.step))];
  const rock = rockNow(sp, now);
  const st = stageFrame({ dir, pose, x, feet, tx, ty, ox, oy, sp, placed, p, walk }, now);
  return { s, tx, ty, face, sp, feet: feet + oy, front: tableFront(), rock, lg: pats, stage: st, face3, blink: now < blinkUntil };
}

function tableFront() {
  const T = tableOf(vis.view); if (!T) return null;
  const at = vis.mode === "idle" ? vis.at : { x: vis.x, f: vis.feet };
  return at && behindTable(T, at.x, at.f) ? T.front : null;
}
// the porch rocker rocks while she sits in it: 0, 1 or 2 px down and back; her feet stay on the boards
const ROCK_MS = 3600;
let rocker = { from: 0, k: 0, t: 0 };
function rockNow(sp, now) {
  const r = man.rooms[vis.view].rock; if (!r) return null;
  const sit = !!sp && sp.uses === "chair" && vis.mode === "idle" && on3D() && !!stg && stg.cat === "sit_f" && stg.idx >= stg.chain.length && !stageHeld;
  if (sit) { if (!rocker.from) rocker.from = now; rocker.k = Math.round(1 - Math.cos((now - rocker.from) / ROCK_MS * 2 * Math.PI)); rocker.t = now; }
  else { rocker.from = 0; if (rocker.k && now - rocker.t > 150) { rocker.k--; rocker.t = now; } }          // she gets up: it settles
  return { r, k: rocker.k, sit };
}
function updateJune(now, dt) {
  const p = plan(now); dareTick(now, p);
  if (!vis) {
    if (now < (S.awayUntil || 0)) return;          // she's off freshening up
    if (p.view === S.view && !coatWait(p, now)) {                      // she walks in from under the dialogue box
      const t = spotOf(p.view, p.spot);
      const stand = t.mattress !== undefined ? spotOf("bedroom_bed", "stand") : t;
      vis = { view: p.view, spot: p.spot, outfit: p.outfit, act: p.act, mode: "in", x: stand.via || stand.x, feet: BOT + 150, target: stand.feet };
      if (stand.via) vis.target += stageAdj(vis.view, vis.spot)[1];          // she comes in beside the table, then walks round behind it
    }
    return;
  }
  if (vis.mode === "in") {
    vis.feet -= dt * 0.045;
    if (vis.feet <= vis.target) {
      const done = pendingArrive; pendingArrive = null;
      vis.mode = "idle"; vis.spot = p.spot; vis.act = p.act; vis.outfit = p.outfit;
      vis.at = { view: vis.view, x: vis.x, f: vis.target, t: now };          // phase 8: from here she walks on to her exact place
      if (done) done(now); else greet(p);
      brainArrived(p);
    }
    return;
  }
  if (vis.mode === "out") {
    if (stageBusy(now) || heldUp(now)) return;            // phase 8: she stands up / turns round before she walks off
    const T = tableOf(vis.view);
    if (behindTable(T, vis.x, vis.feet)) { vis.x = Math.max(T.via, vis.x - dt * WALK_PX_S / 1000); return; }       // out from behind the table first
    vis.feet += dt * 0.05;
    if (vis.feet > BOT + 170) { const after = vis.after; vis = null; if (after) after(now); }
    return;
  }
  // idle: has her plan moved on?
  if ((p.view !== vis.view || p.spot !== vis.spot || p.act !== vis.act) && washing() && washStay(now)) return;      // she finishes the piece in her hands first
  if (p.view !== vis.view) {
    poseOverride = null; fx = {};
    const sp = spotOf(vis.view, vis.spot);
    const start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
    const at = vis.at && vis.at.view === vis.view && sp.mattress === undefined ? vis.at : null;      // phase 8: from where she really is
    vis = { view: vis.view, outfit: vis.outfit, mode: "out", x: at ? at.x : start.x, feet: at ? at.f : start.feet };
    return;
  }
  if (p.spot !== vis.spot || p.act !== vis.act) { vis.spot = p.spot; vis.act = p.act; greet(p); }
  vis.outfit = p.outfit;
}

// ---------------------------------------------------------------- holidays and special days (22 Dec). Data and lines: holidays.js.
// S.hol = { own: { birthday, anniversary }, said: { key: 1 }, mid: year of the last midnight kiss, eggs: { y, got } }
// Pictures: assets/sheet_holidays.png + man.hol (tools/export_holidays.py). The day turns over at 4 AM, hers.
const MONTHS = "January February March April May June July August September October November December".split(" ");
const holS = () => fillIn(S.hol || (S.hol = {}), { said: {}, mid: 0, eggs: null });
const holOwn = () => holS().own || (S.hol.own = { birthday: HOL_DEFAULT.birthday.slice(), anniversary: HOL_DEFAULT.anniversary.slice() });
const HOL = { candles: 0, smoke: 0, conf: null, bang: [], next: 0, heard: {} };          // (this visit only)
const holDate = now => juneDate(now - 4 * HOUR);
let holMemo = { k: "" };
function holState(now) {          // worked out once a day (and when a date in Settings changes)
  const d = holDate(now), k = d.toDateString() + JSON.stringify(holOwn()); if (holMemo.k === k) return holMemo;
  return holMemo = { k, id: holidayOn(d, holOwn()), art: holidayArt(d, holOwn()), ahead: holidaysAhead(d, holOwn()), y: d.getFullYear() };
}
const holToday = now => S ? holState(now).id : null;
// after midnight on New Year's Eve it's already New Year's Day, though her day hasn't turned over yet
const holPast12 = now => holToday(now) === "newyear_eve" && juneInfo(now).min < H(4);
function holAct(now) {
  const id = holToday(now); if (!id) return null; const m0 = juneInfo(now).min, m = m0 < H(4) ? m0 + H(24) : m0;
  const t = HOL_TIMES.find(q => q[0] === id && m >= q[1] && m < q[2]); return t ? t[3] : null;
}
// dressed up from late afternoon on the romantic days (the turquoise dress she keeps for evenings out)
const holCostumeOf = now => holCostume(holState(now).y, hash32(S.seed + "|costume"));          // her pick this year
const holSoon = now => { const h = holState(now); return h.ahead.some(a => a[1] === "halloween") || (h.id === "halloween" && juneInfo(now).min >= H(4) && juneInfo(now).min < HOL_COSTUME_FROM); };
function holDress(now, o) { const id = holToday(now), h = HOLIDAYS[id];
  if (id === "halloween" && !(OUTFITS[o] || {}).night && (juneInfo(now).min >= HOL_COSTUME_FROM || juneInfo(now).min < H(4))) return holCostumeOf(now);
  const own = holOutfit(id), m = juneInfo(now).min; if (own && !(OUTFITS[o] || {}).night && (m >= (HOL_OUTFITS[own].from || 0) || m < H(4))) return own;          // the outfit she keeps for this day (23 Dec)
  return h && h.dressy && !(OUTFITS[o] || {}).night && o !== "christmas" && (juneInfo(now).min >= H(16) || juneInfo(now).min < H(4)) ? "sunday_turquoise" : o;
}
function holText(now, pre) {          // for her chat and her thoughts
  const h = holState(now), out = [];
  if (holPast12(now)) out.push("It's just past midnight: a brand new year has begun. The gold streamers and the HAPPY NEW YEAR banner are up. " + (holS().mid === h.y ? "You and he kissed at midnight." : "You haven't had your midnight kiss yet."));
  else if (h.id) out.push(HOLIDAYS[h.id].fact);
  if (h.ahead.length && !holPast12(now)) { const [n, id] = h.ahead[0]; out.push(`Coming up ${n === 1 ? "tomorrow" : `in ${n} days`}: ${HOLIDAYS[id].soon}.`); }
  if (holSoon(now)) out.push(`You're sewing yourself a Halloween costume: ${HOL_COSTUMES[holCostumeOf(now)].short}. You picked it yourself, you put it on at three on Halloween afternoon, and until then it's a surprise: give him hints, but don't tell.`);
  else if (h.id === "halloween") out.push(`You sewed and picked your own costume this year: ${HOL_COSTUMES[holCostumeOf(now)].short}.`);
  const own = !holPast12(now) && holOutfit(h.id); if (own) out.push(`You have a special outfit that you only wear on this day${HOL_OUTFITS[own].from ? ", from four o'clock on" : ""}, and you're proud of it: ${HOL_OUTFITS[own].short}.`);
  if (h.id === "easter") out.push(`He has found ${holEggs(now).length} of the 5 eggs you hid around the house so far.`);
  if (holS().treat && !S.date) out.push("He won a date on you (the slip of paper in the last Easter egg): the next date you two go on is your treat, from your grocery change.");
  const kept = Object.keys(HOL_KEEPS).filter(k => holKeeps()[k]); if (kept.length) out.push(`In your little keepsake case on the sewing room wall you keep, from days with him: ${kept.map(k => HOL_KEEPS[k].what.replace("you gave her", "he gave you").replace("her birthday", "your birthday")).join(", ")}.`);
  return out.length ? pre + out.join(" ") : "";
}
function holGreet(p) {          // the first thing she says on the day
  const now = clock(), h = holState(now), q = holS();
  if (!p.awake || S.date || (dlg.cur || dlg.queue.length)) return false;
  const past = holPast12(now), once = (k, lines, mem) => { const key = h.y + k; if (q.said[key]) return false; q.said[key] = 1; for (const o of Object.keys(q.said)) if (parseInt(o) < h.y - 1) delete q.said[o];
    sayAll(steps(pickFrom("hol_" + k, lines, ctxFor(now)))); if (mem) addMemory(mem, 6, "game"); if (S.brain) S.brain.greetLine = null; save(); return true; };
  if (past) return q.mid !== h.y && juneInfo(now).min > 1 ? once("newyear_missed", HOL_MISSED) : false;
  if (h.id === "easter" && holEggs(now).length === 5 && once("eggs", HOL_EGGS_DONE)) { holKeep("easter"); return true; }
  if (h.id && !(h.id === "newyear_eve" && juneInfo(now).min >= H(23, 58))) {
    const k = h.id === "halloween" && OUTFITS[p.outfit].costume && HOL_COSTUMES[p.outfit];          // dressed up: she shows it off first
    if (k) return !q.said[h.y + "costume"] && (q.said[h.y + h.id] = 1, once("costume", k.hello, `It was Halloween. I dressed up as ${k.short.split(":")[0]} and gave out candy on the porch.`));
    return once(h.id, HOLIDAYS[h.id].hello, HOLIDAYS[h.id].memory);
  }
  const t = h.ahead[0]; return !!(t && t[0] === 1 && HOLIDAYS[t[1]].eve && juneInfo(now).min >= H(10)) && once(t[1] + "_eve", HOLIDAYS[t[1]].eve);
}
// for the rest of a special day, more than half of her hellos are about it (HOL_DAY, own_hol.js); what she does only on that day has hellos of its own
const specialDay = now => { if (holPast12(now)) return null; const d = holDate(now), k = (d.getMonth() + 1) * 100 + d.getDate(); return k === 1225 ? "christmas" : k === 1224 ? "xmaseve" : holToday(now); };
function holDayHello(p) {
  const now = clock(), id = specialDay(now), l = id && HOL_DAY[id]; if (!l || !p.awake || ["nyeve", "fireworks", "treats", "feast"].includes(p.act) || Math.random() > 0.6) return false;
  const c = ctxFor(now), ok = poolOf(l, 0).filter(([, q]) => fits(q, c) && !untrue(lineText(q), now)); if (!ok.length) return false;
  sayAll(steps(drawLine("@holday_" + id, ok))); return true;
}
function holGift(st, c) {          // the first present on the day gets a word of its own
  const g = HOLIDAYS[c.hol] && HOLIDAYS[c.hol].gift, t = todayLog(clock()); if (!g || t.said.holgift) return;
  t.said.holgift = 1; st.push(...steps(pickFrom("hol_gift_" + c.hol, g)));
}
// her keepsakes: S.hol.keep = { newyear: { at, up } }. She carries it to the sewing room herself, so it's only in the case once he's been elsewhere
const holKeeps = () => holS().keep || (S.hol.keep = {});
function holKeep(k) {          // true the first time
  const K = holKeeps(); if (!HOL_KEEPS[k] || K[k]) return false;
  K[k] = { at: clock(), up: 0 }; const n = Object.keys(K).length;
  showToast(n === 1 ? "A keepsake for the sewing room!" : `A new keepsake: ${n} of ${Object.keys(HOL_KEEPS).length}`, 3000);
  addMemory(`I put something by for my keepsake case in the sewing room: ${HOL_KEEPS[k].what.replace("you gave her", "he gave me").replace("her birthday", "my birthday").replace("your anniversary", "our anniversary")}.`, 6, "game"); save(); return n;
}
function holKeepAct(a, st, over) {          // the thing you did together today earns one
  const k = Object.keys(HOL_KEEPS).find(k => HOL_KEEPS[k].by.includes(a.id)); if (!k || !holKeep(k)) return;
  if (!over && HOL_KEEPS[k].says.length) st.push(...steps(pickFrom("hol_keep_" + k, HOL_KEEPS[k].says)));
}
const holKeepSay = k => holKeep(k) && HOL_KEEPS[k].says.length ? steps(pickFrom("hol_keep_" + k, HOL_KEEPS[k].says)) : [];          // (for christmas.js)
function holKeepLook() {          // "Look at her keepsakes together": one she hasn't talked about lately; a full case gets its own moment, once
  const K = holKeeps(), up = Object.keys(HOL_KEEPS).filter(k => K[k] && K[k].up);
  if (up.length === Object.keys(HOL_KEEPS).length && !K.full) { K.full = { at: clock(), up: 0 }; addMemory("My keepsake case is full: a whole year of the two of us.", 9, "game"); return HOL_KEEP_ALL; }
  const k = up.sort((a, b) => (K[a].seen || 0) - (K[b].seen || 0))[0]; if (!k) return null; K[k].seen = clock(); HOL.look = { view: S.view, k }; return pickFrom("hol_look_" + k, HOL_KEEPS[k].look);
}
function holKeepDraw() {
  const K = holKeeps(), E = man.hol.extra, ids = Object.keys(HOL_KEEPS);
  if (S.view !== "study") { for (const k of ids) if (K[k]) K[k].up = 1; return; }
  const up = ids.filter(k => K[k] && K[k].up); if (!up.length) return;
  const put = r => roomBlit(r.slice(0, 5), r[5], r[6]); put(E.case); up.forEach(k => put(E.keeps[k]));
  const c = E.case; hits.push({ x: c[5], y: c[6], w: c[3], h: c[4], fn: () => { HOL.look = { view: S.view, k: null }; } });
}
const cap1 = t => t[0].toUpperCase() + t.slice(1);
function holKeepClose() {          // the case up close, three times as big: tap a keepsake for its name, tap beside the case to put it away
  const L = HOL.look; if (!L) return; if (L.view !== S.view || menu || fade) { HOL.look = null; return; }
  const E = man.hol.extra, K = holKeeps(), ids = Object.keys(HOL_KEEPS), up = ids.filter(k => K[k] && K[k].up), c = E.case, Z = 3, X = 31, Y = 44;
  hits.push({ x: 0, y: 22, w: W, h: BOT - 22, fn: () => { HOL.look = null; } });
  ctx.fillStyle = "rgba(50,34,40,0.55)"; ctx.fillRect(0, 22, W, BOT - 22);
  const s0 = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  const big = (r, w = r[3], h = r[4]) => ctx.drawImage(sheets[r[0]], r[1], r[2], w, h, X + (r[5] - c[5]) * Z, Y + (r[6] - c[6]) * Z, w * Z, h * Z);
  big(c, c[3] - 1, c[4] - 1); up.forEach(k => big(E.keeps[k])); ctx.imageSmoothingEnabled = s0;          // (without the case's shadow on the wallpaper)
  ids.forEach((k, i) => { const x = X + (2 + (i % 3) * 12) * Z, y = Y + (2 + Math.floor(i / 3) * 14) * Z, w = 11 * Z, h = 12 * Z;
    if (L.k === k) { rect(x, y, w, 1, PINK); rect(x, y + h - 1, w, 1, PINK); rect(x, y, 1, h, PINK); rect(x + w - 1, y, 1, h, PINK); }
    hits.push({ x, y, w, h, fn: () => { L.k = k; } }); });
  const t = wrap(!L.k ? `June's keepsakes: ${up.length} of ${ids.length}` : up.includes(L.k) ? cap1(HOL_KEEPS[L.k].what) : "An empty place, for " + HOL_KEEPS[L.k].day, 160), h = t.length * 11 + 8;
  box(6, 184, 168, h, "#fff8ec", PINK); t.forEach((l, i) => text(l, 12, 189 + i * 11, INK));
}
const holEggs = now => { const q = holS(), y = holState(now).y; if (!q.eggs || q.eggs.y !== y) q.eggs = { y, got: [] }; return q.eggs.got; };
function holFind(i) {
  const now = clock(), got = holEggs(now); if (got.includes(i) || menu) return; got.push(i);
  const e = man.hol.extra.eggs[i]; for (let k = 0; k < 5; k++) parts.push({ kind: "spark", x: e[5] + 4 + (k - 2) * 3, y: e[6] + 3 - (k % 2) * 3, t0: now + k * 60, life: 700, vx: 0, vy: 0.012 });
  if (window.JuneAudio) JuneAudio.sfx("clink", 0.3);
  if (got.length < 5) showToast(`${HOL_EGGS[i][1].replace(/^\(|\)$/g, "")} ${got.length} of 5`, 2500);
  else { showToast("That's all five eggs!", 3000); addLove(paced(4, now)); holS().treat = 1; addMemory("He found all five Easter eggs I hid around the house, and won a date, my treat.", 6, "game"); }          // (holTick: she hugs him as soon as they're in the same room)
  save();
}
const msToMidnight = now => { const d = juneDate(now); return 86400000 - (((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 + d.getMilliseconds()); };
function holTick(now) {
  if (!S || document.hidden) return;
  const h = holState(now), q = holS();
  if (h.id === "newyear_eve" && !S.date && !fade && !rummyOn()) {          // the last ten seconds, and the kiss
    const left = msToMidnight(now), here = herHere() && plan(now).awake && spotOf(vis.view, vis.spot).mattress === undefined;
    if (left <= 14000 && here && !q.said[h.y + "count"]) { q.said[h.y + "count"] = 1; HOL.said = 0; menu = null; dlg.queue = []; dlg.cur = null; if (vis.act === "nyeve") S.called = { view: vis.view, until: now + 60000 }; if (left > 10900) sayAll(HOL_COUNT); }          // (she gets up off the couch to count)
    const n = Math.ceil(left / 1000);          // she counts out loud, one number a second, in time with the clock
    if (n >= 1 && n <= 10 && here && q.said[h.y + "count"] && HOL.said !== n) { HOL.said = n; menu = null; dlg.queue = []; say(n > 3 ? "happy" : "beaming", HOL_NUMBERS[n], "June", n === 10 || n === 5 ? "bounce" : ""); nextLine(now); }
    if (juneInfo(now).min === 0 && q.mid !== h.y && here && q.said[h.y + "count"]) {
      q.mid = h.y; menu = null; dlg.queue = []; dlg.cur = null; S.called = { view: vis.view, until: now + 60000 }; HOL.conf = now;
      if (window.JuneAudio) JuneAudio.sfx("register", 0.25);
      const kept = holKeep("newyear"); sayAll([...steps(pickFrom("hol_midnight", HOL_MIDNIGHT)), ...(kept ? steps(pickFrom("hol_keep_newyear", HOL_KEEPS.newyear.says)) : [])]); addLove(paced(8, now)); addMemory("At midnight on New Year's Eve he kissed me, and the new year started.", 9, "game"); save();
    }
  }
  if (h.id === "easter" && holEggs(now).length === 5 && !q.said[h.y + "eggs"] && herHere() && !menu && !fade && !dlg.cur && !dlg.queue.length && plan(now).awake) holGreet(plan(now));
  if (S.view === "backyard" && holAct(now) === "fireworks" && now > HOL.next) {          // the town's fireworks over the trees
    HOL.n = (HOL.n || 0) + 1; HOL.next = now + (HOL.n % 5 ? 900 + Math.random() * 1500 : 260);
    HOL.bang = HOL.bang.filter(b => now - b.t0 < 4000); HOL.bang.push({ x: 32 + (HOL.n * 53 + Math.random() * 30) % 122, y: 46 + Math.random() * 18, t0: now, c: (HOL.n * 2 + (HOL.n >> 2)) % 5, r: 18 + Math.random() * 9, k: Math.floor(Math.random() * 3) });
  }
}
// ---- drawing
function holDraw(now, LT, front) {
  const h = holState(now), A = man.hol; if (A && !front) holKeepDraw(); if (!A || !h.art) return;
  const o = A.days[h.art.art][S.view], re = !!((man.shop || {}).rooms || {})[S.view] && homeHas(man.shop.rooms[S.view].needs);
  const put = r => { if (r) roomBlit(r.slice(0, 5), r[5], r[6]); }, dark = !!(LT && LT.L && LT.L.dark);
  if (!front) {
    if (o) put(re ? o.back2 || o.back : o.back);
    if (h.id === "easter") A.extra.eggs.forEach((e, i) => { if (e[7] !== S.view || holEggs(now).includes(i)) return; put(e); hits.push({ x: e[5] - 7, y: e[6] - 7, w: 24, h: 24, fn: () => holFind(i) }); });
    if (h.art.art === "halloween" && S.view === "porch" && dark) A.extra.lit.porch.forEach((r, i) => holGlow(r, now, i));
    return;
  }
  if (!o || !o.front || !h.art.table) return;
  put(o.front);
  if (h.art.art === "halloween" && dark) A.extra.lit.dining.forEach((r, i) => holGlow(r, now, i + 2));
  const F = A.extra.flames[h.art.art]; if (!F) return;
  if (h.art.art === "birthday" ? HOL.candles && now - HOL.candles < 90000 : dark) F.forEach(([x, y], i) => { const k = Math.floor(now / 140 + i * 1.7) % 4; rect(x, y - 1, 1, 2, "#fff4c8"); rect(x, y - 2 - (k === 1 ? 1 : 0), 1, k === 1 ? 2 : 1, "#ffb84c"); if (k === 2) rect(x + 1, y - 1, 1, 1, "#ffcf70"); });
  if (h.art.art === "birthday" && now - HOL.smoke < 1800) F.forEach(([x, y], i) => { const t = (now - HOL.smoke) / 1800; ctx.fillStyle = `rgba(210,205,215,${.8 * (1 - t)})`; ctx.fillRect(x + Math.round(Math.sin(t * 6 + i)), y - 2 - Math.round(t * 12), 1, 3); });
}
function holGlow(r, now, i) { const k = .82 + .18 * Math.sin(now / 170 + i * 2) * Math.sin(now / 410 + i); ctx.globalAlpha = k; blit(r.slice(0, 5), r[5], r[6]); ctx.globalAlpha = 1; }
const HOL_FIRE = [["#ffe9a8", "#f2b94c"], ["#ffc4cc", "#e8586a"], ["#cfe4ff", "#6a9cf0"], ["#ffffff", "#c8d0e8"], ["#c8f4d8", "#5cc890"]];
let holSky = null;
function holFireworks(now) {
  const L = HOL.bang; if (!L.length || !L.some(b => now - b.t0 < 3200)) return;
  if (!holSky) { holSky = document.createElement("canvas"); holSky.width = W; holSky.height = BOT; }
  const g = holSky.getContext("2d"), s = man.hol.extra.sky; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, BOT);
  const dot = (x, y, c, a = 1, w = 1) => { g.globalAlpha = Math.max(0, Math.min(1, a)); g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, w); };
  for (const b of L) {
    const t = now - b.t0, [hi, lo] = HOL_FIRE[b.c];
    if (t < 700) { const u = t / 700, y = 104 - (104 - b.y) * (1 - (1 - u) * (1 - u)); for (let k = 0; k < 4; k++) dot(b.x, y + k * 2, k ? "#c8906a" : "#fff0c0", 1 - k * .22); continue; }
    const u = (t - 700) / 2200; if (u >= 1) continue;
    const e = 1 - Math.pow(1 - Math.min(1, u * 2.6), 3), a = u < .62 ? 1 : 1 - (u - .62) / .38, fall = u * u * 12;
    if (t < 800) { dot(b.x - 1, b.y - 1, "#ffffff", 1, 3); continue; }
    // each spark is a streak that thins out behind it: dark tail, bright body, white head (flat colours, no glow)
    const tail = .16 + .42 * Math.min(1, u * 3) * (1 - .5 * u);
    const ring = (n, r, c1, c2, off) => { for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2 + off, cx = Math.cos(w), cy = Math.sin(w) * .92, rr = r * (i % 2 ? .86 : 1);
      if (u > .7 && (i + Math.floor(now / 110)) % 4 === 0) continue;
      const q0 = Math.max(.12, e - tail), len = Math.max(1, Math.ceil((e - q0) * rr));
      for (let k = 0; k <= len; k++) { const f = k / len, q = q0 + (e - q0) * f; dot(b.x + cx * rr * q, b.y + cy * rr * q + fall * f, f < .4 ? c2 : c1, a); }
      const hx = b.x + cx * rr * e, hy = b.y + cy * rr * e + fall; dot(hx, hy, u < .45 ? "#fffbe8" : c1, a, 2); } };
    ring(b.k === 2 ? 16 : 14, b.r, hi, lo, .1); if (b.k > 0) ring(7, b.r * .5, "#fff6d8", hi, .35);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-in";
  holSky.getContext("2d").drawImage(sheets[s[0]], s[1], s[2], s[3], s[4], s[5], s[6], s[3], s[4]);
  ctx.drawImage(holSky, 0, 0);
}
const HOL_BITS = ["#f2c94c", "#fff6e0", "#f0a0b0", "#9ad4bc", "#beaade"];
function holOver(now) {          // over the room: confetti
  if (!HOL.conf || now - HOL.conf > 14000) { HOL.conf = null; return; }
  const t = now - HOL.conf;
  for (let i = 0; i < 90; i++) {          // paper bits, each on its own slow way down, from the ceiling to the floor
    const a = hash32("c" + i), dl = a % 6000, sp = .018 + (a >> 5) % 14 / 1000, k = t - dl; if (k < 0) continue;
    const y = 26 + k * sp; if (y > 232) continue; const x = ((a >> 9) % W + Math.sin(k / 420 + i) * 5 + W) % W, f = Math.floor(k / 130 + i) % 4;
    rect(Math.round(x), Math.round(y), f === 1 ? 1 : 2, f === 3 ? 1 : 2, HOL_BITS[a % 5]);
  }
}

// ---------------------------------------------------------------- June (Enhanced) phase 8: her 3D body in the game
// stageFrame() turns what juneDraw picked (an old sprite pose at a spot) into one of her 3D moves, lines it up in
// the room, and plays short in-betweens (turning round, sitting down, standing up) when her posture changes.
// The old sprites still show while a move's frames are being drawn, and for the scenes not rebuilt yet.
let JS3 = null;             // window.JuneStage (stage.js loads after this file; picked up on the first frame)
// what she's doing at a spot (her activity wins over the spot's sprite pose)
const STAGE_ACT = { breakfast: "stir_pot", supper: "stir_pot", soup: "stir_pot", dishes: "wipe_counter", scrub: "wipe_counter",
  lunch: "stir_bowl", baking: "stir_bowl", sewing: "sew_guide", knitting: "knit", dusting: "dust", tidying: "dust", dance: "sway_dance",
  radio: "idle_shift", mirror: "model_A", tv: "watch_tv", records: "sway_dance", vanity: "brush_hair", mixing: "use_mixer", snowcatch: "look_snow", playful: "cross_legs", rummy: "rummy_cards", tablegame: "sit_idle" };
// sprite pose -> move (null = not rebuilt yet: the old sprite shows)
const STAGE_POSE = { stand_A: "idle", stand_B: "stand_B", sit_A: "sit_idle", sit_B: "sit_idle", sew_A: "sew", sew_B: "knit", cook_B: "stir_bowl",
  stir_A1: "stir_pot", stir_A2: "stir_pot", stir_B1: "stir_pot", stir_B2: "stir_pot", sleep_A: "sleep", sleep_B: "sleep", bed_B: "sleep",
  model_A: "model_A", model_B: "model_B", kiss_A: "kiss", hug_A: "hug", jump_B: "jump_joy", gasp_A: "surprised", gasp_B: "surprised",
  pout_A: "pouty", pout_B: "pouty", gift_A: "chocolates", gift_B: "chocolates", dance_A: "sway_dance", dance_A2: "sway_dance", dance_B: "sway_dance",
  // round 2: the lead-up scenes (sit_A on the counter and the after looks come through poseOverride.m3, see sceneFx)
  bend_counter: "bend_counter", bend_counter_up: "hike_counter", bend_table: "bend_table", bend_table_up: "hike_table", kneel_A: "kneel_down", tie_A: "tie_hair",
  counter_part: "part_knees", strap_A: "strap", bed_B_open1: "sleep", bed_B_open2: "sleep", bed_B_open3: "sleep",
  // round 3: tease dance, undress beats (strip rummy goes through STAGE_ACT + rummyStage)
  tease_sway: "tease_sway", tease_sway2: "tease_sway", tease_hem_A: "tease_hem", undress_1: "undress_slip", undress_A: "undress_A", undress_B: "undress_B" };
const STAGE_UNDRESS = new Set(["undress_slip", "undress_A", "undress_B"]);
const STAGE_TURNED = new Set(["walk_away", "stir_pot", "wipe_counter", "reach_high", "put_down", "bend_counter", "hike_counter", "bend_table", "hike_table", "use_mixer", "play_record", "trim_tree"]);      // moves that face away by themselves
const STAGE_SIT = new Set(["sit_idle", "cross_legs", "sew", "sew_guide", "knit", "smooth_skirt", "rummy_cards", "rummy_shed", "rummy_last", "table_cards", "table_move", "table_cheer", "table_think", "watch_tv", "brush_hair"]), STAGE_LIE = new Set(["sleep"]);
const STAGE_KNEEL = new Set(["kneel_down", "tie_hair"]), STAGE_PERCH = new Set(["perch", "part_knees"]);      // round 2: kneeling scenes; up on the counter
const STAGE_OWN = new Set(["jump_joy", "sway_dance"]);
const STAGE_LOOK = new Set(["watch_tv", "stir_bowl", "sew", "sew_guide", "knit"]);
const STAGE_HIDE = { stir_pot: ["saucepan"] };          // the room's own pot is on the stove
// lining up: [dx, dy] art pixels per view|spot (or per move), measured against the old sprites (tools/p8_align.js)
const STAGE_AT = { "living_couch|sit": [0, -5], "living_couch|sit_B": [0, -4], "dining|sit": [0, -5], "living_radio|sew": [0, -4], "living_radio|sew_B": [0, -4],
  "study|sit": [0, -5], "backyard|sit": [0, -5], "porch|sit": [0, -5],
  "kitchen_stove|stove": [-30, 0], "bedroom_bed|bed": [35, -42], "bedroom_bed|sleep": [35, -42] };
// in bed she lies under her lilac cover: the cover from the approved sleeping sprite (from column COVER_X on) is laid
// over her, and her body is only drawn left of it (head, hair and shoulders show)
const COVER_X = 50;
let stg = null, stageAheadAt = 0, stageLast = null;      // stageLast: the last frame drawn (holds while the next move draws)
function stageOutfit(o) {
  const L = lgState(), O = OUTFITS[o] || {};
  if (O.lg) return { outfit: O.neg === "A" ? "chemise" : O.neg === "B" ? "robe" : null, set: L.wearing || null, hose: L.garter || null };
  return { outfit: o, set: L.wearing || null, hose: L.garter || null };
}
// round 3: strip rummy on her 3D body. Her clothes follow S.rummy.off (the 3D outfit drops each piece): shoes/slippers,
// apron, gloves -> clothes state; stockings -> no hose; the dress / nightie / chemise / robe -> just her underwear.
const RUMMY_SHED_MS = 2400;
function rummyStage() {
  const o = stageOutfit(vis.outfit), R = S.rummy; if (!R) return o;
  const off = R.off || [], cs = {};
  if (off.includes("shoes") || off.includes("slippers")) cs.shoes = "off";
  if (off.includes("apron")) cs.apron = "off";
  if (off.includes("gloves")) cs.gloves = "off";
  const last = R.pieces[R.pieces.length - 1], O = OUTFITS[vis.outfit] || {};
  const dressOff = O.lg ? off.includes(vis.outfit) : ["dress", "nightie"].includes(last) && off.includes(last);
  return { outfit: dressOff ? null : o.outfit, set: o.set, hose: off.includes("stockings") ? null : o.hose, cs: Object.keys(cs).length ? cs : null };
}
function rummyMove(now) {
  const R = S.rummy; if (!R) return "rummy_cards";
  if (R.bare) return "rummy_last";                                  // holds its last frame until the fade
  if (R.shedAt && now - R.shedAt < RUMMY_SHED_MS) return "rummy_shed";
  return "rummy_cards";
}
function stageCat(move, yaw) {
  if (move === "walk_left" || move === "walk_right") return "walk";
  if (/^wash_/.test(move)) return "wash";           // (these turn her themselves: no in-betweens)
  if (STAGE_PERCH.has(move)) return "perch_f";
  const post = isSitMove(move) ? "sit" : STAGE_LIE.has(move) ? "lie" : STAGE_KNEEL.has(move) ? "kneel" : "stand";
  const back = STAGE_TURNED.has(move) !== (Math.abs(yaw) === 180);
  return post + (back ? "_b" : "_f");
}
const STAGE_BETWEEN = { "stand_f>stand_b": ["turn_around"], "stand_b>stand_f": ["turn_front"], "stand_f>sit_f": ["sit_down"], "stand_b>sit_f": ["turn_front", "sit_down"],
  "stand_f>sit_b": ["turn_around", "sit_down"], "stand_b>sit_b": ["sit_down"], "walk>sit_b": ["turn_around", "sit_down"], "sit_b>walk": ["stand_up"], "sit_b>stand_b": ["stand_up"],      // the vanity stool, back to you
  "sit_b>stand_f": ["stand_up", "turn_front"], "sit_b>sit_f": ["stand_up", "turn_front", "sit_down"], "sit_f>sit_b": ["stand_up", "turn_around", "sit_down"],
  "sit_f>stand_f": ["stand_up"], "sit_f>stand_b": ["stand_up", "turn_around"],
  "sit_f>walk": ["stand_up"], "walk>sit_f": ["sit_down"], "lie_f>stand_f": [], "lie_f>walk": [], "walk>stand_b": ["turn_around"],
  "kneel_f>stand_f": ["kneel_up"], "kneel_b>stand_b": ["kneel_up"], "kneel_f>stand_b": ["kneel_up", "turn_around"], "kneel_b>stand_f": ["kneel_up", "turn_front"],
  "kneel_f>walk": ["kneel_up"], "kneel_b>walk": ["kneel_up"], "kneel_f>sit_f": ["kneel_up", "sit_down"], "kneel_b>sit_f": ["kneel_up", "turn_front", "sit_down"],
  // round 2: lifted up onto the counter and back down (the game raises her by the counter's height while these play)
  "stand_f>perch_f": ["perch_up"], "walk>perch_f": ["perch_up"], "stand_b>perch_f": ["turn_front", "perch_up"], "perch_f>stand_f": ["perch_down"], "perch_f>walk": ["perch_down"],
  "perch_f>stand_b": ["perch_down", "turn_around"], "perch_f>sit_f": ["perch_down", "sit_down"], "sit_f>perch_f": ["stand_up", "perch_up"] };
function stageSpec(a, now) {
  if (!JS3 || (S.enh && S.enh.sprites)) return null;
  const { dir, pose, sp } = a;
  let move = null, item;
  if (vis.mode === "in") move = "walk_away";
  else if (vis.mode === "out") move = a.walk ? "walk_right" : "walk_toward";
  else if (a.walk) move = { right: "walk_left", left: "walk_right", away: "walk_away", toward: "walk_toward" }[a.walk];     // (walk_left turns to her left = your right)
  else {
    const over = poseOverride && now < poseOverride.until;
    if (!over && now >= (fx.dance || 0) && !(dir === "front" && sp && sp.view === "back") && a.p.awake !== false) move = STAGE_ACT[vis.act] || null;
    if (!move && now < (fx.dance || 0) && /^dance/.test(pose)) move = "sway_dance";
    if (!move && poseOverride && poseOverride.m3 && now < poseOverride.until && (pose === poseOverride.pose || (poseOverride.frames || []).includes(pose))) move = poseOverride.m3;
    if (!move) move = /^flowers_/.test(pose) ? "flowers" : STAGE_POSE[pose] || null;
    if (move === "sew" && vis.act === "knitting") move = "knit";
    if (move === "sew_guide" && vis.view !== "study") move = "sew";          // (an older save: still in the armchair)
  }
  if (move === "rummy_cards") move = rummyMove(now);          // round 3: taking a piece off / the last hand
  if (vis.act === "records" && vis.mode === "idle" && !a.walk && S.record && !S.record.on && move !== "surprised") move = vis.spot === "hifi" ? "play_record" : "idle";
  if (!move) return null;
  const yaw = dir === "back" && !STAGE_TURNED.has(move) ? 180 : 0;
  const o = move === "rummy_cards" || move === "rummy_shed" || move === "rummy_last" ? rummyStage() : stageOutfit(vis.outfit);
  const d = { move, outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, yaw, phys: stagePhys() };
  if (wearsBracelet(now)) d.wear = ["bracelet"];             // her charm bracelet on her left wrist (on the days she wears it)
  if (STAGE_HIDE[move]) d.hide = STAGE_HIDE[move];
  if (poseOverride && poseOverride.cs && now < poseOverride.until) d.cs = poseOverride.cs;        // round 2: her dress still off her shoulders (after_B)
  if (o.cs) d.cs = Object.assign({}, d.cs || {}, o.cs);                                            // round 3: what she's taken off at cards
  // round 3: the undress beats are the planned reveal without her bra (only over a dress: the bodice is what covers her)
  if (STAGE_UNDRESS.has(move) && o.outfit && !(OUTFITS[vis.outfit] || {}).lg) d.cs = Object.assign({}, d.cs || {}, { bra: "off", apron: "off" });      // (the approved reveal art has her apron off too)
  if (STAGE_LOOK.has(move) && vis.mode === "idle" && (dlg.cur || menu || chatOn)) d.look = "player";      // she looks up at you while you talk
  if (item) d.item = item;
  if (vis.act === "tablegame" && vis.mode === "idle" && !a.walk) { const g = gameSpec(d, now); if (g !== d) return g; }          // her cards, her hand over the board
  if (washing()) { const w = washSpec(d, a, now); if (w) return w; }
  if (radioErr) { const r = radioSpec(d, a, now); if (r !== d) return r; }          // 22 Dec: seeing to the radio
  if (carry) return carrySpec(d, a, now);           // round 4b: fetching, showing, holding or putting back one of her things
  return bodySpec(d, a, now);
}
function stageFrame(a, now) {
  let d = stageSpec(a, now);
  if (!d) { stg = null; return null; }
  let key = JS3.keyOf(d); const cat = stageCat(d.move, d.yaw);
  if (stg && stg.key !== key && stg.idx >= stg.chain.length && JS3.keyOf(Object.assign({}, stg.d, { look: d.look })) === key) {   // eyes up or down: same loop, same timing
    if (JS3.want(d, true)) { stg.key = key; stg.d = d; } else { d = stg.d; key = stg.key; }      // (the other one shows until it's drawn)
  }
  if (!stg || stg.key !== key) {
    const between = stg && stg.cat !== cat ? (STAGE_BETWEEN[stg.cat + ">" + cat] || []) : [];
    stg = { key, d, cat, chain: between.map(m => Object.assign({}, d, { move: m, yaw: (m === "kneel_up" && stg.d.yaw === 180) || (m === "sit_down" && cat === "sit_b") || (m === "stand_up" && stg.cat === "sit_b") ? 180 : 0, hide: undefined, look: undefined, def: undefined })), idx: 0, start: now };
  }
  let pick = null;
  while (stg.idx < stg.chain.length) {
    const en = JS3.want(stg.chain[stg.idx], true);
    const cdef = !en && window.JuneMotion && JuneMotion.byName[stg.chain[stg.idx].move];
    if (!en && cdef && cdef.rise && stageSame(d)) { stg.start = now; return stageLast.out; }      // round 2: being lifted onto the counter is never skipped (she'd jump up): wait for it
    if (!en && stageSame(d)) {           // small fixes (21 Dec): not drawn yet: her last frame holds a moment
      if (!stg.waitFrom) stg.waitFrom = now;                         // (a turn or sit that pops reads as a jump), then it's skipped
      if (now - stg.waitFrom < IB_WAIT) { stg.start = now; return stageLast.out; }
    }
    stg.waitFrom = 0;
    if (!en) { stg.idx++; stg.start = now; continue; }           // still not drawn: skip the in-between
    const t = (now - stg.start) / 1000;
    if (t < JS3.duration(en)) { pick = { en, i: JS3.frameIndex(en, t) }; break; }
    stg.idx++; stg.start += JS3.duration(en) * 1000;
  }
  let hold = false;
  if (!pick) {
    const en = JS3.want(d, true);
    if (en) pick = { en, i: JS3.frameIndex(en, (now - stg.start) / 1000) };
    else {           // not drawn yet: never the old sprite somewhere else. Standing: she stands right there (facing the way the
      stg.start = now;                // move will); otherwise her last drawn frame holds. The move starts from its first frame once drawn.
      const back = /_b$/.test(cat) || STAGE_TURNED.has(d.move) || d.yaw === 180;
      const he = /^stand/.test(cat) ? JS3.want(Object.assign({}, d, { move: "idle", yaw: back ? 180 : 0, hide: undefined, look: undefined, def: undefined }), true) : null;
      if (he) { pick = { en: he, i: JS3.frameIndex(he, now / 1000) }; hold = true; }        // (she breathes and shifts while she waits, never a frozen picture)
      else {
        if (!stageHeld) stageHeldAt = now;
        const last = stageSame(d) && JS3.want(stageLast.d, true) ? stageLast.out : null;
        stageHeld = !!last; return last;
      }
    }
  }
  // where: the old sprite's frame origin is her body's origin (her rest pose == the locked sprite)
  const walking = vis.mode !== "idle" || !!a.walk;
  const inBed = !walking && a.sp && a.sp.mattress !== undefined && !a.placed;
  const adj = inBed ? (STAGE_AT[vis.view + "|" + (vis.spot || "")] || [0, 0]) : stageAdj(vis.view, vis.spot, a.placed);
  let dx = walking ? 0 : adj[0], dy = walking ? 0 : adj[1];
  // small fixes (21 Dec): her 3D body stands on the floor where she really is. The old sprites' feet rows differ by pose
  // (seated 142, kneeling 151, walking 152/153...), so the 3D origin comes from her feet with one fixed reference
  // (FEET_REF) instead of the old sprite's frame; the seat offsets are in stageAdj and in her walking target.
  const sFeet = a.feet + a.oy - a.ty;          // the old sprite's own feet row
  const baseY = inBed ? a.ty : a.feet + a.oy - FEET_REF;
  // round 2: up on the counter she's drawn raised by the counter's height (rise); perch_up / perch_down ease it in and out
  const rise = !walking && poseOverride && poseOverride.rise && now < poseOverride.until ? poseOverride.rise : 0;
  if (rise) {
    const cm = stg.idx < stg.chain.length ? stg.chain[stg.idx].move : null, def = cm && window.JuneMotion && JuneMotion.byName[cm];
    let k = STAGE_PERCH.has(d.move) && !hold ? 1 : 0;
    if (def && def.rise) { const u = Math.max(0, Math.min(1, ((now - stg.start) / 1000 - def.rise[0]) / (def.rise[1] - def.rise[0]))), e = u * u * (3 - 2 * u); k = def.riseDown ? 1 - e : e; }
    else if (cm) k = 0;
    dy -= Math.round((rise - (FEET_REF - sFeet - 5)) * k);       // (her 3D seat lines up with the locked seated sprite 5 px higher, like the chairs; eased with the lift, no step)
  }
  if (STAGE_OWN.has(d.move)) { dx -= a.ox; dy -= a.oy; }      // her jump and dance move by themselves (no sprite hop/sway on top)
  const out = { en: pick.en, i: pick.i, x: Math.round(a.tx + dx - pick.en.ox), y: Math.round(baseY + dy - pick.en.oy), dx, dy };
  const sp = a.sp;
  if (!walking && sp && sp.mattress !== undefined && STAGE_LIE.has(d.move)) {
    const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
    const cs = man.sprites[spriteKey(so, "front", "sleep_B")] || man.sprites[spriteKey("nightgown", "front", "sleep_B")];
    if (cs) out.cover = { r: [cs.r[0], cs.r[1] + COVER_X, cs.r[2], cs.r[3] - COVER_X, cs.r[4]], x: Math.round(a.tx + cs.o[0] + COVER_X), y: Math.round(a.ty + cs.o[1]) };
  }
  stageLast = { out, view: vis.view, d: pick.en.d }; stageHeld = false;
  return out;
}
const IB_WAIT = 2500;           // how long her last frame holds for an in-between (turn, sit down...) that isn't drawn yet
const WALK_PX_S = 34;           // her walking pace across the room, art pixels a second
// where her 3D body stands at a spot, relative to the old sprite's spot (seats, the stove); 0 with the old sprites
const FEET_REF = 153;            // the standing/walking sprites' feet row: her 3D body's floor (small fixes, 21 Dec)
function stageAdj(view, spot, placed) {
  if (placed || !JS3 || (S.enh && S.enh.sprites)) return [0, 0];
  const k = view + "|" + (spot || "");
  if (/^bedroom_bed\|/.test(k)) return [0, 0];
  const at = STAGE_AT[k] || [0, 0], sp = spotOf(view, spot);
  // STAGE_AT was measured against the spot's old sprite (a seated sprite's feet row is 142, not 153). Her real place
  // (where she walks to, and where every move at the spot is drawn) includes that difference, so the standing
  // in-betweens there (turn, sit down, stand up) are on the same floor row as her walk; seated moves land where they did.
  const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
  const s = sp && (man.sprites[spriteKey(so, sp.view, sp.pose)] || man.sprites[spriteKey("housedress", sp.view, sp.pose)]);
  return [at[0], at[1] + (s && s.feet ? FEET_REF - s.feet : 0)];
}
const PHYS_DEFAULT = 0.5;        // person 19 Dec: Gentle body movement is the default
function stagePhys() {
  if (S.enh && !S.enh.physV2) { if (S.enh.phys === undefined || S.enh.phys === 1) S.enh.phys = PHYS_DEFAULT; S.enh.physV2 = 1; }     // once: old Natural default -> Gentle
  return S.enh && S.enh.phys !== undefined ? S.enh.phys : PHYS_DEFAULT;
}
// while her last picture holds because the next move (her walk, say) isn't drawn yet, she waits where she is (22 Dec):
// moving on underneath the held picture would make her jump when it catches up
// her last drawn picture may only hold while she's in the same room AND still in the same clothes (never her old dress after she changed)
const stageSame = d => !!stageLast && stageLast.view === vis.view && (stageLast.d.outfit || "") === (d.outfit || "") && (stageLast.d.set || "") === (d.set || "");
let stageHeld = false, stageHeldAt = 0;
const heldUp = now => stageHeld && now - stageHeldAt < 15000;
function stageBusy(now) { return !!(stg && stg.idx < stg.chain.length); }
// what else she may do soon: draw it ahead (her walk, standing, the spot she's heading to)
function stageAhead(now) {
  if (!JS3 || !vis || (S.enh && S.enh.sprites)) return;
  const o = stageOutfit(vis.outfit), base = { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: wearsBracelet(clock()) ? ["bracelet"] : undefined };
  for (const m of ["walk_away", "walk_toward", "walk_left", "walk_right", "idle", "stand_B", "turn_front", "turn_around", "sit_down", "stand_up"]) JS3.want(Object.assign({ move: m, yaw: 0 }, base), false);
  JS3.want(Object.assign({ move: "idle", yaw: 180 }, base), false);
  packsAhead(now, base);
}
// 23 Dec (person: she froze up to a minute the first time she used a move): her everyday moves come ready drawn in packs/
// (packs.js). Here: download what she'll change into today, and draw what isn't in the packs quietly while nothing else is
// waiting, so it's on the device before he asks for it.
let packsAt = 0;
function packsAhead(now, base) {
  if (performance.now() - packsAt < 20000) return; packsAt = performance.now();
  const JM = window.JuneMotion, ids = [vis.outfit];
  for (let h = 1; h <= 24; h++) { const p = plan(now + h * 3600000); if (p && p.outfit && !ids.includes(p.outfit)) ids.push(p.outfit); }
  if (window.JunePacks) JunePacks.prefetch(ids);
  if (!JM || !JS3.bank) return;
  const own = window.JuneCompose ? JuneCompose.library().filter(m => /^own_/.test(m.name)) : [];
  JS3.bank(AHEAD_MOVES().filter(m => JM.byName[m]).map(m => Object.assign({ move: m, yaw: 0 }, base)).concat(own.map(m => Object.assign({ move: m.name, yaw: 0, def: JM.byName[m.name] }, base))));
}
const AHEAD_MOVES = () => ["idle", "sit_idle"].concat(BODY_STAND, BODY_SIT, ["kiss", "hug", "surprised", "bend_counter", "hike_counter", "bend_table", "hike_table", "perch_up", "perch", "part_knees", "perch_down", "kneel_down", "kneel_up", "tie_hair", "strap", "after_glow", "rummy_cards"]);

// ---- phase 8 (person, 19 Dec): her body and her words stay in sync
// Body moves she may pick in chat ("body"): approved base moves that need no prop and suit talking, plus her approved own moves.
// Hugs and kisses stay actions (their rules), skirt lifts belong to the lead-up scenes, housework/floor/reach moves come from activities.
const BODY_STAND = ["lift_hem", "lift_hem_high", "wave", "blow_kiss", "curtsy", "nod_yes", "shake_no", "beckon", "shy_sway", "surprised", "pouty", "twirl", "sway_dance",
  "jump_joy", "skirt_swish", "model_A", "model_B", "stretch", "stand_B", "idle_shift"];
const BODY_SIT = ["cross_legs", "smooth_skirt"];
const BODY_EXTRA = { turn_around: { says: "turns around and shows him her back, and stays turned away until she turns back (this is what \"turn around\" means)", stand: true },
  face_him: { says: "turns back round to face him", stand: true },
  kneel: { says: "kneels down on the floor in front of him and stays kneeling until she gets up", stand: true },
  get_up: { says: "gets up off her knees", stand: true } };
// skirt lifts (approved moves): only once she's that close to him (person 19 Dec: she must not refuse approved moves)
const BODY_TIER = { lift_hem: 1, lift_hem_high: 2 };      // (lift_hem_high itself only goes past mid-thigh at Head over heels)
const TURN_HOLD = 3 * 60000;          // turned away: stays so until she turns back, moves, starts another move or 3 minutes pass
// old pose gestures -> her 3D body (so a gesture she picks is never an old sprite popping in)
const GESTURE_BODY = { hands_on_hips: "model_B", pose: "model_A", cross_arms: "pouty", pout: "pouty", stamp: "pouty", hand_to_mouth: "surprised",
  gasp: "surprised", blow_kiss: "blow_kiss", jump: "jump_joy", dance: "sway_dance", turn_away: "turn_around", hand_to_chest: "own_touched", hug: "own_hooray" };
let bodyAsk = null, bodyLast = null, bodyFace = null, bodyKneel = null;     // bodyKneel: she's kneeling until she gets up     // bodyFace: she's holding her back to him           // { name, ask, start, until } ; bodyLast = what her body did last (for her words)
const on3D = () => !!(JS3 && !(S.enh && S.enh.sprites));
const isSitMove = n => { if (STAGE_SIT.has(n)) return true; const m = window.JuneMotion && JuneMotion.byName[n];
  return !!(m && m.recipe && m.recipe.steps && STAGE_SIT.has(m.recipe.steps[0].move)); };
const OUT_ASK = /skirt|dress|hem\b|under|strap|stocking|button|slip|bare|leg|thigh|chest|bend|naked|nude|strip/i;
const OUT_MOVES = /lift|hem\b|underthing|undress|stocking|petticoat|unbutton|strap|slip/i;       // not outdoors (22 Dec)
function bodyMoves(sitting) {
  const JMm = window.JuneMotion; if (!JMm) return [];
  const own = (window.JuneCompose ? JuneCompose.library() : []).filter(m => /^own_/.test(m.name) && m.approved && isSitMove(m.name) === sitting);
  const base = (sitting ? BODY_SIT : BODY_STAND).map(n => JMm.byName[n]).filter(Boolean);
  const tier = stageOf(S.love).tier;
  const outside = !!vis && OUTDOORS.has(man.rooms[vis.view].room), so = vis && OUTFITS[vis.outfit] || {};
  const out = base.concat(own).filter(m => !(so.shop && SHOP_BODY_HIDE.has(m.name)) && !(so.pants && SHOP_PANTS_HIDE.has(m.name))).filter(m => !(outside && OUT_MOVES.test(m.name + " " + m.says))).filter(m => tier >= (BODY_TIER[m.name] || 0)).map(m => [m.name, m.says]);
  if (!sitting && bodyKneel) return [["get_up", BODY_EXTRA.get_up.says]];          // kneeling: she gets up before anything else
  if (carry) return carry.phase === "hold" ? [["put_it_back", `puts the ${THINGS[carry.id].name} back where ${THINGS[carry.id].they ? "they're" : "it's"} kept`]] : [];
  if (!bodyFace) for (const id of thingsNow(clock())) out.push(["fetch_" + id, THINGS[id].says]);
  if (!sitting) { out.push(["kneel", BODY_EXTRA.kneel.says], ["turn_around", BODY_EXTRA.turn_around.says]); if (bodyFace) out.push(["face_him", BODY_EXTRA.face_him.says]); }
  return out;
}
function bodyStart(name, now, fresh) {
  if (!on3D() || !name || name === "none") return false;
  const c = ctxFor(now);
  if (name === "turn_away" || name === "show_back") name = "turn_around";
  if (!c.awake || c.inBed) return false;
  if (fresh) {        // round 4: a move made in chat because he asked for it (may still be a draft)
    if (bodyKneel || !(window.JuneMotion && JuneMotion.byName[name])) return false;
    bodyAsk = { name, ask: now, start: 0, until: 0, sit: isSitMove(name), fresh }; return true; }
  if (!bodyMoves(false).concat(bodyMoves(true)).some(([n]) => n === name)) return false;
  if (/^fetch_/.test(name)) return carryStart(name.slice(6), now);
  if (name === "put_it_back") return carryReturn(now);
  if (name === "kneel") { bodyKneel = { until: now + TURN_HOLD }; bodyAsk = null; bodyLast = { name, t: now }; return true; }
  if (name === "get_up") { bodyKneel = null; bodyLast = { name, t: now }; return true; }           // the kneel_up in-between plays
  if (name === "face_him") { bodyFace = null; bodyLast = { name, t: now }; return true; }       // the turn_front in-between plays
  if (name === "turn_around") { bodyFace = { until: now + TURN_HOLD }; bodyLast = { name, t: now }; return true; }   // the turn_around in-between plays
  bodyAsk = { name, ask: now, start: 0, until: 0, sit: isSitMove(name) }; return true;      // waits until her posture fits
}
// person 19 Dec: when she's turned away, she stays turned away, and her moves play facing away too (twirl with her back to him...)
function awayNow(d, a, now) {
  if (!bodyFace) return false;
  if (now > bodyFace.until || a.walk || vis.mode !== "idle") { bodyFace = null; return false; }
  return /^stand/.test(stageCat(d.move, 0)) && !STAGE_TURNED.has(d.move);
}
// stageSpec hook: her chosen body move, once her posture fits and it's drawn (never waits on screen: until then she carries on)
function bodySpec(d, a, now) {
  const away = awayNow(d, a, now);
  if (bodyKneel && (now > bodyKneel.until || a.walk || vis.mode !== "idle" || !/^stand/.test(stageCat(d.move, 0)))) bodyKneel = null;
  if (bodyKneel) return Object.assign({}, d, { move: "kneel_down", yaw: away ? 180 : 0, look: undefined, hide: undefined, item: undefined, def: undefined });   // holds its last frame
  const base = away ? Object.assign({}, d, { yaw: 180, look: undefined }) : d;
  const b = bodyAsk; if (!b) return base;
  if (b.start && now > b.until) { bodyAsk = null; return base; }
  if (a.walk || vis.mode !== "idle") { if (b.start) { bodyAsk = null; return d; } b.ask = now; return d; }      // she gets there first
  if (!b.start && now - b.ask > (b.fresh ? FRESH_WAIT : 12000)) { bodyAsk = null; return base; }     // not drawn in time: skip it
  const cat = stageCat(d.move, d.yaw); if (/^lie/.test(cat) || (b.sit !== /^sit/.test(cat))) return base;
  const def = window.JuneMotion && JuneMotion.byName[b.name];
  const nd = Object.assign({}, d, { move: b.name, yaw: away && !b.sit ? 180 : 0, hide: undefined, look: undefined, item: undefined });
  if (def && /^own_/.test(b.name)) nd.def = def;
  const en = JS3.want(nd, true); if (!en) return base;
  if (!b.start && b.fresh && freshFailed(b, en, now)) return base;
  if (!b.start) { b.start = now; b.until = now + (def && def.loop ? 6000 : JS3.duration(en) * 1000 + 400);
    bodyLast = { name: b.name, t: now, away: nd.yaw === 180 }; if (bodyFace) bodyFace.until = Math.max(bodyFace.until, b.until + 60000); }
  return nd;
}
// ---- phase 8 round 4 (21 Dec): he asks for a move she doesn't have. She makes one from approved pieces
// (phase 6 compose: approved base moves + upper-body gestures, checked), does it straight away, and it waits in
// her gallery as a draft. Person 21 Dec (card): do it now, approve later; she only picks it herself once approved.
// Asking again for the same thing reuses the draft (it's in the planner's "existing" list).
const FRESH_WAIT = 25000;          // a new move may take longer to be ready (planner call + drawing)
const FRESH_MAX_DAY = 12;          // at most this many new moves a day (each is one extra Claude call)
let freshBusy = false;
function freshList() {            // approved moves + her chat-made drafts (not rejected)
  const JC = window.JuneCompose; if (!JC) return [];
  return JC.library().map(m => m.name).concat(JuneMotion.LIBRARY.filter(m => m.source === "june" && m.status === "draft").map(m => m.name));
}
async function chatInvent(desc, now, sitting) {
  const JC = window.JuneCompose, JM = window.JuneMotion;
  if (!on3D() || !JC || !JM || freshBusy) return;
  const B = brain(), d = dayOf(now); if (!B.fresh || B.fresh.day !== d) B.fresh = { day: d, n: 0 };
  const ask = String(desc).slice(0, 160) + (sitting ? " (she is sitting down right now: keep her seated)" : " (she is standing right now)");
  const near = () => JC.closest({ says: desc, label: desc, steps: [] });
  let name = null, why = "";
  if (B.fresh.n >= FRESH_MAX_DAY) { name = near(); why = "daily limit"; }
  else {
    freshBusy = true; B.fresh.n++;
    try {
      const r = await JuneOwn.ask("invent", () => JC.prompt(ask, freshList()), { modelTier: "default", cache: false }, { desc, sitting });
      if (!r.own) countUse("chat", "", r.text);
      const j = JC.parseAnswer(r && r.text);
      if (!j) { name = near(); why = "unreadable"; }
      else if (j.existing && JM.byName[j.existing]) { name = j.existing; why = "existing"; }
      else {
        const res = JC.invent(j, { px: false });
        if (res.fallback) { name = res.fallback; why = "fallback"; }
        else { name = JC.saveOwn(res, "asked in chat: " + String(desc).slice(0, 140)).name; why = "new"; }
      }
    } catch (e) { name = near(); why = "error"; }
    freshBusy = false;
  }
  chatInvent.last = { desc, name, why };
  const later = clock();
  if (name && JM.byName[name]) bodyStart(name, later, why === "new" ? "new" : "old");
}
// the bake of a just-made move: if the clothing failsafe had to step in, it's rejected and her closest approved move plays
function freshFailed(b, en, now) {
  if (b.fresh !== "new") return false;
  const k = en.checks || {}, n = (k.underwear || 0) + (k.nipple || 0);
  if (!n) return false;
  const JC = window.JuneCompose, mv = JuneMotion.byName[b.name];
  if (JC && mv) { JC.setStatus(b.name, "rejected"); (mv.notes = mv.notes || []).push(`The clothing check had to step in ${n} times as it was drawn, so it was set aside.`); }
  const alt = JC ? JC.closest(mv && mv.recipe) : "idle";
  bodyAsk = { name: alt, ask: now, start: 0, until: 0, sit: isSitMove(alt), fresh: "old" };
  return true;
}
// ---- phase 8 round 4b (person 21 Dec): her things, when he asks. She walks to where the thing is kept (never teleports),
// turns to the furniture and takes it (take_up: it leaves the room art as her hands close on it), carries it back to him
// if he's in another room, shows it (or hands it over: coffee), holds it while they talk, then takes it back and puts it
// down (put_back) and comes back to him. x = where she stands in that room (art px), art = the room art it is.
const THINGS = {
  flowers: { prop: "bouquet", hands: "both", view: "dining", x: 90, use: "flowers", art: /^vase_/, name: "roses", they: true,
    says: "goes to the dining table, takes the roses he gave you out of the vase and brings them to smell and show him" },
  chocolates: { prop: "chocolate_box", hands: "both", view: "living_radio", x: 155, use: "chocolates", art: /^chocbox$/, name: "box of chocolates",
    says: "goes to the console radio, picks up the box of chocolates he gave you and brings it to show him" },
  record: { prop: "record", hands: "right", view: "living_radio", x: 127, use: "show_item", art: /^records/, name: "record",
    says: "goes to the console radio, takes one of the records he gave you and brings it to show him" },
  perfume: { prop: "perfume", hands: "right", view: "bedroom_dresser", x: 131, use: "show_item", art: /^perfume$/, name: "perfume bottle",
    says: "goes to your dresser in the bedroom, picks up the perfume he gave you and brings it to show him" },
  coffee: { prop: "coffee_cup", hands: "both", view: "kitchen_sink", x: 95, use: "hand_over", gone: true, art: /^$/, name: "cup of coffee",
    says: "goes to the kitchen counter, pours him a cup of coffee and hands it to him" },
};
const CARRY_HOLD = 45000, CARRY_WAIT = 30000, CARRY_MAX = 8 * 60000;
let carry = null;     // { id, phase: go|take|bring|use|hold|ret|put, back, t0, at, until, start, hidden }
function thingSpots() {
  for (const [id, T] of Object.entries(THINGS)) { const R = man.rooms[T.view]; if (!R) continue;
    const st = R.spots.stand || Object.values(R.spots).find(s => /^stand/.test(s.pose)); if (!st) continue;
    R.spots["thing_" + id] = Object.assign({}, st, { x: T.x, pose: "stand_B", thing: id }); }
}
function thingsNow(now) {
  if (!on3D() || !man) return [];
  const p = plan(now), out = [];
  for (const id of Object.keys(THINGS)) {
    const T = THINGS[id]; if (!man.rooms[T.view]) continue;
    if (T.has) { if (T.has(now)) out.push(id); continue; }
    if (id === "coffee") { if (p.a && p.a.awake !== false) out.push(id); continue; }
    const g = GIFT_PROPS.find(g => T.art.test(typeof g.art === "function" ? g.art(S) : g.art));
    if (g && g.show(S, now)) out.push(id);
  }
  return out;
}
function carryStart(id, now) {
  const T = THINGS[id], c = ctxFor(now);
  if (!T || carry || !c.awake || c.inBed || bodyKneel || !thingsNow(now).includes(id)) return false;
  const B = brain();
  const hisSpot = vis.view === S.view && man.rooms[S.view].spots[vis.spot] && /^stand/.test(man.rooms[S.view].spots[vis.spot].pose) && man.rooms[S.view].spots[vis.spot].view === "front" && !/^thing_/.test(vis.spot) ? vis.spot : "stand";
  const back = T.view !== S.view && man.rooms[S.view].spots[hisSpot] ? { view: S.view, spot: hisSpot } : null;
  carry = { id, phase: "go", back, t0: 0, at: now, start: now, hidden: false };
  B.pos = { view: T.view, spot: "thing_" + id, until: now + CARRY_MAX, doing: `fetching the ${T.name} for him` };
  bodyAsk = null; bodyLast = { name: "fetch_" + id, t: now }; S.called = null;
  carryAhead(id);
  return true;
}
// draw everything the errand needs while she walks off (so the thing never goes missing from her hands while a move draws)
function carryAhead(id) {
  const T = THINGS[id], one = T.hands === "right" ? "_one" : "";
  const o = stageOutfit(vis.outfit), base = { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), item: T.prop, wear: wearsBracelet(clock()) ? ["bracelet"] : undefined };
  const list = ["take_up" + one, T.hands === "both" ? "hold_item_both" : "hold_item", T.use, "carry_away" + one, "carry_toward" + one, "carry_left" + one, "carry_right" + one];
  if (!T.gone) list.push("put_back" + one);
  list.forEach((m, i) => JS3.want(Object.assign({ move: m, yaw: 0 }, base), i < 3));
}
function carryReturn(now) {
  if (!carry || carry.phase !== "hold") return false;
  const T = THINGS[carry.id];
  carry.phase = "ret"; carry.at = now; carry.t0 = 0;
  brain().pos = { view: T.view, spot: "thing_" + carry.id, until: now + CARRY_MAX, doing: `putting the ${T.name} back` };
  return true;
}
function carryEnd(now, why) {
  const c = carry; carry = null; if (!c) return;
  const B = brain();
  if (carryAfter) B.pos = { view: S.view, spot: S.view === carryAfter.view ? carryAfter.spot : "stand", until: now + 10 * MIN, doing: "with you" };      // back to him, wherever he is now
  else if (c.back) B.pos = { view: c.back.view, spot: c.back.spot, until: now + 10 * MIN, doing: "with you" };      // she comes back to him
  else if (B.pos && /^thing_/.test(B.pos.spot)) B.pos = null;
  if (why) console.log("carry ended:", why);
}
// out of his sight (another room) she isn't drawn, so the steps there happen on the clock: she takes the thing a few
// seconds after she's gone and comes back carrying it; she puts it back a few seconds after she's gone with it.
const CARRY_OFF_MS = 8000;
function carryTick(now) {
  if (!carry) return;
  const late = now - carry.start > CARRY_MAX + 60000;
  if (late && (!carry.hidden || carry.late)) { carryEnd(now, "too long"); return; }
  if (late) { carry.late = true; carry.start = now; carry.phase = "hold"; carryReturn(now); }          // still in her hands: she takes it back
  if (carry.phase === "ret" || carry.phase === "put") {        // nothing sends her elsewhere before it's back in its place
    const B = brain(), at = "thing_" + carry.id; if (!B.pos || B.pos.spot !== at) { carry.phase = "hold"; carryReturn(now); } }
  const off = !vis || vis.view !== S.view;
  if (!off) { carry.offAt = 0; return; }
  if (!carry.offAt) carry.offAt = now;
  if (now - carry.offAt < (carryAfter ? CARRY_OFF_MS / 2 : CARRY_OFF_MS)) return;          // (quicker when he is waiting for her)
  const T = THINGS[carry.id];
  if (carry.phase === "go" || carry.phase === "take") {
    carry.hidden = true; carry.at = now; carry.t0 = 0; carry.offAt = 0;
    if (carry.back) { carry.phase = "bring"; brain().pos = { view: carry.back.view, spot: carry.back.spot, until: now + CARRY_MAX, doing: `bringing him the ${T.name}` }; }
    else carry.phase = "use";
  } else if (carry.phase === "ret" || carry.phase === "put") { carry.hidden = false; carryEnd(now); }
  else if (carry.phase === "hold" && S.view === T.view) carryReturn(now);          // he's looking at its place: he sees her bring it back
  else if (now - carry.offAt > 3 * CARRY_OFF_MS && carry.phase !== "bring") { carry.hidden = false; carryEnd(now, "called away"); }     // she went off with it: back in its place
}
// ---- hanging the wash (22 Dec): a little queue of steps at the clothesline. She takes a piece out of the basket, carries it
// to its place on the line, pegs it up; when all three are up she rests a moment, then takes the dry wash down again for the
// next load. The moves are wash_* in moves.js; the pieces on the line and in the basket are room art (rooms.backyard.wash/basket).
const WASH_X = [34, 57, 79], WASH_BASKET = 79, WASH_ITEM = "wash_bundle", WASH_TINTS = [null, "shirt", "apron"];
let wash = null;       // { n: pieces on the line, heap: pieces in the basket, dir, x, face, hold: null or the piece in her hands, q: steps, ... }
const washNew = (n, heap, dir) => ({ n, heap, dir, x: WASH_BASKET, face: 180, hold: null, q: [], t0: 0, last: null, leave: 0, rest: 0 });
const washing = () => !!vis && vis.mode === "idle" && vis.act === "hangwash" && vis.view === "backyard" && on3D() && !!man.rooms.backyard.wash;
// her plan has moved on: first she finishes the piece in her hands and turns to you
function washStay(now) {
  if (!wash) return false;
  if (!wash.leave) wash.leave = now;
  return now - wash.leave < 30000 && !(poseOverride && now < poseOverride.until) && (wash.hold !== null || wash.face !== 0 || !!wash.q.length);
}
// what this load needs drawn, in the order she'll use it. She stands at the line until the first lot is ready, so she never stops half way
const WASH_UP = ["wash_turn_180_45", "wash_take", "wash_turn_45_315_h", "carry_right", "wash_turn_315_180_h", "wash_clip", "walk_left", "wash_turn_45_180_h"];
const WASH_DOWN = ["wash_unpin", "wash_turn_180_45_h", "wash_drop", "wash_turn_45_315", "walk_right", "wash_turn_315_180", "carry_left", "wash_turn_180_315"];
const washSpecOf = (d, m) => { const nd = washD(d, m); if (/^carry_/.test(m)) nd.item = WASH_ITEM; return nd; };
function washAhead(d, w) {
  const list = w.dir === "up" ? WASH_UP : WASH_DOWN, got = list.filter(m => JS3.want(washSpecOf(d, m), false)).length;
  const next = list.find(m => !JS3.want(washSpecOf(d, m), false)); if (next) JS3.want(washSpecOf(d, next), true);      // these before anything she only might need later
  if (got === list.length) {
    // and right after: turning to him with a piece in her hands, in case he talks to her
    for (const m of ["wash_turn_315_360_h", "wash_turn_0_45_h", "hold_item_both", "wash_turn_45_0_h"]) { const nd = washSpecOf(d, m); if (m === "hold_item_both") nd.item = WASH_ITEM; JS3.want(nd, true); }
    for (const m of w.dir === "up" ? WASH_DOWN : WASH_UP) JS3.want(washSpecOf(d, m), false); return true; }
  return false;
}
const washD = (d, move) => Object.assign({}, d, { move, yaw: 0, hide: undefined, look: undefined, item: undefined, def: undefined });
// turning on the spot goes by the moves there are: 0 (you), 45, 180 (the line), 315
const WASH_VIA = { "0>180": 45, "180>0": 45, "315>45": null };
const washTurn = (from, to, h) => `wash_turn_${from}_${from === 0 && to === 315 ? -45 : from === 315 && to === 0 ? 360 : to}${h ? "_h" : ""}`;
function washSpec(d, a, now) {
  if (poseOverride && now < poseOverride.until) {        // a hug, a kiss, a scene: the piece is back in the basket
    if (wash) { if (wash.hold !== null) { wash.heap = Math.min(3, wash.heap + 1); wash.hold = null; } wash.q = []; wash.t0 = 0; wash.face = 0; }
    return null;
  }
  if (!wash) { wash = washNew(3, 0, "down"); }                      // she comes out to a full line: the dry wash first
  const w = wash, held = w.hold !== null;
  if (!w.born) w.born = now;
  const at = m => { const nd = washD(d, m); if (/^(carry_|hold_)/.test(m)) nd.item = WASH_ITEM; w.last = nd; return nd; };
  const walkMove = dir => { const m = { right: "walk_left", left: "walk_right", away: "walk_away", toward: "walk_toward" }[dir]; return at(held ? CARRY_WALK[m] : m); };
  if (a.walk) { w.face = a.walk === "left" ? 315 : a.walk === "right" ? 45 : a.walk === "away" ? 180 : 0; return walkMove(a.walk); }
  for (let guard = 0; guard < 12; guard++) {
    const st = w.q[0], talk = !!(dlg.cur || dlg.queue.length || menu || chatOn || bodyAsk || bodyKneel || bodyFace || now < turnedUntil || now < (fx.dance || 0));
    // between two steps: does he want her attention, or is she wanted elsewhere?
    if (!w.t0 && (!st || st.k !== "face0") && (talk || (w.leave && !held))) {
      if (w.leave && !held) w.q = [];
      if (w.face !== 0) { w.q.unshift({ k: "face0", a: 0 }); continue; }
      if (held) return at("hold_item_both");
      const nd = Object.assign({}, d, { move: d.yaw === 180 || d.move === "idle" ? "stand_B" : d.move, yaw: 0 });
      return talk ? bodySpec(nd, a, now) : nd;
    }
    if (!st) {               // what's next
      if (w.save) { if (!w.n) return at("stand_B"); w.dir = "down"; }          // rain: only taking in, nothing new goes up
      if (w.ok !== w.dir && (w.face === 180 || w.face === 0) && !w.leave) {
        if (washAhead(d, w) || now - w.born > 240000) w.ok = w.dir; else return w.last = w.face ? Object.assign(washD(d, "idle"), { yaw: 180 }) : washD(d, "stand_B"); }
      if (w.dir === "up" && w.n < 3) w.q = [{ k: "walk", x: WASH_BASKET }, { k: "face", a: 45 }, { k: "play", m: "wash_take" }, { k: "walk", x: WASH_X[w.n] }, { k: "face", a: 180 }, { k: "play", m: "wash_clip" }];
      else if (w.dir === "down" && w.n > 0) w.q = [{ k: "walk", x: WASH_X[w.n - 1] }, { k: "face", a: 180 }, { k: "play", m: "wash_unpin" }, { k: "walk", x: WASH_BASKET }, { k: "face", a: 45 }, { k: "play", m: "wash_drop" }];
      else if (w.dir === "up") { w.dir = "down"; w.q = [{ k: "face", a: 180 }, { k: "rest", ms: 9000 }]; }
      else w.dir = "up";
      continue;
    }
    if (st.k === "walk") {
      if (Math.abs(vis.at.x - st.x) <= 0.6) { w.x = st.x; w.q.shift(); continue; }
      const f = st.x > vis.at.x ? 45 : 315;
      if (w.face !== f) { w.q.unshift({ k: "face", a: f }); continue; }
      if (!JS3.want(at(held ? (f === 45 ? "carry_left" : "carry_right") : f === 45 ? "walk_left" : "walk_right"), true)) return w.last;
      w.x = st.x; return w.last;
    }
    if (st.k === "rest") { if (!w.rest) w.rest = now; if (now - w.rest > st.ms) { w.rest = 0; w.q.shift(); continue; } return Object.assign(washD(d, "idle"), { yaw: 180 }); }
    let m = st.m;
    if (st.k === "face" || st.k === "face0") {
      if (w.face === st.a) { w.q.shift(); continue; }
      const via = WASH_VIA[w.face + ">" + st.a]; st.to = via || st.a; m = washTurn(w.face, st.to, held);
    }
    // one move, once it's drawn; until then she stays as she is
    const prev = w.last || Object.assign(washD(d, "idle"), { yaw: 180 }), nd = washD(d, m), en = JS3.want(nd, true);
    if (!en) return prev;
    if (!w.t0) w.t0 = now;
    const t = (now - w.t0) / 1000;
    if (m === "wash_take" && t >= 1.2 && !held) { w.heap--; w.hold = w.n; }
    if (m === "wash_drop" && t >= 1.2 && held) { w.heap++; w.hold = null; }
    if (m === "wash_clip" && t >= 0.5 && held) { w.hold = null; w.n++; }              // from here on it hangs between her hands (drawWash)
    if (m === "wash_unpin" && t >= 3.4 && !held && !st.took) { st.took = true; w.n--; w.hold = w.n; }
    if (t >= JS3.duration(en)) { w.t0 = 0; w.last = nd; if (st.k === "play") w.q.shift(); else w.face = st.to; continue; }
    w.last = nd; return nd;
  }
  return w.last;
}
// it starts to rain: what's in her hands goes back in the basket, then everything on the line comes down before she runs in
function washSave(now) {
  const w = wash, cur = w.t0 ? w.q[0] : null, inHand = w.hold !== null ? !(cur && cur.m === "wash_clip") : !!cur && cur.m === "wash_take";
  if (w.dir === "up" || !cur && w.hold === null) w.q = [cur, ...(inHand ? [{ k: "walk", x: WASH_BASKET }, { k: "face", a: 45 }, { k: "play", m: "wash_drop" }] : [])].filter(Boolean);
  w.save = now; w.dir = "down"; w.rest = 0;
}
const washSaving = now => washing() && !!wash && !!wash.save && now - wash.save < 150000 && (wash.n > 0 || wash.hold !== null || wash.q.length > 0);
// the wash on the line, moving a little in the breeze. While she pegs a piece up or takes it down it hangs from her hands:
// WASH_HANDS = where her hands are from there, [right, down], in each drawn frame of those two moves (12 a second, measured from
// the moves themselves, starting at frame WASH_FROM; change the moves -> measure again), WASH_PEGGED = when each peg goes on / comes off
const WASH_HANDS = { wash_clip: [[4, 32], [3, 28], [2, 24], [2, 19], [1, 14], [1, 9], [0, 6], [0, 2], [0, 1], [0, 0]], wash_unpin: [[0, 0], [0, 2], [0, 4], [1, 6], [1, 11], [2, 17], [2, 24], [3, 29], [4, 34]] };
const WASH_FROM = { wash_clip: 6, wash_unpin: 32 }, WASH_PEGGED = { wash_clip: [22, 32], wash_unpin: [18, 28] };
function drawWash(now, basketOnly, d) {
  if (!wash && washTakenIn(now)) return;          // rain, snow or a white yard: she has brought it all in
  const R = man.rooms.backyard, w = wash || { n: holToday(now) === "july4" ? 0 : 3, heap: 0 };
  const b = R.basket[Math.max(0, Math.min(3, w.heap))];
  if (basketOnly) { roomBlit(b.slice(0, 5), b[5], b[6]); return; }
  const mv = d && d.stage && d.stage.en.d.move, fr = mv && WASH_HANDS[mv] ? d.stage.i : -1;
  for (let i = 0; i < w.n; i++) {
    const [s, sx, sy, pw, ph, x0, y0] = R.wash[i], im = roomArt([s, sx, sy, pw, ph], x0, y0), mine = fr >= 0 && i === w.n - 1 && w.hold === null, H = WASH_HANDS[mv];
    const [ox, low] = mine ? H[Math.max(0, Math.min(H.length - 1, fr - WASH_FROM[mv]))] : [0, 0], x = x0 + ox, y = y0 + low;
    const open = Math.max(0.12, 1 - low / 40), top = 5, len = Math.max(0, Math.round((ph - top) * open));      // gathered up while it's low, falling open as it goes up
    ctx.drawImage(im.c, im.x, im.y, pw, top, x, y, pw, top);
    for (let r = 0; r < len; r += 3) {          // (from its lower end up, so the hem always shows)
      const src = ph - len + r, h = Math.min(3, len - r), sway = low ? 0 : Math.round(Math.sin(now / 900 + i * 1.7 - r / 26) * 1.5 * r / 60 + Math.sin(now / 2300 + i) * r / 60);
      ctx.drawImage(im.c, im.x, im.y + src, pw, h, x + sway, y + top + r, pw, h);
    }
    R.pegs[i].forEach(([px, py], n) => { if (!mine || (fr >= WASH_PEGGED[mv][n]) === (mv === "wash_clip")) roomBlit(R.peg.slice(0, 5), px, py); });
  }
}
// her machine and the cloth on it: the wheel turns and the needle goes while her hands feed the cloth, and rests when they reach back
const SEW_RUN = 2.1, SEW_LOOP = 3.2, SEW_CLOTH = [121, 129, 40, 12];
const sewNow = () => !!(vis && vis.view === "study" && stg && stg.d.move === "sew_guide" && stg.idx >= stg.chain.length && !stageHeld);
function drawSewing(now, d, LT) {
  const R = man.rooms.study, on = sewNow(), go = on && ((now - stg.start) / 1000) % SEW_LOOP < SEW_RUN;
  const put = r => roomBlit(r.slice(0, 5), r[5], r[6]);
  put(R.drape[go ? Math.floor(now / 380) % 4 : 0]);
  if (on && d && d.stage) {        // her hands on the cloth: that strip of her picture (cloth and hands) again, over the table
    const g = d.stage, [cx, cy, cw, ch] = SEW_CLOTH;
    her(d, LT, c => { c.save(); c.beginPath(); c.rect(cx, cy, cw, ch); c.clip(); JS3.draw(c, g.en, g.i, g.x, g.y, null); c.restore(); });
  }
  put((homeHas("singer") && man.shop ? man.shop.singer : R.machine)[go ? Math.floor(now / 55) % 4 : 0]);
}
// ---- small fix (22 Dec): he asks for something while her hands are full. She says so, takes the thing back and puts it down
// first, comes back to him, and then does it (before, the thing jumped back to its place the moment the scene began).
const CARRY_AFTER_MAX = 120000;
let carryAfter = null;      // { run, ok, view, spot, at, still }: what he asked for, waiting until her hands are free
const handsFull = () => !!carry && (carry.hidden || carry.phase === "put");
function putDownFirst(now, run, ok) {
  const T = THINGS[carry.id], spot = vis && !/^thing_/.test(vis.spot) && spotOf(vis.view, vis.spot).view === "front" ? vis.spot : "stand";
  const fresh = !carryAfter;
  carryAfter = { run, ok, view: S.view, spot, at: now, still: 0 };
  menu = null;
  if (fresh) { dlg.queue = []; dlg.cur = null;
    const line = T.gone ? PUT_DOWN_FIRST.gone : PUT_DOWN_FIRST.back;
    sayAll(steps(pickFrom("putdown_" + (T.gone ? "gone" : "back"), line)).map(b => [b[0], b[1].replace(/\{thing\}/g, T.name).replace(/\{it\}/g, T.they ? "them" : "it"), ...b.slice(2)])); }
  if (carry.phase === "hold") carryReturn(now);        // (still taking, bringing or showing it: she finishes that first, see carrySpec)
}
function carryAfterTick(now) {
  const w = carryAfter; if (!w) return;
  if (now - w.at > CARRY_AFTER_MAX) { carryAfter = null; return; }
  if (carry || !vis || vis.mode !== "idle" || vis.view !== S.view || (stg && stg.cat === "walk") || stageBusy(now) || fade || chatBusy) { w.still = 0; return; }
  const pos = brain().pos; if (pos && (pos.view !== vis.view || pos.spot !== vis.spot)) { w.still = 0; return; }
  if (!w.still) w.still = now;
  if (now - w.still < 400) return;                       // she's standing with him again
  carryAfter = null;
  if (!w.ok || w.ok(now)) w.run(now);
}
const CARRY_WALK = { walk_away: "carry_away", walk_toward: "carry_toward", walk_left: "carry_left", walk_right: "carry_right" };
// stageSpec hook while carry is on
function carrySpec(d, a, now) {
  const T = THINGS[carry.id], one = T.hands === "right" ? "_one" : "";
  if ((poseOverride && now < poseOverride.until) || fade || (!carry.hidden && !ctxFor(now).awake)) {   // nothing in her hands yet: she just drops the errand (handsFull keeps scenes away otherwise)
    carryEnd(now, "interrupted"); return bodySpec(d, a, now); }
  const walking = vis.mode !== "idle" || !!a.walk;
  const holding = ["bring", "use", "hold", "ret"].includes(carry.phase) || (carry.phase === "put" && !carry.dropped);
  const it = { item: T.prop, hide: undefined, look: undefined, def: undefined, yaw: 0 };
  if (walking) return holding && CARRY_WALK[d.move] ? Object.assign({}, d, it, { move: CARRY_WALK[d.move] + one, yaw: d.yaw }) : d;
  const there = (v, sp) => vis.view === v && vis.spot === sp;
  // one non-looping move: plays once it's drawn; returns the spec or null when it's over
  const once = (move, next) => {
    const nd = Object.assign({}, d, it, { move });
    const en = JS3.want(nd, true);
    if (!en) { if (now - carry.at > (T.wait || CARRY_WAIT) && !carry.hidden) { carryEnd(now, "not drawn in time"); return d; } return holding ? Object.assign({}, nd, { move: T.hands === "both" ? "hold_item_both" : "hold_item" }) : d; }
    if (!carry.t0) carry.t0 = now;
    const t = (now - carry.t0) / 1000;
    if (move === "take_up" + one && t >= 2.3) carry.hidden = true;
    if (move === "put_back" + one && t >= 2.3) carry.dropped = true;
    if (move === "put_back" + one && t >= 2.5) carry.hidden = false;
    if (t >= JS3.duration(en)) { carry.t0 = 0; carry.at = now; next(); return null; }
    return nd;
  };
  for (let guard = 0; guard < 3; guard++) {
    const ph = carry && carry.phase; if (!ph) return bodySpec(d, a, now);
    if (ph === "go") { if (!there(T.view, "thing_" + carry.id)) return d; carry.phase = "take"; carry.at = now; carry.t0 = 0; continue; }
    if (ph === "take") { const r = once("take_up" + one, () => {
        if (carry.back) { carry.phase = "bring"; brain().pos = { view: carry.back.view, spot: carry.back.spot, until: now + CARRY_MAX, doing: `bringing him the ${T.name}` }; }
        else carry.phase = "use"; }); if (r) return r; continue; }
    if (ph === "bring") { if (!carry.back || there(carry.back.view, carry.back.spot)) { carry.phase = carryAfter && !T.gone ? "hold" : "use"; carry.until = 0; carry.at = now; carry.t0 = 0; continue; }
      return Object.assign({}, d, it, { move: T.hands === "both" ? "hold_item_both" : "hold_item" }); }
    if (ph === "use") { const r = once(T.use, () => {
        if (T.gone) { carry.hidden = false; const c = carry; carry = null; brain().pos = { view: S.view, spot: (c.back || {}).spot || vis.spot, until: now + 10 * MIN, doing: "with you" }; }
        else { carry.phase = "hold"; carry.until = carryAfter ? 0 : now + CARRY_HOLD; } }); if (r) return r; continue; }
    if (ph === "hold") { if (now > carry.until) { carryReturn(now); continue; }
      return Object.assign({}, d, it, { move: T.hands === "both" ? "hold_item_both" : "hold_item" }); }
    if (ph === "ret") { if (!there(T.view, "thing_" + carry.id)) return Object.assign({}, d, it, { move: T.hands === "both" ? "hold_item_both" : "hold_item" });
      carry.phase = "put"; carry.at = now; carry.t0 = 0; continue; }
    if (ph === "put") { const r = once("put_back" + one, () => carryEnd(now)); if (r) return r; continue; }
  }
  return d;
}
function bodyAhead() {         // draw the likeliest ones ahead while he types
  if (!on3D() || !vis) return;
  const o = stageOutfit(vis.outfit), base = { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: wearsBracelet(clock()) ? ["bracelet"] : undefined };
  const c = ctxFor(clock());
  for (const m of c.sitting ? ["own_seated_wave", "cross_legs"] : ["wave", "nod_yes", "shake_no", "blow_kiss"]) {
    const def = /^own_/.test(m) && window.JuneMotion ? JuneMotion.byName[m] : null; if (/^own_/.test(m) && !def) continue;
    JS3.want(Object.assign({ move: m, yaw: 0 }, base, def ? { def } : {}), false);
  }
}
// what her body is doing right now, in words for her prompts
function bodyNow(c, now) {
  if (!vis || !c.here && !vis) return "";
  const place = (BRAIN_PLACES[vis.view + "." + vis.spot] || "").replace(/^(sit|stand|lie|lounge|pose) /, "") || inRoom(c.room);
  const JMm = window.JuneMotion, cur = stg && stg.d ? stg.d.move : null, cat = stg ? stg.cat : null;
  let post;
  if (vis.mode === "in" || vis.mode === "out") post = "walking";
  else if (vis.at && vis.at.view === vis.view && stg && stg.cat === "walk") post = "walking across the room to your spot";
  else if (c.inBed) post = c.awake ? "lying in bed" : "asleep in bed";
  else if (cat === "perch_f") post = "sitting up on the edge of the kitchen counter, where he lifted you";
  else if (cat ? /^sit/.test(cat) : c.sitting) post = "sitting down";
  else if (cat && /^kneel/.test(cat)) post = "kneeling on the floor" + (cat === "kneel_b" ? " with your back to him" : " in front of him") + "; you stay kneeling until you pick get_up";
  else if (bodyFace && cat === "stand_b") post = "standing with your back to him, as he asked; you stay turned away until you pick face_him, and any standing move you do now is done facing away from him";
  else post = "standing" + (cat === "stand_b" ? ", turned away from him (you turn round to face him when he talks to you)" : ", facing him");
  if (carry) post = { go: `on your way to get the ${THINGS[carry.id].name} he asked about`, take: `picking up the ${THINGS[carry.id].name}`,
    bring: `carrying the ${THINGS[carry.id].name} back to him`, use: `showing him the ${THINGS[carry.id].name}`, hold: `standing with him, holding the ${THINGS[carry.id].name}; you put ${THINGS[carry.id].they ? "them" : "it"} back when you pick put_it_back (or after a little while)`,
    ret: `taking the ${THINGS[carry.id].name} back where it's kept`, put: `putting the ${THINGS[carry.id].name} back` }[carry.phase] || post;
  const doing = cur && JMm && JMm.byName[cur] && !/^(idle|stand_B|sit_idle|walk_)/.test(cur) ? ` (what your body shows: ${JMm.byName[cur].says})` : "";
  const last = bodyLast && now - bodyLast.t < 60000 && JMm && (JMm.byName[bodyLast.name] || BODY_EXTRA[bodyLast.name]) ?
    `; a moment ago your body did this: ${(JMm.byName[bodyLast.name] || BODY_EXTRA[bodyLast.name]).says}` : "";
  return `${post}, ${place}${doing}${last}`;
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
  if (S.frozen && who === "June") return;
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
  if (dlg.cur.who === "June") logSaid("she", dlg.cur.t, now);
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
const SCENE_NEXT = { bend: ["hike_counter", "hike_table"], perch: ["perch_up", "part_knees"], kneel: ["tie_hair"] };
function sceneAhead(name) {           // round 2: draw the lead-up's next move while this one plays
  if (!on3D() || !SCENE_NEXT[name] || !vis) return;
  const o = stageOutfit(vis.outfit), base = { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: wearsBracelet(clock()) ? ["bracelet"] : undefined };
  for (const m of SCENE_NEXT[name]) if (!/_table$/.test(m) === (vis.view !== "dining") || !/^hike/.test(m)) JS3.want(Object.assign({ move: m, yaw: 0 }, base), false);
}
function sceneFx(name, now) {
  if (!vis || vis.mode !== "idle") return;
  sceneAhead(name);
  if (name === "wakeopen") {          // in bed: her mouth opens wide over three frames, then holds till the fade
    const frames = [1, 2, 3].map(i => "bed_B_open" + i);
    if (!man.sprites[spriteKey(OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit, "front", frames[0])]) return;
    turnedUntil = 0; fx.dance = 0;
    poseOverride = { pose: frames[0], frames, t0: now, step: 700, dir: "front", force: true, keep: true, until: now + 10 * MIN, faces3: ["open1", "open2", "open3"] };      // (3D: the same mouth steps on her face)
    return;
  }
  let pose, dir = "front", x, feet;
  if (name === "perch" || name === "part") {
    if (COUNTER_AT[vis.view] === undefined) return;
    const so = OUTFITS[vis.outfit] && OUTFITS[vis.outfit].lg ? "lingerie" : vis.outfit;
    const sp = man.sprites[spriteKey(so, "front", SCENE_FX[name])]; if (!sp) return;
    turnedUntil = 0; fx.dance = 0; fx.sway = 0;
    poseOverride = { pose: SCENE_FX[name], dir, x: COUNTER_AT[vis.view], feet: COUNTER_TY + sp.feet, force: true, keep: true, noShadow: true, until: now + 10 * MIN };
    if (on3D()) {      // round 2: her 3D body walks up to the counter on the floor, is lifted up (perch_up) and drawn raised by the counter's height
      const floorF = (BEND_AT[vis.view] || [0, poseOverride.feet])[1];
      Object.assign(poseOverride, { feet: floorF, rise: floorF - poseOverride.feet, m3: name === "perch" ? "perch" : "part_knees" });
    }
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
  if (name === "aftera") { S.afterLook = "after_A"; poseOverride = { pose, dir, x, feet, force: true, keep: true, until: now + 30 * MIN, m3: "after_glow" }; return; }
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
    if (!man.sprites[spriteKey(so, "front", frames[0])] && !on3D()) { runFx("dance", now); return; }      // (round 3: the 3D body dances it in any outfit)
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
  if (handsFull() && (SCENE_FX[name] !== undefined || POSE_FX[name] || ["back", "dance", "tsway", "hem"].includes(name))) return;      // small moves only while she's carrying something
  if (name === "candleson") { HOL.candles = now; return; }
  if (name === "candlesoff") { HOL.candles = 0; HOL.smoke = now; if (window.JuneAudio) JuneAudio.sfx("swish", 0.2); return; }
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
  if (a.gift && (S.gifts[a.id] || 0) > 1) return null;         // a gift's first-time line only the very first time he gives it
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
  return ACTIONS.filter(a => a.b === b && a.tier <= c.tier && (c.here || a.call) && a.when(c) && !(shopWearing() && (a.fade || SHOP_HIDE.has(a.id))) && !(a.id === "change" && vis && vis.outfit === "wintercoat") && !(OUTDOORS.has(c.room) && c.here && (OUT_HIDE.has(a.id) || (a.id === "slip" && c.tier < DARE_TIER.lg) || (a.fade && a.id !== "carry"))));
}
function doAction(a, now, over) {      // over: typed-chat beats that replace her scripted line
  if (S.frozen) { frozenNote(); return; }
  if (reactPending) return;
  const c = ctxFor(now);
  menu = null;
  if (handsFull() && c.here && !a.menu && (a.b !== "talk" || a.fade || a.goto)) {          // her hands are full: that first
    if (a.cost && S.money < a.cost) { say(null, `You need ${money(a.cost)}. You have ${money(S.money)}.`, ""); return; }
    putDownFirst(now, n => doAction(a, n, over), n => available(a.b, ctxFor(n)).includes(a)); return; }
  carryAfter = null;
  if (a.menu === "dates") { openDates(c); return; }
  if (a.menu === "games") { openGames(c); return; }
  if (a.menu === "outfits") { openOutfits(c); return; }
  if (a.menu === "lingerie") { openLingerieShop(c); return; }
  if (a.menu === "clothes" || a.menu === "patterns") { openClothesShop(a.menu === "patterns"); return; }
  if (a.menu === "home") { openHomeShop(); return; }
  if (a.menu === "xmasgift") { JuneXmas.openGifts(); return; }
  if (a.menu === "wear") { openWearMenu(c); return; }
  if (a.menu === "slip") { openSlipMenu(c); return; }
  if (a.cost) {
    if (S.money < a.cost) { say(null, `You need ${money(a.cost)}. You have ${money(S.money)}.`, ""); return; }
    S.money -= a.cost; if (window.JuneAudio) JuneAudio.sfx("register", 0.35);
  }
  if (a.cost || a.gift) { S.gifts[a.id] = (S.gifts[a.id] || 0) + 1; (S.giftWhen || (S.giftWhen = {}))[a.id] = now; }      // what he gave her (she knows it came from him)
  S.seen[a.id] = 1;
  if (a.logs) logToday(a.logs);
  dlg.queue = []; dlg.cur = null;
  // fade-to-black scenes: at most FADE_LIMIT.perDay a day (her day), at least FADE_LIMIT.gapH hours apart
  if (a.fade && !(S.dev && S.dev.unlimited)) {
    const why = fadeBlocked(now);
    if (why) { turnRound(now, a); sayAll(steps(pickFrom("fade_" + why, FADE_LIMIT[why]))); addLove(paced(0.5, now)); save(); return; }
  }
  if (a.id === "flowers") S.flowerKind = on3D() ? "roses" : pickFrom("flowerkind", Object.keys(FLOWER_KINDS));     // her 3D bouquet is red and pink roses
  if (a.busyNo && c.busy && Math.random() < 0.3) {
    turnRound(now, a); logDid(didText(a), now);
    reactThen({ what: `${didText(a)} But you're in the middle of something (${forJune((ACTIVITIES[c.act] || {}).doing || "your work")}), so you playfully put him off for now, without being cold.`, a }, steps(pickFrom("notnow", NOT_NOW)), st => { sayAll(st); addLove(paced(0.5, clock())); save(); });
    return;
  }
  const uses = (S.uses[a.id] || []).filter(t => now - t < 4 * HOUR);
  let g = a.love * Math.pow(0.5, uses.length);
  if (a.gift) g *= 1.5 - S.love / 100;                 // gifts count most when she's low
  if (a.gift && HOLIDAYS[c.hol] && HOLIDAYS[c.hol].gift) g *= 1.5;          // a present on her birthday, your anniversary or Valentine's Day
  uses.push(now); S.uses[a.id] = uses;
  if (S.mood && --S.mood.left <= 0) S.mood = null;
  // which line: the first-time scene, a line for this situation, or her usual lines for her stage
  let line = over ? null : firstScene(a, c.tier, c);
  const isFirst = !!line;
  if (line && a.first && !a.gift) addMemory(`A first between us: he chose "${a.label}". I'll never forget it.`, 8, "game");
  else if (a.fade && ((S.dev && S.dev.unlimited) || !fadeBlocked(now))) addMemory(`We slipped away together ("${a.label}").`, 6, "game");
  const sit = situations(c, a).filter(k => a.situ && a.situ[k]);
  const only = sit.find(k => (a.only || []).includes(k));          // situations that always use their own lines
  if (a.id === "radio" && !radio().on) radioSet(true, null, RADIO_ROOM[c.room] ? c.room : "living", now, "him");          // 22 Dec: it really comes on
  const look = a.id === "hol_keeps" && holKeepLook();
  if (over) line = over;
  else if (look) line = look;
  else if (line) {}
  else if (only) line = drawLine(a.id, fitting(poolOf(a.situ[only], c.tier, only + ":"), c));
  else {
    const ok = pool => pool.filter(([, l]) => fits(l, c));
    const soft = ok(sit.flatMap(k => poolOf(a.situ[k], c.tier, k + ":")));
    const again = uses.length > 2 ? ok(poolOf(a.again, c.tier, "again:")) : [];
    const fa = fresh(a.id, again), fs = fresh(a.id, soft);
    if (fa.length && Math.random() < 0.5) line = drawLine(a.id, fa);           // she notices you repeating
    else if (fs.length && Math.random() < (a.situP ?? 0.6)) line = drawLine(a.id, fs);
    else {
      let pool = fitting(poolOf(a.lines, c.tier), c);
      if (a.gift && (S.gifts[a.id] || 0) <= 1) { const f = pool.filter(([, l]) => !GIFT_REPEAT_RX.test(JSON.stringify(l))); if (f.length) pool = f; }   // the first one isn't "another one"
      line = drawLine(a.id, pool, true);
    }
  }
  if (a.id === "radio" && !over) line = radioLines(line);
  logDid(didText(a), now);
  const ai = !over && reactOn(a);          // 23 Dec: Claude writes what she says; the line picked above keeps its movements (and steps in if Claude can't be reached)
  if (ai) { if (!keepsBack(a, c)) turnRound(now, a, c); reactThen({ what: didText(a), notes: reactNotes(a, c, uses, isFirst), a }, steps(line), st => { now = clock(); finish(st); }); return; }
  finish(steps(line));
  function finish(st) {
  if (a.gift) addMemory(giftMemory(a, st), a.cost >= 7 ? 7 : 5, "game");      // 19 Dec: what it was, in her own words (the brand, the charm, the song...)
  if (a.gift && !over && !st.ai && a.id !== "hol_valentine") holGift(st, c);
  holKeepAct(a, st, over || st.ai);
  if (!over) contextBeats(a, c, st, now);
  else if (a.fade && FADE_PREP[c.act]) st.unshift(...steps(pickFrom("prep_" + c.act, FADE_PREP[c.act], c)));
  const extra = [only && a.situFx ? a.situFx[only] : a.fx, a.pose && Object.keys(POSE_FX).find(k => POSE_FX[k] === a.pose), a.hearts && "hearts" + a.hearts].filter(Boolean).join(" ");
  if (extra) st[0][2] = ((st[0][2] || "") + " " + extra).trim();
  if (a.call || a.goto) S.fadeBed = null;             // calling her always gets her up and moving
  if (a.game) { if (c.cooking && !gameOn()) st.unshift(["happy", "(She turns off the stove and dries her hands.)", "", ""]); gameStart(a.game, now, st); addLove(paced(g, now)); save(); return; }
  if (a.rummy) { startRummy(now, st); addLove(paced(g, now)); save(); return; }
  if (a.tease && c.tier >= 3 && ((S.dev && S.dev.unlimited) || !fadeBlocked(now)) && Math.random() < TEASE.bedChance) {
    st.push(...steps(pickFrom("tease_bed", TEASE.toBed)));            // she leads you to bed: fade (daily limit applies)
    S.fadeStay = false;
    const last = st[st.length - 1]; last[2] = ((last[2] || "") + " fade").trim();
  }
  if (a.call && wxShut(S.view, "stand", now)) { sayAll(steps(pickFrom("wx_nocall", JuneWX.nocall.rain))); save(); return; }          // out in the rain? you come in
  if (a.call) { S.called = { view: S.view, until: now + 20 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 20 * MIN); sayAll(st); addLove(paced(g, now)); save(); return; }
  if (a.together) togetherStart(a, now);
  if (a.xmas) JuneXmas.start(a, now);
  if (a.slice && S.cake) S.cake.left--;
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
  if (a.together || keepsBack(a, c)) turnedUntil = 0; else turnRound(now, a, c);
  sayAll(st);
  addLove(paced(g, now));
  save();
  }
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
  else if (!a.fade && ["touch", "give", "act"].includes(a.b) && c.busy && SETDOWN[c.act] && Math.random() < 0.55 && !a.keepBack && !a.game)
    st.unshift(...steps(pickFrom("setdown_" + c.act, SETDOWN[c.act], c)));
  if (st.ai) return;          // Claude already knows her day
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
  const items = Object.entries(OUTFITS).filter(([id, o]) => id !== (vis && vis.outfit) && (!o.night || (OUTDOORS.has(c.room) ? canDare(id, c.tier) : night || c.tier >= 2)) && !o.lg && outfitOwned(id, o))
    .map(([id, o]) => ({ label: o.name, fn: now => {
      const line = OUTFITS[id].night && !night ? pickFrom("change_nightie", CHANGE_LINES.nightieDay) : pickFrom("change_go", CHANGE_LINES.go);
      const back = pickFrom("change_back_" + (OUTFITS[id].night ? "night" : "day"), CHANGE_LINES.back[OUTFITS[id].night ? "night" : "day"]);
      changeInto(id, now, line, back, undefined, undefined, `${himName()} asked June to change into her ${o.name.toLowerCase()}.`);
    } }));
  menu = { title: "Change into...", items, page: 0 };
}
// lingerie outfits need something to wear: any set for "lingerie", the chemise or the robe itself for those
function outfitOwned(id, o) {
  if (o.costume) return holToday(clock()) === "halloween" && !holSoon(clock());          // her costumes come out of the trunk on Halloween afternoon
  if (o.holiday) return holToday(clock()) === o.holiday;          // each holiday outfit comes out on its own day
  if (o.shop) return wardrobe().includes(id);
  if (!o.lg) return true;
  const L = lgState();
  if (!L.owned.length) return false;
  return !o.needs || L.negs.includes(o.needs);
}
// where she walks off from: where she really is (vis.at), else the given place
const outFrom = st => vis.at && vis.at.view === vis.view && spotOf(vis.view, vis.spot).mattress === undefined ? { x: vis.at.x, feet: vis.at.f } : { x: st.x, feet: Math.max(st.feet, 200) };
// she says `line`, slips out to change (walks off toward you) and comes back in `id`, saying `back`
let dareWords = false;          // typed chat: she has already said yes in her own words
function changeInto(id, now, line, back, until, then, what) {     // then(): runs once she's out of sight (e.g. swap her underwear); what: what he did, in words (Claude then writes her lines)
  if (reactPending) return;
  if (handsFull() && herHere()) { const dw = dareWords; putDownFirst(now, n => { dareWords = dw; changeInto(id, n, line, back, until, then, what); dareWords = false; }); return; }
  if (what) logDid(what, now);
  if (what && !(vis && OUTFITS[id].night && OUTDOORS.has(man.rooms[vis.view].room))) {          // (outside in a nightie: her own dare lines)
    turnRound(now, null); reactThen({ what, notes: ["You go to the other room to change, and come back wearing it."], back: back && steps(back) }, steps(line), (st, bk) => changeInto(id, clock(), st, bk, until, then)); return; }
  carryAfter = null;
  menu = null; dlg.queue = []; dlg.cur = null;
  const dare = !!vis && OUTFITS[id].night && OUTDOORS.has(man.rooms[vis.view].room);
  if (dare) { if (!dareWords) line = pickFrom("dare_go", DARE.go); back = pickFrom("dare_back", DARE.back); const t0 = then; then = () => { if (t0) t0(); S.dare = { oid: id, until: nextBlock(clock()), said: true, n: 0 }; }; }
  sayAll(steps(line)); addLove(paced(1, now)); S.seen.change = 1;
  const req = t => ({ oid: id, until: until ? t + until : nextBlock(t) });
  if (vis && vis.mode === "idle") {
    const sp = spotOf(vis.view, vis.spot);
    const start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
    poseOverride = null; turnedUntil = 0;
    vis = { view: vis.view, outfit: vis.outfit, mode: "out", ...outFrom(start), why: "going to change",
      after: t => { if (then) then(); if (until !== -1) S.outfitReq = req(t); pendingArrive = n => { if (back) sayAll(steps(back)); burst("spark", 8, n, 60); }; save(); } };
  } else { if (then) then(); if (until !== -1) S.outfitReq = req(now); }
  save();
}

// ---------------------------------------------------------------- shopping and home upgrades (22 Dec)
// S.wardrobe = [outfit ids he bought]   S.wardrobeAt = { id: from when she picks it by herself }   S.sewing = { id, at }
// S.home = { id: { bought, at, in } }: at = when the truck comes, in = 1 once it's standing in the room   S.cake = { at, left }
// S.together = { act, until }: something he asked her to do with him (television, records, the vanity, a cake)
// Data, prices and lines are in shop.js; the furniture is assets/sheet_shop.png + man.shop (tools/export_shop.py).
const wardrobe = () => S.wardrobe || (S.wardrobe = []);
const homeS = () => S.home || (S.home = {});
const homeHas = id => !!(S && S.home && S.home[id] && S.home[id].in);
const cakeOn = now => !!(S.cake && S.cake.left > 0 && now >= S.cake.at && now - S.cake.at < SHOP_CAKE_HOURS * HOUR);
window.JuneShop = { has: homeHas, owns: id => !!S && wardrobe().includes(id) };
const shopWearing = () => !!(vis && OUTFITS[vis.outfit] && OUTFITS[vis.outfit].shop);
function shopBoot() {            // the old sprites have no picture of the new outfits: they borrow the house dress's (her 3D body wears the real ones)
  for (const k of Object.keys(man.sprites)) if (k.startsWith("housedress|")) for (const id of [...Object.keys(SHOP_CLOTHES), ...Object.keys(HOL_COSTUMES), ...Object.keys(HOL_OUTFITS), "wintercoat"]) man.sprites[id + k.slice(10)] = man.sprites[k];
  const R = man.rooms, st = (v, o) => Object.assign({}, R[v].spots.stand, o);
  R.kitchen_stove.spots.mixer = st("kitchen_stove", { view: "back", pose: "stand_A", x: 108, feet: 186 });
  for (const [v, o] of Object.entries((man.shop || {}).rooms || {})) {          // the re-laid rooms (tools/export_shop.py): keep the first layout, so either can be put in
    for (const [k, p] of Object.entries(o.spots)) if (!R[v].spots[k]) R[v].spots[k] = st(v, p);
    if (o.base) R[v].bg = o.base.bg;            // (her first dresser has a little mirror now, 22 Dec)
    o.first = { bg: R[v].bg, spots: Object.fromEntries(Object.keys(o.spots).map(k => [k, Object.assign({}, R[v].spots[k])])) };
  }
}
// what's in the house decides what she can do there
function shopApply() {
  for (const [id, o] of Object.entries(SHOP_BRAIN)) if (homeHas(o.needs)) BRAIN_OPTS[id] = o; else delete BRAIN_OPTS[id];
  for (const [k, [id, t]] of Object.entries(SHOP_PLACES)) if (homeHas(id)) BRAIN_PLACES[k] = t; else delete BRAIN_PLACES[k];
  // each big piece brings its own layout of the room, so nothing is squeezed: other background, other places to sit and stand
  for (const [v, o] of Object.entries((man.shop || {}).rooms || {})) {
    if (window.JuneDecor && JuneDecor.owns(v)) continue;          // laid out for the season just now (decor.js)
    const on = homeHas(o.needs), R = man.rooms[v], L = on ? o : o.first; if (!o.first || R.bg === L.bg) continue;
    R.bg = L.bg; for (const k of Object.keys(L.spots)) Object.assign(R.spots[k], L.spots[k]);
    if (window.JuneLight) JuneLight.setLayout(v, on);
    if (vis && vis.view === v) vis = null;
  }
  const hf = homeHas("hifi"), vn = homeHas("vanity"), sp = man.rooms.bedroom_dresser.spots, kept = vn ? "vanity" : "dresser";
  THINGS.perfume.x = vn ? 132 : 131; if (sp.thing_perfume) sp.thing_perfume.x = THINGS.perfume.x;
  THINGS.perfume.says = `goes to your ${kept} in the bedroom, picks up the perfume he gave you and brings it to show him`;
  GIFT_FACTS.perfume = `a pink glass bottle; it sits on your ${kept}`; GIFT_FACTS.note = `kept on your ${kept}, the newest in your keepsake box`; GIFT_FACTS.ribbon = `pink; tied to ${vn ? "your vanity mirror" : "the little mirror on your dresser"}`;
  if (BRAIN_PLACES["bedroom_dresser.model"]) BRAIN_PLACES["bedroom_dresser.model"] = vn ? "pose at your vanity mirror" : "pose by the little mirror on your dresser";
  GIFT_FACTS.record = hf ? "kept on top of the console radio, in easy reach of the hi-fi he bought; you play them on it" : "kept by the console radio; you have no record player yet, so you can't play them; you hum them instead";
  if (window.JuneDecor) JuneDecor.apply();          // a new television moves the Christmas tree too
}
// The caption under the room speaks to the player. An errand's own words ("for him", "your name on it") are written for June,
// so captions have their own: T.seen and T.brief = the thing as the player would call it, long and short; worded by what she's doing with it this moment
function errandCaption() {
  const T = carry && THINGS[carry.id]; if (!T) return null;
  const n = T.brief || "the " + T.name, own = !!T.own;          // own = it's hers, she isn't getting it for him
  return { go: `fetching ${T.seen ? "the " + T.seen : n + " for you"}`, take: `picking up ${n}`, bring: own ? `coming back with ${n}` : `bringing you ${n}`,
    use: T.use === "hand_over" ? `handing you ${n}` : T.use === "shake_present" ? `giving ${n} a little shake` : `showing you ${n}`,
    hold: `holding ${n}`, ret: `putting ${n} back`, put: `putting ${n} back` }[carry.phase] || null;
}
const captionDoing = a => errandCaption() || (/\bhim\b/.test(a.doing) ? "with you" : a.doing);
const couchDx = () => homeHas("tv") || (window.JuneDecor && JuneDecor.owns("living_couch")) ? -14 : 0;          // the couch moved over for the television
// where his little gifts sit once the vanity has taken the dresser's place
const SHOP_GIFT_AT = { perfume: { x: 128, y: 116 }, ribbon: { x: 119, y: 88 }, notes: { x: 154, y: 103 } };
const GIFT_AT_FIRST = { ribbon: { x: 130, y: 101 }, notes: { x: 158, y: 115 } };          // the little mirror, and on top of the jewelry box
const shopShift = g => g.view === "bedroom_dresser" ? (homeHas("vanity") ? SHOP_GIFT_AT : GIFT_AT_FIRST)[typeof g.art === "string" ? g.art : "notes"] || g : g;
// her own pick for the day from what he bought her (the rest of the week she wears what she always wore)
function shopPick(o, dow, min, dom, now) {
  if (!S || !S.wardrobe || !S.wardrobe.length || (OUTFITS[o] || {}).night) return o;
  const day = juneDate(now), own = S.wardrobe.filter(id => now >= ((S.wardrobeAt || {})[id] || 0));
  if (day.getMonth() === 11 && (dom === 24 || dom === 25)) {          // the Santa dress on Christmas Eve, the green velvet on Christmas Day (or the one she has)
    const x = (dom === 24 ? ["santa", "christmas"] : ["christmas", "santa"]).find(id => own.includes(id)); if (x) return x; }
  if (dow === 0 && min < H(16)) return o;            // church, and Sunday dinner after it
  const eve = min >= H(16), dressy = eve && (dow === 5 || dow === 6 || dow === 0), h = k => hash32(S.seed + "|wear|" + k + "|" + dom + "|" + (eve ? 1 : 0));
  const can = own.filter(id => SHOP_CLOTHES[id].when === (dressy ? "evening" : "day") || (!dressy && eve && SHOP_CLOTHES[id].when === "evening" && h("e") % 4 === 0));
  return can.length && h("own") % 5 < 3 ? can[h("which") % can.length] : o;
}
// ---- the menus
const shortOf = it => { menu = null; say(null, `You need ${money(it)}. You have ${money(S.money)}.`, ""); };
const boughtNote = (id, now, paid) => { if (paid && window.JuneAudio && JuneAudio.sfx) JuneAudio.sfx("register", 0.35); (S.giftWhen || (S.giftWhen = {}))[id] = now; };
function openClothesShop(sew) {
  const c = ctxFor(clock()), key = sew ? "sew" : "cost";
  const items = Object.entries(SHOP_CLOTHES).filter(([id, o]) => !wardrobe().includes(id) && shopInSeason(o) && (S.sewing || {}).id !== id).sort((a, b) => (a[1].tier > c.tier) - (b[1].tier > c.tier) || a[1][key] - b[1][key]);
  menu = { title: sew ? "Pattern and cloth..." : "Everyday clothes...", page: 0, items: items.map(([id, o]) => ({ label: o.name, price: o[key], dim: S.money < o[key] || o.tier > c.tier, isNew: o.tier <= c.tier,
    fn: now => {
      if (o.tier > c.tier) { menu = null; say(null, `(${o.name}: she'd feel shy about that one. Wait until she's ${STAGES.find(s => s.tier === o.tier).name}.)`, ""); return; }
      if (S.money < o[key]) { shortOf(o[key]); return; }
      if (sew) {
        if (S.sewing) { menu = null; say(null, `(She's still sewing the ${SHOP_CLOTHES[S.sewing.id].name.toLowerCase()}.)`, ""); return; }
        S.money -= o.sew; boughtNote("sew_" + id, now, true); S.sewing = { id, at: now + SHOP_SEW_HOURS * HOUR }; menu = null; turnRound(now, null);
        addMemory(`My husband brought me the pattern and cloth for a ${o.name.toLowerCase()}. I'm sewing it on my new Singer.`, 6, "game");
        const w = `${himName()} brought June the pattern and cloth for a ${o.name.toLowerCase()}, to sew on her new Singer.`; logDid(w, now); addLove(paced(4, now)); save();
        reactThen({ what: w }, steps(pickFrom("shop_sew_start", SHOP_SEW_START)), st => { sayAll(st); save(); }); return;
      }
      S.money -= o.cost; boughtNote("wear_" + id, now, true); clothesGet(id, now, pickFrom("shop_" + id, o.lines), pickFrom("shop_back", SHOP_BACK), `${himName()} bought June a new outfit: the ${o.name.toLowerCase()}.`);
      addMemory(`My husband bought me a new outfit: the ${o.name.toLowerCase()}.`, 7, "game"); addLove(paced(5 * (1.5 - S.love / 100), now)); save();
    } })) };
  if (!items.length) menu.empty = "She has them all!";
}
// it's hers from now on: she goes and puts it on, and wears it by herself from the next part of the day
function clothesGet(id, now, line, back, what) {
  wardrobe().push(id); (S.wardrobeAt || (S.wardrobeAt = {}))[id] = nextBlock(now); boughtNote("wear_" + id, now); logToday("new_outfit");
  changeInto(id, now, line, back, undefined, undefined, what);
}
function openHomeShop() {
  const H2 = homeS(), items = Object.entries(SHOP_HOME).sort((a, b) => a[1].cost - b[1].cost).filter(([id]) => !H2[id]);
  menu = { title: "For the house...", page: 0, items: items.map(([id, o]) => ({ label: o.name, price: o.cost, dim: S.money < o.cost, isNew: true,
    fn: now => {
      if (S.money < o.cost) { shortOf(o.cost); return; }
      S.money -= o.cost; H2[id] = { bought: now, at: now + SHOP_DELIVERY_MIN * MIN }; menu = null; boughtNote("home_" + id, now, true); turnRound(now, null);
      addMemory(`My husband ordered a ${o.short} for our house!`, 8, "game"); logToday("home_order");
      { const w = `${himName()} ordered something new for the house, for June: ${o.name.toLowerCase()} (${o.fact}).`; logDid(w, now);
        reactThen({ what: w, notes: ["It isn't here yet: the truck brings it in about an hour."] }, steps(pickFrom("shop_order_" + id, o.order)), st => { sayAll(st); say(null, `(${o.name}: the truck comes in about an hour. ${o.gives}.)`, ""); save(); }); }
      addLove(paced(8 * (1.5 - S.love / 100), now)); save();
    } })) };
  const due = Object.entries(H2).filter(([, h]) => !h.in).map(([id]) => id);
  if (!items.length) menu.empty = due.length ? "On its way!" : "The house has it all!";
}
// ---- every second: deliveries, the sewing, the cake
let shopTickAt = 0, hifiAt = 0;
function shopTick(now) {
  if (!S || now - shopTickAt < 700) return; shopTickAt = now;
  if (S.together && now >= S.together.until) S.together = null;
  recordTick(now); recordNext(now);
  const calm = !S.date && !fade && !dlg.cur && !dlg.queue.length && !menu && !chatOn && !chatBusy && !carry && !tableOn() && !held(now) && (!vis || vis.mode === "idle");
  if (!calm || document.hidden) return;
  const due = Object.keys(homeS()).filter(id => !S.home[id].in && now >= S.home[id].at && SHOP_HOME[id]);
  if (due.length) {
    const bring = () => { for (const id of due) { S.home[id].in = 1; S.home[id].said = 0; addMemory(`The ${SHOP_HOME[id].short} my husband bought came today.`, 6, "game"); } shopApply(); save(); };
    if (due.some(id => SHOP_HOME[id].view === S.view)) fade = { t0: now, done: false, label: "A delivery...", mid: bring };      // you're in that very room: it's carried in behind a fade
    else { bring(); showToast(`Delivered: ${SHOP_HOME[due[0]].name}${due.length > 1 ? " and more" : ""} (${man.rooms[SHOP_HOME[due[0]].view].title})`, 4500); }
    return;
  }
  const p = plan(now); if (!herHere() || !p.awake || spotOf(p.view, p.spot).mattress !== undefined) return;
  const fresh = Object.keys(homeS()).find(id => S.home[id].in && !S.home[id].said);
  if (fresh) { S.home[fresh].said = 1; turnRound(now, null); sayAll(steps(pickFrom("shop_here_" + fresh, SHOP_HOME[fresh].here))); save(); return; }
  if (S.sewing && now >= S.sewing.at) {
    const id = S.sewing.id; S.sewing = null; turnRound(now, null);
    addMemory(`I finished sewing my ${SHOP_CLOTHES[id].name.toLowerCase()} on the new Singer.`, 6, "game");
    clothesGet(id, now, pickFrom("shop_sew_done", SHOP_SEW_DONE), pickFrom("shop_back", SHOP_BACK)); return;
  }
  if (p.act === "mixing" && vis.act === "mixing" && !cakeOn(now)) {          // a while at the mixer and there's a cake on the counter
    if (!S.baking) S.baking = now;
    if (now - S.baking > 20 * MIN || (S.dev && S.dev.unlimited)) { S.baking = 0; S.cake = { at: now, left: SHOP_CAKE_SLICES }; save(); }
  } else if (p.act !== "mixing" && S.baking) { if (now - S.baking > 10 * MIN) S.cake = { at: now, left: SHOP_CAKE_SLICES }; S.baking = 0; save(); }
}
// a record goes on: she sets it down first (S.record.on = 0), then the disc turns and she dances
function recordTick(now) {
  const p = plan(now), on = p.act === "records" && homeHas("hifi"), A = window.JuneAudio;
  if (!on) { if (S.record) { S.record = null; hifiAt = 0; if (A && A.stopRecord) A.stopRecord(); } return; }
  const near = S.view === "living_radio" || !!(S.home.goto && S.home.goto.view === "living_radio");       // he can see her put it on (else it's simply playing)
  if (!S.record) S.record = { on: near ? 0 : now };
  if (!S.record.on) {
    const at = herHere() && vis.spot === "hifi" && stg && stg.d.move === "play_record" && stg.idx >= stg.chain.length && !stageHeld;
    if (!hifiAt && at) hifiAt = now; if (hifiAt && !at && now - hifiAt < 3300) hifiAt = 0;
    if ((hifiAt && now - hifiAt > 3300) || !near) { S.record.on = now; hifiAt = 0; }
  }
}
function recordNext(now) {          // it ran out: she turns it over
  const A = window.JuneAudio; if (!A || !A.playRecord || !S.record || !S.record.on || A.record || now - (recordNext.at || 0) < 4000) return;
  recordNext.at = now; A.playRecord();
}
const recordOn = () => !!(S.record && S.record.on);
// plan() hook: what he asked her to do with him; and the walk to the hi-fi first
function togetherNow(now) {
  const T = S.together; if (!T || now >= T.until || !ACTIVITIES[T.act]) return null;
  const B = S.brain; if ((S.called && now < S.called.until) || (B && B.pos && now < B.pos.until)) return null;
  return T.act;
}
function togetherStart(a, now) {
  S.together = { act: a.together, until: now + 40 * MIN }; S.called = null; S.fadeBed = null; brain().pos = null; bodyAsk = null; bodyFace = null; turnedUntil = 0;
  if (a.together === "records") S.record = null;
  const v = ACTIVITIES[a.together].view; if (S.view !== v && man.rooms[v].room === man.rooms[S.view].room) S.home.goto = { view: v, at: now + 1200 };      // the other half of the room: you go along with her
  logToday("together_" + a.together);
}
function shopLook(now) {          // the view follows her to the other half of the same room
  const g = S.home && S.home.goto; if (!g || now < g.at) return;
  if (dlg.cur || dlg.queue.length) { if (now - g.at < 60000) return; }
  delete S.home.goto; if (!S.together || S.view === g.view) return;
  S.view = g.view; vis = null; menu = null; save();
}
// ---- in her words: what he bought (both prompts read this through giftsText)
function shopText(now) {
  const out = [];
  for (const [id, h] of Object.entries(S.home || {})) if (SHOP_HOME[id]) out.push(h.in ? `- ${SHOP_HOME[id].name} for the house (${SHOP_HOME[id].fact})` : `- ${SHOP_HOME[id].name} for the house (ordered; the truck hasn't come yet, so you don't have it yet)`);
  for (const id of S.wardrobe || []) if (SHOP_CLOTHES[id]) out.push(`- ${SHOP_CLOTHES[id].name} (yours to wear${vis && vis.outfit === id ? "; you have it on right now" : ""})`);
  if (S.sewing) out.push(`- Pattern and cloth for a ${SHOP_CLOTHES[S.sewing.id].name.toLowerCase()} (you're sewing it on the new Singer; ready ${S.sewing.at - now < 6 * HOUR ? "very soon" : "tomorrow"})`);
  if (cakeOn(now)) out.push(`- (You baked a pink layer cake with your mixer; ${S.cake.left} of ${SHOP_CAKE_SLICES} slices are left on the kitchen counter)`);
  return out;
}
const showNow = () => { const { dow, min } = juneInfo(clock()); return tvShow(dow, min); };
Object.defineProperty(ACTIVITIES.tv, "doing", { enumerable: true, get: () => S && min24() ? "watching " + showNow() + " on television" : "watching television" });
const min24 = () => juneInfo(clock()).min >= H(10);
// ---- drawing: the furniture in the room (front = the pieces nearer to you than she is)
const tvCv = document.createElement("canvas"); tvCv.width = 14; tvCv.height = 26;
const TV_G = ["#1c2628", "#3c4c50", "#66797c", "#98aaaa", "#cfdcd8"];
function tvPicture(now, kind) {
  const g = tvCv.getContext("2d"), r = (x, y, w, h, c) => { g.fillStyle = TV_G[c]; g.fillRect(x, y, w, h); }, t = Math.floor(now / 260), cut = Math.floor(now / 6500) % 3;
  r(0, 0, 14, 26, 2);
  const head = (x, y, c, talk) => { r(x, y, 4, 5, 4); r(x, y - 1, 4, 2, c); if (talk && t % 2) r(x + 1, y + 3, 2, 1, 1); };
  if (kind === 1) {                      // a rider against the hills
    r(0, 0, 14, 12, 3); r(0, 12, 14, 14, 1); r(0, 9, 5, 4, 2); r(8, 10, 6, 3, 2);
    const y = 10 + t % 2, x = cut === 2 ? 3 : 5; r(x - 2, y + 6, 8, 3, 0); r(x + 5, y + 4, 2, 3, 0); r(x - 2, y + 9, 1, 4 - t % 2, 0); r(x + 4, y + 9, 1, 3 + t % 2, 0); r(x + 1, y + 1, 3, 5, 4); r(x, y, 5, 1, 0); r(x + 1, y - 2, 3, 2, 0);
  } else if (kind === 2) {               // two people in a parlor
    r(0, 18, 14, 8, 1); r(1, 4, 4, 6, 3); if (cut === 1) { head(5, 7, 0, true); r(3, 12, 8, 12, 3); } else { head(2, 9, 0, t % 14 < 7); r(1, 14, 5, 9, 3); head(8, 10, 1, t % 14 >= 7); r(7, 15, 6, 8, 0); }
  } else if (kind === 3) {               // a singer and the band
    r(0, 0, 14, 26, 1); r(5, 2, 4, 20, 2); const s = t % 4 < 2 ? 0 : 1; head(5 + s, 8, 0, true); r(4 + s, 13, 6, 9, 0); r(6 + s, 13, 2, 3, 4);
    for (let i = 0; i < 3; i++) { r(i * 5 + 1, 20 + (t + i) % 2, 3, 6, 3); }
  } else { r(0, 0, 14, 26, 3); r(9, 3, 4, 5, 4); head(5, 7, 0, t % 9 < 6); r(3, 12, 8, 7, 0); r(6, 12, 2, 4, 4); r(0, 18, 14, 8, 1); if (cut === 2) r(1, 14, 3, 4, 4); }
  g.fillStyle = "rgba(255,255,255,.13)"; g.fillRect(0, Math.floor(now / 90) % 34 - 4, 14, 3);
}
const tvOn = now => { const p = plan(now); return p.act === "tv" && !!vis && vis.view === "living_couch" && (vis.mode === "idle") && vis.spot === "sit" && !!stg && stg.d.move === "watch_tv" && stg.idx >= stg.chain.length; };
let tvT0 = 0;
function shopDraw(now, LT, d, front) {
  const A = man.shop; if (!A || !S.home) return;
  const put = r => roomBlit(r.slice(0, 5), r[5], r[6]);
  if (S.view === "living_couch" && homeHas("tv") && !front) {              // (the set itself is part of the room picture)
    if (tvOn(now)) {
      if (!tvT0) tvT0 = now; const k = now - tvT0;
      if (k > 900) {
        tvPicture(now, tvKind(showNow())); const open = Math.min(1, (k - 900) / 500);
        for (const [x, y0, y1] of A.screen) { const h = y1 - y0 + 1, hh = Math.max(1, Math.round(h * open)); ctx.drawImage(tvCv, x - A.screen[0][0], 0, 1, 26, x, y0 + Math.floor((h - hh) / 2), 1, hh); }
        if (LT && LT.L && LT.lamp) { ctx.fillStyle = `rgba(190,215,225,${.05 + .02 * (Math.floor(now / 260) % 3)})`; ctx.fillRect(104, 199, 40, 11); }
      }
    } else tvT0 = 0;
  }
  if (S.view === "bedroom_dresser" && homeHas("vanity") && front === !!(d && d.feet < 206)) put(A.stool[0]);          // the stool is nearer to you than her legs when she sits at the mirror
  if (front) return;
  if (S.view === "living_radio" && homeHas("hifi")) { if (S.record) put(A.disc[recordOn() ? Math.floor(now / 190) % 4 : 0]); }
  if (S.view === "kitchen_stove") {
    if (homeHas("mixer")) { const run = vis && vis.view === "kitchen_stove" && vis.act === "mixing" && vis.spot === "mixer" && stg && stg.d.move === "use_mixer" && stg.idx >= stg.chain.length; put(A.mixer[run ? 1 + Math.floor(now / 120) % 2 : 0]); }
    if (cakeOn(now)) put(A.cake[0]);
  }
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
function changeUnder(now, line, back, then, outfit, what) {         // keep (or put on) her clothes; change what's underneath
  const cur = vis ? vis.outfit : plan(now).outfit;
  const keep = S.outfitReq && now < S.outfitReq.until ? S.outfitReq.until - now : 0;
  changeInto(outfit || cur, now, line, back, outfit ? 0 : (keep || -1), then, what);     // -1: she stays on her own schedule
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
      S.money -= it.cost; if (window.JuneAudio) JuneAudio.sfx("register", 0.35); S.gifts["lg_" + id] = 1; (S.giftWhen || (S.giftWhen = {}))["lg_" + id] = now; addMemory(`My husband bought me the ${it.name.toLowerCase()}.`, 7, "game"); logToday("lingerie"); logToday("lg_" + kind);
      if (kind === "set") L.owned.push(id);
      if (kind === "garter") L.garters.push(id);
      if (kind === "neg") L.negs.push(id);
      addLove(paced(LINGERIE.love * (1.5 - S.love / 100), now));
      const c2 = ctxFor(now);
      const open = pickFrom("lg_open_" + id, it.lines, c2), bought = `${himName()} bought June a present: ${it.name.toLowerCase()} (lingerie).`;
      if (kind === "garter") {          // stockings: on under whatever she's wearing now
        changeUnder(now, open, pickFrom("lg_back_st", LINGERIE.backStockings, c2), () => { L.garter = id; }, c2.lgOut ? "lingerie" : null, bought);
      } else {                          // a set (try it on alone for a while), a negligee (over the set she has on)
        const wear = kind === "neg" ? id : "lingerie";
        changeInto(wear, now, open, pickFrom("lg_back", LINGERIE.back, c2), LINGERIE.showMin * MIN, () => {
          if (kind === "set") L.wearing = id; if (!L.wearing) L.wearing = L.owned[0]; }, bought);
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
      pickFrom(on ? "lg_back_st" : "lg_back_bare", on ? LINGERIE.backStockings : LINGERIE.backBare, c), () => { L.garter = on ? id : null; }, null, `${himName()} asked June to ${on ? "put on" : "take off"} her ${LINGERIE.garters[id].short}.`);
    addLove(paced(1, now)); save(); } }));
}
function openSlipMenu(c) {
  const L = lgState(), items = [];
  // in bed she gets up first (lingerie is never worn in bed): she stands by the bed for half an hour
  const up = now => { if (c.inBed) { S.fadeBed = null; S.called = { view: S.view, until: now + 30 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 30 * MIN); } };
  const cur = vis && vis.outfit;
  for (const id of L.owned) if (!(cur === "lingerie" && L.wearing === id)) items.push({ label: LINGERIE.sets[id].name, fn: now => {
    up(now);
    changeInto("lingerie", now, pickFrom("lg_only", lgOnlyLines(id), c), pickFrom("lg_back", LINGERIE.back, c), 0, () => { L.wearing = id; }, `${himName()} asked June to slip into just her ${LINGERIE.sets[id].short}.`); } });
  for (const nid of L.negs) if (cur !== nid) items.push({ label: OUTFITS[nid].name.replace(/^Her s/, "S"), fn: now => {
    up(now);
    changeInto(nid, now, pickFrom("lg_neg_" + nid, LINGERIE.negs[nid].ask, c), pickFrom("lg_back", LINGERIE.back, c), 0, () => { if (!L.wearing) L.wearing = L.owned[0] || null; }, `${himName()} asked June to slip into ${OUTFITS[nid].name.toLowerCase()}.`); } });
  items.push(...garterItems(L, c));
  menu = { title: "Slip into...", items, page: 0 };
  if (!items.length) menu.empty = L.owned.length ? "She's already wearing it." : "Buy her a set first (Give).";
}
function openWearMenu(c) {
  const L = lgState(), items = [];
  const inLg = (OUTFITS[vis && vis.outfit] || {}).lg;
  const pick = (id, lines) => now => {
    menu = null; const w = `${himName()} asked June to wear ${id ? "her " + LINGERIE.sets[id].short : "her plain everyday underthings"} under her clothes.`;
    if (inLg) {                       // she's in just her lingerie: she gets dressed again, with this underneath
      const keep = S.outfitReq; S.outfitReq = null; const o = plan(now).outfit; S.outfitReq = keep;
      changeInto(OUTFITS[o].lg ? "housedress" : o, now, pickFrom("lg_wear", lines, c), pickFrom("lg_back_under", LINGERIE.backUnder, c), 0, () => { L.wearing = id; }, w);
    } else changeUnder(now, pickFrom("lg_wear", lines, c), pickFrom("lg_back_under", LINGERIE.backUnder, c), () => { L.wearing = id; }, null, w);
    addLove(paced(1, now)); save();
  };
  for (const id of L.owned) if (id !== L.wearing || inLg) items.push({ label: LINGERIE.sets[id].name, fn: pick(id, LINGERIE.wear) });
  if (L.wearing || inLg) items.push({ label: "Her everyday underthings", fn: pick(null, LINGERIE.plain) });
  items.push(...garterItems(L, c));
  menu = { title: "Wear underneath...", items, page: 0 };
}
let pendingArrive = null;
function burst(kind, n, now, gap) {
  if (dating()) { for (let i = 0; i < n; i++) parts.push({ kind, t0: now + i * gap, life: 1400 }); return; }
  const d = juneDraw(now); if (!d) return;
  const cx = d.tx + d.s.size[0] / 2, top = d.ty + d.s.o[1];
  for (let i = 0; i < n; i++) {
    const p = { kind, t0: now + i * gap, life: 1400, x: cx - 4 + (Math.random() * 26 - 13), y: top + 6 + Math.random() * 6, vx: Math.random() * 0.01 - 0.005, vy: 0.03 };
    if (kind === "spark") { p.x = d.tx + d.s.o[0] + Math.random() * d.s.r[3]; p.y = top + Math.random() * d.s.r[4] * 0.8; p.life = 700; p.vy = 0.005; }
    if (kind === "bang") { p.x = cx + 10; p.y = top - 4; p.life = 1100; p.vy = 0.004; p.vx = 0; }
    if (kind === "dots") { parts = parts.filter(h => h.kind !== "dots"); p.x = cx + 10; p.y = top - 4; p.life = 1100; p.vy = 0; p.vx = 0; }   // never more than one "..."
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
  vis = { view: vis.view, outfit: vis.outfit, mode: "out", ...outFrom(st), mussed: true, why: "slipping out to freshen up",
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
        poseOverride = { pose: look, dir: "front", x: st.x, feet: st.feet, force: true, keep: true, until: now + 30 * MIN, m3: "after_glow", cs: look === "after_B" ? { shoulders: "both" } : undefined };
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
    } else if (bareOK(now)) { R.phase = "final"; S.fadeStay = true; sayAll(steps(pickFrom("rummy_bare", on3D() && RUMMY.bare3 ? RUMMY.bare3 : RUMMY.bare))); }      // (round 3: her 3D body crosses both arms, no briefs push)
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
  if (name === "strip" && R.pending) { R.off.push(R.pending); R.pending = null; R.shedAt = now; burst("spark", 8, now, 60); }      // (3D: she sets her cards down and slips it off: rummy_shed)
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
    if (p.where === "floor") roomBlit(p.r, man.rummy.shoes_at[0] + couchDx(), man.rummy.shoes_at[1]);
    else { y -= p.r[4] - 1; roomBlit(p.r, man.rummy.pile_at[0] + couchDx() + Math.floor((15 - p.r[3]) / 2), y); }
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
    const bx = Math.max(3, Math.min(W - w - 3, 75 + couchDx() - Math.floor(w / 2))), by = 60;
    box(bx, by, w, h, "#fffaf0");
    const tx = couchDx(); rect(73 + tx, by + h - 1, 5, 2, "#fffaf0"); rect(74 + tx, by + h + 1, 3, 1, INK); rect(73 + tx, by + h, 1, 1, INK); rect(77 + tx, by + h, 1, 1, INK); rect(75 + tx, by + h + 2, 1, 1, INK);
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

// ---------------------------------------------------------------- games at the dining table (24 Dec; rules, her play and her lines: games.js)
// Checkers, rummy and Go Fish. Nothing here waits for Claude: only her yes and what she says about the result go through
// reactThen, which has written lines to fall back on. S.tg = the game in play (saved): { k, hold: she stays at the table
// till then, at, phase, turn, ... }; left alone it stays on the table for GAME_KEEP. S.games[k] = { w, l, d, sk, run, day }.
const GAME_HOLD = 20 * MIN, GAME_KEEP = 24 * HOUR, BOARD_Y = 153, SQ = 20;
let TG = { bub: [], t: 0, plan: null, anim: null, body: null, sel: null, done: 0, drew: null, chatAt: 0, waitAt: 0, fromHim: null, ask: null, defs: null };
const tgReset = () => { TG = { bub: [], t: 0, plan: null, anim: null, body: null, sel: null, done: 0, drew: null, chatAt: 0, waitAt: 0, fromHim: null, ask: null, defs: TG.defs }; };
const gameTally = k => { const A = S.games || (S.games = {}); return A[k] || (A[k] = { w: 0, l: 0, d: 0, sk: JuneGames.SKILL.start, run: 0, day: "" }); };
// she's in her chair for the game, unless he has called her, asked her somewhere, or the day has something of its own (midnight, the fireworks)
function gameSeat(now, ha) {
  const T = S.tg; if (!T || now >= T.hold || (ha || null) !== (T.ha || null)) return false;
  return !(S.called && now < S.called.until) && !(S.brain && S.brain.pos && now < S.brain.pos.until) && !(S.together && now < S.together.until) && !(S.rummy && now < S.rummy.until);
}
const gameDoing = () => Object.assign({}, ACTIVITIES.tablegame, { doing: `playing ${TABLE_GAMES[S.tg.k].name} with you at the dining table` });
const gameOn = () => !!(S.tg && !S.date && vis && vis.mode === "idle" && vis.act === "tablegame" && vis.view === S.view);
const tableOn = () => rummyOn() || gameOn();
const gamePanel = () => gameOn() && !dlg.cur && !dlg.queue.length && !menu && !chatOn && !chatBusy && !reactPending && !fade;
function openGames(c) {
  const items = [], T = S.tg;
  if (T && T.phase !== "over" && !gameOn()) items.push({ label: `Go on with ${T.k === "checkers" ? "checkers" : TABLE_GAMES[T.k].name}`, fn: n => gameResume(n) });
  for (const k of Object.keys(TABLE_GAMES)) { const a = ACTIONS.find(x => x.id === "game_" + k); items.push({ label: a.label.replace("Play ", "").replace(/^./, x => x.toUpperCase()), isNew: !S.seen[a.id], fn: n => doAction(a, n) }); }
  menu = { title: "Play a game...", items, page: 0 };
}
function gameSit(now) {          // both of you to the table
  S.called = null; S.fadeBed = null; S.together = null; brain().pos = null; S.rummy = null; bodyAsk = null; bodyFace = null; bodyKneel = null; poseOverride = null; turnedUntil = 0;
  S.tg.hold = now + GAME_HOLD; S.tg.ha = holAct(now) || null; S.awakeUntil = Math.max(S.awakeUntil, now + GAME_HOLD); menu = null; tgReset();
  if (S.view !== "dining") goTo("dining"); dlg.queue = []; dlg.cur = null;
}
function gameNew(k, now) {
  const T = { k, at: now, hold: now + GAME_HOLD, phase: "play", turn: "you", ha: holAct(now) || null };
  if (k === "checkers") Object.assign(T, { b: JuneGames.newBoard(), quiet: 0, seen: [] });
  else Object.assign(T, { F: JuneGames.newFish(), step: "ask", rank: null, note: "" });
  return T;
}
function gameStart(k, now, st) {
  if (S.view !== "dining" || !gameOn()) { S.tg = gameNew(k, now); gameSit(now); } else { S.tg = gameNew(k, now); tgReset(); dlg.queue = []; dlg.cur = null; }
  sayAll(st);
  const how = "game_" + k + "_how"; if (!S.seen[how]) { S.seen[how] = 1; TABLE_GAMES[k].how.forEach(t => say(null, t, "")); }
  save();
}
function gameResume(now) { const st = steps(pickFrom("tg_resume", JuneGames.RESUME)); gameSit(now); logDid(`${himName()} and June went on with their game of ${TABLE_GAMES[S.tg.k].name}.`, now); sayAll(st); save(); }
function gameAgain(now) { const k = S.tg.k, first = S.tg.won === "you" ? "june" : "you"; S.tg = gameNew(k, now); S.tg.turn = first; tgReset(); gameSay(pickFrom("tg_again", JuneGames.AGAIN), null, now); gameCue(now, 1800); logDid(`${himName()} and June started another game of ${TABLE_GAMES[k].name}.`, now); save(); }
function gameStop(now, keep) {
  const k = S.tg.k; tgReset();
  if (keep) { S.tg.hold = 0; sayAll([[null, JuneGames.fill(JuneGames.LEAVE[0], { thing: TABLE_GAMES[k].thing }), "", ""]]); }
  else { S.tg = null; sayAll(steps(pickFrom("tg_stop", JuneGames.STOP))); }
  save();
}
function gameStopMenu() {
  if (S.tg.phase === "over") { gameStop(clock(), false); return; }
  menu = { title: "Stop playing?", page: 0, items: [{ label: "Leave it for later", fn: n => { menu = null; gameStop(n, true); } }, { label: "Put the game away", fn: n => { menu = null; gameStop(n, false); } }, { label: "Keep playing", fn: () => { menu = null; } }] };
}
// ---- her voice over the game: little bubbles by her head, one after another
function gameSay(line, o, now) {
  const st = steps(line); let t = Math.max(now, TG.bub.length ? TG.bub[TG.bub.length - 1].until + 150 : 0);
  for (const [face, raw] of st) { const w = JuneGames.fill(raw, o), b = { face, t: w, from: t, until: t + 1500 + w.length * 45 }; TG.bub.push(b); t = b.until + 150; }
  return t;
}
const gameLine = (ev, o, now) => gameSay(pickFrom("tg_" + S.tg.k + "_" + ev, JuneGames.SAY[S.tg.k][ev]), o, now);
const gameCue = (now, ms) => { TG.t = now + ms; };
const gameSfx = (n, v = 0.4) => { if (snd().on && window.JuneAudio) JuneAudio.sfx(n, v); };
// ---- the turns
function gameTurn(who, now, ms = 900) {
  const T = S.tg; T.turn = who; TG.sel = null; TG.done = 0; TG.waitAt = now + 30000; if (who === "june") gameCue(now, ms); save();
  if (T.k === "checkers") { const over = JuneGames.boardOver(T.b, who === "you" ? 1 : -1, T.quiet, T.seen); if (over) { gameOver(over, now); return; } }
  if (who === "you" && now - TG.chatAt > 45000 && Math.random() < 0.3) { TG.chatAt = now; gameSay(pickFrom("tg_chat", JuneGames.SAY.chat), null, now); }
}
function gameTick(now) {
  const T = S.tg; if (!T) return;
  if (now - T.at > GAME_KEEP) { S.tg = null; tgReset(); return; }
  if (TG.t > now + 60000 || TG.waitAt > now + 120000) tgReset();          // (the clock was moved)
  if (!gamePanel()) { if (!gameOn()) { TG.anim = null; TG.body = null; TG.plan = null; TG.bub = []; } TG.waitAt = now + 30000; return; }
  T.at = now;
  while (TG.bub.length && now >= TG.bub[0].until) TG.bub.shift();
  const b = TG.bub[0]; if (b && now >= b.from && !b.on) { b.on = 1; dlg.face = b.face; dlg.faceUntil = b.until + 300; }
  gameAhead();
  if (TG.anim) { boardAnim(now); return; }
  if (T.phase !== "play") return;
  if (T.turn === "you") { if (now > TG.waitAt && !TG.bub.length) { TG.waitAt = now + 90000; gameLine("wait", null, now); } return; }
  if (now < TG.t) return;
  ({ checkers: herBoardTurn, fish: herFishTurn })[T.k](now);
}
function gameOver(won, now) {
  const T = S.tg, G = gameTally(T.k), J = JuneGames, name = TABLE_GAMES[T.k].name, him = himName();
  T.phase = "over"; T.won = won; T.hold = Math.max(T.hold, now + 10 * MIN); TG.sel = null; TG.bub = [];
  const run = won === "you" ? Math.max(1, G.run + 1) : won === "june" ? Math.min(-1, G.run - 1) : 0; G.run = run;
  if (won === "you") { G.w++; G.sk = Math.min(J.SKILL.max, G.sk + 1); } else if (won === "june") { G.l++; G.sk = Math.max(0, G.sk - 1); } else G.d++;
  const what = won === "draw" ? `${him} and June finished a game of ${name}, and it came out even.` : `${won === "you" ? him : "June"} won a game of ${name} against ${won === "you" ? "June" : him}.`;
  logDid(what, now);
  if (G.day !== dayOf(now)) { G.day = dayOf(now); addMemory(won === "draw" ? `We played ${name} at the dining table, and nobody won.` : won === "you" ? `We played ${name} at the dining table. He beat me.` : `We played ${name} at the dining table, and I won!`, 4, "game"); }
  addLove(paced(1, now)); if (won === "june") TG.gest = { n: "table_cheer", t: now };
  const pool = J.END[won], line = pickFrom("tg_end_" + won + (Math.abs(run) > 1 ? "_run" : ""), Math.abs(run) > 1 ? pool.streak : pool.any);
  reactThen({ what, notes: ["You are sitting across the dining table from him, and the game is over just now.", gameScore(T.k), "Keep it light and short. Be a good sport, a happy or a playfully sulky one."] }, steps(line), st => { if (S.tg === T) { sayAll(st); save(); } });
  save();
}
const gameScore = k => { const G = gameTally(k), n = x => x === 1 ? "once" : x === 2 ? "twice" : x + " times"; return `At ${TABLE_GAMES[k].name} so far, he has won ${G.w ? n(G.w) : "no games"} and you have won ${G.l ? n(G.l) : "no games"}${G.d ? `, with ${G.d} even` : ""}.`; };
// for her chat, her answers and her thoughts (juneFacts)
function gameText(now) {
  const T = S.tg, out = []; if (T && now - T.at < GAME_KEEP) {
    const how = T.phase === "over" ? `is over (${T.won === "draw" ? "it came out even" : T.won === "you" ? "he won" : "you won"})` : T.k === "checkers" ? `is going on: you have ${JuneGames.count(T.b, -1)} black pieces left, he has ${JuneGames.count(T.b, 1)} red ones` : T.k === "fish" ? `is going on: you have ${T.F.hb.length} books, he has ${T.F.yb.length}` : "is going on";
    out.push(gameOn() || gameSeat(now, holAct(now)) ? `You are sitting across the dining table from him, playing ${TABLE_GAMES[T.k].name}. The game ${how}${T.phase === "play" ? `, and it's ${T.turn === "you" ? "his" : "your"} turn` : ""}. You stay in your chair while you play.` : `Your game of ${TABLE_GAMES[T.k].name} is still on the dining table, left for later.`);
  }
  for (const k of Object.keys(S.games || {})) if (TABLE_GAMES[k] && (S.games[k].w || S.games[k].l || S.games[k].d)) out.push(gameScore(k));
  return out.map(t => "\n- " + t).join("");
}
// ---- her body: she holds her cards up, reaches over the board, rests her chin on her finger, claps when she wins
function gameDef(n) {
  if (!window.JuneCompose) return null; TG.defs = TG.defs || {};
  return TG.defs[n] || (TG.defs[n] = JuneCompose.build({ name: n, label: n, steps: [{ move: "sit_idle", seconds: 4 }], gestures: [{ g: "think", hand: "right", at: 0.3, hold: 2.4 }] }).move);
}
function gameSpec(d, now) {
  const T = S.tg; if (!T) return d;
  const q = (move, def) => { const nd = Object.assign({}, d, { move }); delete nd.look; if (def) nd.def = def; return nd; };
  const cards = T.k !== "checkers" && T.phase === "play" ? q("table_cards") : null, rest = cards && JS3.want(cards, true) ? cards : d;
  const g = TG.body || TG.gest; if (!g || dlg.cur && TG.body) return rest;
  const nd = g.n === "table_think" ? q(g.n, gameDef(g.n)) : q(g.n), en = JS3.want(nd, true);
  if (!en) { if (now - g.t > 1500) { if (g === TG.gest) TG.gest = null; } return rest; }
  if (!g.go) g.go = now;
  if (now - g.go > JS3.duration(en) * 1000) { if (g === TG.body) TG.body = null; else TG.gest = null; return rest; }
  return nd;
}
let gameAheadAt = 0;
function gameAhead() {          // her moves for this game, drawn while you play
  if (!on3D() || !stg || !stg.d || performance.now() - gameAheadAt < 2000) return; gameAheadAt = performance.now();
  const base = Object.assign({}, stg.d); for (const k of ["def", "look", "hide", "item"]) delete base[k];
  const L = S.tg.k === "checkers" ? ["table_move", "table_cheer", "table_think"] : ["table_cards", "table_cheer"];
  for (const m of L) { const d = Object.assign({}, base, { move: m }); if (m === "table_think") d.def = gameDef(m); if (!JS3.want(d, false)) break; }          // one at a time, the one she needs first
}
// ---- checkers
const boardXY = q => [10 + JuneGames.col(q) * SQ, BOARD_Y + JuneGames.row(q) * SQ];
function herBoardTurn(now) {
  const T = S.tg, J = JuneGames;
  if (!TG.plan) {
    const L = J.moves(T.b, -1), m = J.herMove(T.b, gameTally(T.k).sk); if (!m) { gameOver("you", now); return; }
    const easy = L.length < 2 || m.caps.length, ms = easy ? 500 + Math.random() * 500 : 900 + Math.random() * 1500;
    TG.plan = m; gameCue(now, ms); if (!easy && Math.random() < 0.3) { gameLine("think", null, now); if (Math.random() < 0.6) { TG.gest = { n: "table_think", t: now }; gameCue(now, 3300); } }
    return;
  }
  const m = TG.plan; TG.plan = null; TG.gest = null;
  const nd = on3D() && stg && Object.assign({}, stg.d, { move: "table_move" }); if (nd) for (const k of ["def", "look", "hide", "item"]) delete nd[k];
  const reach = nd && JS3.want(nd, true); if (reach) TG.body = { n: "table_move", t: now };
  TG.anim = { m, side: -1, t0: now + (reach ? 850 : 200), i: 0, b: T.b.slice() };
}
function boardAnim(now) {          // a piece on its way: one hop after another
  const A = TG.anim, hop = A.m.caps.length ? 420 : 340, k = Math.floor((now - A.t0) / hop); if (now < A.t0) return;
  while (A.i < Math.min(k, A.m.path.length)) { const c = A.m.caps[A.i]; if (c !== undefined) A.b[c] = 0; A.i++; gameSfx(c !== undefined ? "peg" : "tock", 0.45); }
  if (k < A.m.path.length) return;
  TG.anim = null; boardDone(A.m, A.side, now);
}
function boardDone(m, side, now) {
  const T = S.tg, J = JuneGames, was = T.b[m.from], b = J.play(T.b, m), to = m.path[m.path.length - 1], crowned = Math.abs(was) === 1 && Math.abs(b[to]) === 2, n = m.caps.length;
  T.b = b; T.last = [m.from, to]; T.quiet = n || Math.abs(was) === 1 ? 0 : T.quiet + 1; if (!T.quiet) T.seen = [];
  T.seen.push(J.keyOf(b, -side));
  if (side > 0) T.hold = now + GAME_HOLD;
  const mine = J.count(b, -1), his = J.count(b, 1), her = side < 0, over = J.boardOver(b, -side, T.quiet, T.seen);
  if (!over) {
    if (crowned) { gameLine(her ? "king" : "youking", null, now); if (her) TG.gest = { n: "table_cheer", t: now }; }
    else if (n) gameLine((her ? "jump" : "youjump") + (n > 1 ? "s" : ""), null, now);
    else if (her && Math.random() < 0.3) gameLine(Math.abs(mine - his) > 2 && Math.random() < 0.5 ? (mine > his ? "ahead" : "behind") : "move", null, now);
  }
  gameTurn(her ? "you" : "june", now, n || crowned ? 1700 : 700);
}
function boardTap(q, now) {
  const T = S.tg, J = JuneGames; if (TG.anim || T.turn !== "you" || T.phase !== "play") return;
  const L = J.moves(T.b, 1), sel = TG.sel;
  if (sel) {          // sel = { from, path }: a long jump is tapped square by square, or all at once on its last square
    const fit = L.filter(m => m.from === sel.from && sel.path.every((p, i) => m.path[i] === p)), i = sel.path.length;
    const next = fit.filter(m => m.path[i] === q), end = fit.filter(m => m.path[m.path.length - 1] === q), go = next.length ? next : end;
    if (go.length) {
      const whole = go.length === 1 ? go[0] : go.find(m => m.path.length === i + 1);
      if (whole) { TG.sel = null; TG.anim = { m: whole, side: 1, t0: now, i: 0, b: T.b.slice() }; } else sel.path.push(q);
      return;
    }
  }
  if (T.b[q] <= 0) { TG.sel = null; return; }
  if (L.some(m => m.from === q)) { TG.sel = sel && sel.from === q ? null : { from: q, path: [] }; return; }
  TG.sel = null; if (L.length && L[0].caps.length && now > (TG.must || 0)) { TG.must = now + 4000; TG.bub = []; gameLine("must", null, now); }
}
const CHK = { light: "#f2dfba", dark: "#6a9a86", dark2: "#5c8b78", red: ["#c8324a", "#e86a7a", "#8e1f34"], black: ["#46363c", "#77636b", "#241a1e"], gold: "#f2c94c" };
const DISC = [[6, 6], [4, 10], [3, 12], [2, 14], [2, 14], [1, 16], [1, 16], [1, 16], [1, 16], [1, 16], [1, 16], [2, 14], [2, 14], [3, 12], [4, 10], [6, 6]];
function disc(x, y, p, up = 0) {          // a checker, 18 across, with a rim; a king wears a crown
  const c = p > 0 ? CHK.red : CHK.black; x += 1; y += 2 - up;
  DISC.forEach(([a, w], i) => rect(x + a, y + i + 1, w, 1, c[2])); DISC.forEach(([a, w], i) => { if (i < 15) rect(x + a, y + i, w, 1, i < 1 ? c[2] : c[0]); });
  DISC.forEach(([a, w], i) => { if (i > 0 && i < 15) { rect(x + a, y + i, 1, 1, c[2]); rect(x + a + w - 1, y + i, 1, 1, c[2]); } });
  rect(x + 6, y + 2, 6, 1, c[1]); rect(x + 4, y + 3, 2, 1, c[1]); rect(x + 12, y + 3, 2, 1, c[1]); rect(x + 3, y + 5, 1, 4, c[1]); rect(x + 6, y + 12, 6, 1, c[2]); rect(x + 14, y + 6, 1, 4, c[2]);
  if (Math.abs(p) === 2) { const g = CHK.gold; for (const [a, b, w, h] of [[5, 5, 1, 5], [12, 5, 1, 5], [8, 4, 2, 6], [6, 7, 6, 4]]) rect(x + a, y + b, w, h, g); rect(x + 6, y + 10, 6, 1, "#c09a28"); }
}
function boardUI(now) {
  const T = S.tg, J = JuneGames, A = TG.anim, b = A ? A.b : T.b, yours = T.turn === "you" && T.phase === "play" && !A, L = yours ? J.moves(T.b, 1) : [], s = TG.sel;
  rect(0, BOARD_Y - 3, W, HGT - BOARD_Y + 3, "#7a4a34"); rect(0, BOARD_Y - 3, W, 1, INK); rect(0, BOARD_Y - 2, W, 1, "#a06a4a"); rect(9, BOARD_Y - 1, 162, 162, INK);
  const can = new Set(L.map(m => m.from)), fit = s ? L.filter(m => m.from === s.from && s.path.every((p, i) => m.path[i] === p)) : [], to = new Set(fit.map(m => m.path[s.path.length]));
  for (let q = 0; q < 64; q++) {
    const [x, y] = boardXY(q), d = J.dark(q); rect(x, y, SQ, SQ, d ? CHK.dark : CHK.light); if (d) { rect(x, y + SQ - 1, SQ, 1, CHK.dark2); rect(x + SQ - 1, y, 1, SQ, CHK.dark2); }
    if (T.last && T.last.includes(q) && T.turn === "you" && !A) rect(x + 1, y + 1, SQ - 2, SQ - 2, "#86b09a");          // what she just did
    if (s && s.from === q) rect(x, y, SQ, SQ, "#f0b8c4");
    if (to.has(q)) { rect(x + 7, y + 7, 6, 6, CHK.gold); rect(x + 8, y + 6, 4, 8, CHK.gold); rect(x + 6, y + 8, 8, 4, CHK.gold); }
    if (d) hits.push({ x, y, w: SQ, h: SQ, fn: n => boardTap(q, n) });
  }
  let fly = null;
  for (let q = 0; q < 64; q++) {
    let p = b[q]; if (!p) continue; const [x, y] = boardXY(q);
    if (A && q === A.m.from) { fly = p; continue; }
    if (s && s.from === q && s.path.length) { const [x2, y2] = boardXY(s.path[s.path.length - 1]); disc(x2, y2, p); continue; }
    if (can.has(q) && L[0].caps.length && !(s && s.from === q)) rect(x, y, SQ, SQ, Math.floor(now / 500) % 2 ? CHK.gold : "#dcb03a");          // a jump he has to take
    disc(x, y, p, 0);
  }
  if (fly) {
    const hop = A.m.caps.length ? 420 : 340, u = Math.max(0, (now - A.t0) / hop), i = Math.min(A.m.path.length - 1, Math.floor(u)), f = Math.min(1, u - i), e = f * f * (3 - 2 * f);
    const [x0, y0] = boardXY(i ? A.m.path[i - 1] : A.m.from), [x1, y1] = boardXY(A.m.path[i]); disc(Math.round(x0 + (x1 - x0) * e), Math.round(y0 + (y1 - y0) * e), fly, A.m.caps.length ? Math.round(Math.sin(Math.PI * f) * 6) : 0);
  }
}
// ---- Go Fish. T.step on her turn: ask -> (he answers) -> done; on his: ask -> her answer -> perhaps fish
const fishO = (r, n) => ({ rank: r, n });
const gameBand = () => { rect(0, BOX, W, HGT - BOX, CREAM); rect(0, BOX, W, 1, INK); };
function fishNext(who, now, ms) {          // the turn goes on or passes; empty hands are filled first
  const T = S.tg, F = T.F, J = JuneGames; if (J.fishOver(F)) { gameOver(F.yb.length > F.hb.length ? "you" : "june", now); return; }
  J.refill(F, "you"); J.refill(F, "her"); if (!F[who === "you" ? "you" : "her"].length) who = who === "you" ? "june" : "you";
  T.step = "ask"; T.rank = null; gameTurn(who, now, ms);
}
function herFishTurn(now) {
  const T = S.tg, F = T.F, J = JuneGames;
  if (T.step === "wait") return;          // she has asked: it's for him to answer
  if (T.step === "fish") {          // she draws
    const r = T.rank, d = J.draw(F, "her"), hit = d && d.c % 13 === r; gameSfx("page", 0.2);
    if (hit) gameLine("lucky", fishO(r), now); if (d && d.books.length) gameLine("book", fishO(d.books[0]), now);
    fishNext(hit ? "june" : "you", now, hit ? 2600 : 900); return;
  }
  const r = J.herAsk(F, gameTally(T.k).sk); if (r === null) { fishNext("you", now); return; }
  T.rank = r; T.step = "wait"; gameLine(F.knows.includes(r) ? "askknown" : "ask", fishO(r), now); TG.bub[TG.bub.length - 1].until += 60000; TG.bub[TG.bub.length - 1].hold = 1; save();          // her question stays up until he answers
}
function fishAnswer(now) {          // what he has (or hasn't) is what he says: nobody fibs at Go Fish
  const T = S.tg; if (T.turn !== "june" || T.step !== "wait") return; const r = T.rank; TG.bub = []; T.hold = now + GAME_HOLD;
  const g = JuneGames.ask(T.F, "her", r); gameSfx("page", 0.2);
  if (g.n) { gameLine("got", fishO(r, g.n), now); if (g.books.length) gameLine("book", fishO(g.books[0]), now); fishNext("june", now, 2600); return; }
  gameLine("fished", fishO(r), now); T.step = "fish"; gameCue(now, 1700); save();
}
function fishTap(r, now) {
  const T = S.tg, F = T.F, J = JuneGames; if (T.turn !== "you" || T.step !== "ask" || T.phase !== "play") return;
  T.hold = now + GAME_HOLD; TG.bub = []; TG.drew = null; const g = J.ask(F, "you", r);
  if (g.n) { gameSfx("page", 0.2); TG.drew = r; gameLine("give", fishO(r, g.n), now + 250); if (g.books.length) gameLine("youbook", fishO(g.books[0]), now); T.note = `You got ${J.RANK_ONE.length ? ["", "one", "two", "three"][g.n] : ""} ${g.n > 1 ? J.RANK_ANY[r] : J.RANK_ONE[r]}. Ask again!`; fishNext("you", now); return; }
  T.rank = r; T.step = F.deck.length ? "fish" : "none"; gameLine("gofish", fishO(r), now + 250); if (T.step === "none") fishNext("june", now, 2200); else save();
}
function fishDraw(now) {
  const T = S.tg, F = T.F, J = JuneGames; if (T.turn !== "you" || T.step !== "fish") return;
  const r = T.rank, d = J.draw(F, "you"), hit = d && d.c % 13 === r; gameSfx("page", 0.2); T.hold = now + GAME_HOLD; if (d) TG.drew = d.c % 13;
  const w = d ? J.RANK_ONE[d.c % 13] : ""; T.note = !d ? "" : `You drew ${/^[ae]/.test(w) ? "an" : "a"} ${w}.${hit ? " Go again!" : ""}`;
  if (hit) gameLine("youlucky", fishO(r), now); if (d && d.books.length) gameLine("youbook", fishO(d.books[0]), now);
  fishNext(hit ? "you" : "june", now, 1500);
}
function fishUI(now) {
  const T = S.tg, F = T.F, J = JuneGames, y0 = BOX + 4, yours = T.turn === "you" && T.phase === "play", fish = yours && T.step === "fish", wait = T.turn === "june" && T.step === "wait" && T.phase === "play"; gameBand();
  if (F.deck.length) { cardBack(4, y0); const n = String(F.deck.length); box(12 - textW(n) / 2, y0 + 9, textW(n) + 4, 11, "#fffdf6"); text(n, 14 - textW(n) / 2, y0 + 11); } else box(4, y0, 20, 28, CREAM, "#b8a49a");
  if (fish) { rect(4, y0 + 29, 20, 2, PINK); hits.push({ x: 0, y: y0 - 4, w: 50, h: 38, fn: n => fishDraw(n) }); }
  if (wait) {
    const n = J.holds(F.you, T.rank).length, t = n ? `Give her ${n > 1 ? `${["", "", "two", "three"][n]} ${J.RANK_ANY[T.rank]}` : "your " + J.RANK_ONE[T.rank]}` : "\"Go fish!\"", w = textW(t) + 12;
    text(`She wants ${J.RANK_ANY[T.rank]}.`, 30, y0 + 1, INK); box(30, y0 + 12, w, 17, "#a8d6c4"); text(t, 36, y0 + 17); hits.push({ x: 28, y: y0 + 8, w: w + 6, h: 26, fn: fishAnswer });
  } else {
    const msg = fish ? "Go fish! Tap the deck to draw a card." : yours ? (T.note && TG.drew !== null ? T.note : "Tap a card to ask June for more like it.") : T.phase === "over" ? "" : T.note && TG.drew !== null ? T.note + " June's turn..." : "June's turn...";
    wrap(msg, 144).slice(0, 3).forEach((l, i) => text(l, 30, y0 + 1 + i * 10, yours ? INK : "#8a7066"));
  }
  // your hand: one card for each rank, with little edges behind it for the others
  const R = [...new Set(F.you.map(c => c % 13))].sort((a, b) => a - b), step = Math.min(24, Math.floor((W - 6) / Math.max(1, R.length))), hy = BOX + 47; let x = Math.floor((W - (R.length * step - (step - 20))) / 2);
  const tight = step < 24; if (tight) x = 3;
  for (const r of R) {
    const C = J.holds(F.you, r), cx = x, asked = T.rank === r && (wait || fish);
    for (let i = C.length - 1; i > 0; i--) box(cx + (tight ? 0 : i), hy - i * 3, 20, 28, "#fffdf6", INK);
    cardFace(C[0], cx, hy, asked ? PINK : INK); if (TG.drew === r) rect(cx + 2, hy + 29, 16, 1, CHK.gold);
    if (C.length > 1) { rect(cx + 12, hy + 2, 7, 9, "#a8d6c4"); text(String(C.length), cx + 13, hy + 3); }
    hits.push({ x: cx, y: hy - 10, w: step, h: 44, fn: n => fishTap(r, n) }); x += step;
  }
}
// ---- on the screen
function gameButton(x, y, t, col, fn) { const w = textW(t) + 10; box(x, y, w, 15, col); text(t, x + 5, y + 4); hits.push({ x: x - 2, y: y - 4, w: w + 4, h: 22, fn }); return w + 3; }
function gameUI(now) {
  const T = S.tg, top = T.k === "checkers" ? BOARD_Y - 3 : BOX, y = top - (T.k === "checkers" ? 15 : 17);
  hits.push({ x: 0, y: 48, w: W, h: HGT - 48, fn: () => {} });          // the room itself waits while you play
  if (T.k === "checkers") boardUI(now); else fishUI(now);
  const sc = T.k === "checkers" ? `You ${JuneGames.count(T.b, 1)} June ${JuneGames.count(T.b, -1)}` : `Books: ${T.F.yb.length} to ${T.F.hb.length}`;
  box(3, y, textW(sc) + 8, 15, "rgba(248,240,220,0.92)"); text(sc, 7, y + 4);
  if (T.phase === "over") {
    const by = T.k === "checkers" ? 218 : BOX + 24; box(12, by, W - 24, 40, "#fffaf0"); const t = T.won === "draw" ? "Nobody won this one." : T.won === "you" ? "You won!" : "June won!"; text(t, Math.round((W - textW(t)) / 2), by + 6, PINK);
    hits.push({ x: 0, y: top, w: W, h: HGT - top, fn: () => {} }); gameButton(22, by + 19, "Play again", "#a8d6c4", gameAgain); gameButton(103, by + 19, "All done", "#f0b0b8", n => gameStop(n, false)); return;
  }
  gameButton(W - 3 - textW("Stop") - 10, y, "Stop", "#fae296", gameStopMenu); gameButton(W - 6 - textW("StopTalk") - 20, y, "Talk", "#f0b0b8", () => openMenu("talk"));
}
function gameBubble(now) {
  const b = TG.bub[0]; if (!b || now < b.from || !gamePanel()) return;
  const lines = wrap(b.t, 150).slice(0, 2), w = Math.max(...lines.map(textW)) + 10, h = lines.length * 10 + 7, x = Math.max(3, Math.min(W - w - 3, 112 - Math.floor(w / 2))), y = 68 - h;
  box(x, y, w, h, "#fffaf0"); rect(110, y + h - 1, 5, 2, "#fffaf0"); rect(111, y + h + 1, 3, 1, INK); rect(110, y + h, 1, 1, INK); rect(114, y + h, 1, 1, INK); rect(112, y + h + 2, 1, 1, INK);
  lines.forEach((l, i) => text(l, x + 5, y + 4 + i * 10));
}
// the board or the cards on the dining table, small, as the game really stands (also while it's left for later), and her arm over it
function gameTable(now, LT, d) {
  const T = S.tg; if (!T || S.view !== "dining" || now - T.at > GAME_KEEP) return;
  const lc = LT ? JuneLight.onHer(S.view, LT.L, LT.lamp, 112, 128) : null, M = {}, C = h => lc ? M[h] || (M[h] = "rgb(" + [1, 3, 5].map((i, j) => Math.round(parseInt(h.slice(i, i + 2), 16) * Math.min(1, lc[j]))).join(",") + ")") : h, R = (x, y, w, h, c) => rect(x, y, w, h, C(c));
  if (T.k === "checkers") {
    const b = TG.anim ? TG.anim.b : T.b, ys = [0, 2, 3, 5, 6, 8, 9, 11]; R(95, 121, 34, 15, "#46322c"); R(95, 135, 34, 1, "#2a1d1a");
    for (let q = 0; q < 64; q++) { const r = q >> 3, c = q & 7, x = 96 + c * 4, y = 122 + ys[r], h = r % 2 ? 1 : 2; R(x, y, 4, h, JuneGames.dark(q) ? CHK.dark : CHK.light); }
    for (let q = 0; q < 64; q++) { const p = b[q]; if (!p || TG.anim && q === TG.anim.m.from && now > TG.anim.t0) continue; const x = 97 + (q & 7) * 4, y = 122 + ys[q >> 3]; R(x, y, 2, 1, p > 0 ? CHK.red[Math.abs(p) === 2 ? 1 : 0] : CHK.black[Math.abs(p) === 2 ? 1 : 2]); }
    if (TG.anim && now > TG.anim.t0) { const A = TG.anim, q = A.m.path[Math.min(A.i, A.m.path.length - 1)]; R(97 + (q & 7) * 4, 122 + ys[q >> 3] - 1, 2, 2, A.side > 0 ? CHK.red[0] : CHK.black[2]); }
  } else {
    const F = T.F, deck = F.deck.length, flat = (x, y, back) => { R(x, y, 9, 6, "#46322c"); R(x + 1, y + 1, 7, 4, "#fffdf6"); if (back) R(x + 2, y + 2, 5, 2, "#b83a56"); };
    if (deck) { R(102, 131, 9, 1 + Math.ceil(deck / 20), "#8a7066"); flat(102, 126 - Math.ceil(deck / 20) + 1, true); }
    F.hb.forEach((_, i) => flat(70 + (i % 5) * 5, 121 + Math.floor(i / 5) * 3, false)); F.yb.forEach((_, i) => flat(128 + (i % 5) * 3, 129 - Math.floor(i / 5) * 3, false));
  }
  const H = d && d.stage && stg && stg.d.move === "table_move" && stg.idx >= stg.chain.length && !stageHeld && (TABLE_HAND.lists[TABLE_HAND.of[stg.d.outfit] || 0] || {})[d.stage.i]; if (!H) return;
  const g = d.stage, ax = g.x + g.en.ox, ay = g.y + g.en.oy; ctx.save(); ctx.beginPath(); for (const [y, a, b] of H) ctx.rect(ax + a, ay + y, b - a, 1); ctx.clip(); her(d, LT, c => JS3.draw(c, g.en, g.i, g.x, g.y, d.face3 || g.en.faces[g.i])); ctx.restore();
}

// ---------------------------------------------------------------- frame
// small fixes (21 Dec): on the first visit after an update her 3D frames aren't saved yet, and the old sprites would show
// until they're drawn. The loading screen stays up (at most READY_MAX) until her standing, walking and what she's doing
// now are drawn; on later visits they load from the device at once.
const READY_MAX = 20000, readyGate = { t0: 0, done: false };
function readyTick(now) {
  const L = document.getElementById("loading");
  const end = () => { readyGate.done = true; if (L) L.remove(); };
  if (L && cloudHold()) { L.textContent = "Looking for your saved game..."; readyGate.t0 = performance.now(); return; }
  if (!L || !on3D() || /[?&]fast\b/.test(location.search)) return end();
  const o = stageOutfit(vis ? vis.outfit : plan(now).outfit), base = { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: wearsBracelet(now) ? ["bracelet"] : undefined };
  const need = ["idle", "walk_toward", "walk_away"].map(m => Object.assign({ move: m, yaw: 0 }, base));
  if (stg && stg.d) need.push(stg.d);
  const left = need.filter(d => !JS3.want(d, true)).length;
  if (!left || performance.now() - readyGate.t0 > READY_MAX) return end();
  L.textContent = "Getting June ready... (only the first time after an update)";
}
function frame(t) {
  const now = clock();
  const dt = Math.min(100, t - (lastFrame || t)); lastFrame = t;
  payUp(now);
  if (!S.frozen && (!S.date || (S.date.phase === "out" && vis))) updateJune(now, dt);
  dateTick(now); showerTick(now, dt);
  if (!dlg.cur && dlg.queue.length) nextLine(now);
  if (S.frozen) shopLook(now); else { greetTick(now); wxTick(now); rummyTick(now); gameTick(now); chatTick(now); holTick(now); shopTick(now); shopLook(now); brainTick(now); carryTick(now); carryAfterTick(now); if (window.JuneDecor && !dating()) JuneDecor.tick(now); }
  if (!JS3 && typeof window !== "undefined") JS3 = window.JuneStage || null;
  if (JS3) { JS3.tick(); if (now - (stageAheadAt || 0) > 3000) { stageAheadAt = now; if (!dating()) { stageAhead(now); coatAhead(now); } } }
  if (!readyGate.done) readyTick(now);
  if (chatBusy && !parts.some(h => h.kind === "dots" && now - h.t0 < h.life - 60)) burst("dots", 1, now, 0);   // one steady "..." while she thinks
  if (dlg.cur) {
    dlg.shown = Math.min(dlg.cur.t.length, dlg.shown + dt * 0.06);
    if (dlg.shown >= dlg.cur.t.length && !dlg.doneAt) dlg.doneAt = now;
    if (dlg.cur.fade && dlg.doneAt && now - dlg.doneAt > 2600 && !fade) { dlg.cur.fade = false; startFade(now); }
  }
  if (now < (fx.dance || 0) && Math.random() < dt / 700) burst("note", 1, now, 0);
  if (vis && !S.frozen && vis.mode === "idle" && vis.view === S.view && !plan(now).awake && Math.random() < dt / 1800) burst("z", 1, now, 0);
  if (now > blinkAt && !S.frozen) { blinkUntil = now + 140; blinkAt = now + 2500 + Math.random() * 3500; }
  if (now - lastSave > 5000) { save(); lastSave = now; }
  draw(now);
  soundTick(now);
  requestAnimationFrame(frame);
}

function draw(now) {
  hits = [];
  rect(0, 0, W, HGT, CREAM);
  if (dating()) { drawDate(now); return; }
  const room = man.rooms[S.view];
  const jn = S.frozen ? S.frozen.at : now;          // (her moment stands still)
  let d = juneDraw(jn); if (showerRoom() && showerBusy()) d = null;          // in the shower: never drawn
  const LT = lightNow(now);
  if (LT) {
    const art = (r, x, y) => (r.wx || sheetOf(r[0])) && JuneLight.piece(S.view, LT.L, LT.lamp, r.wx || sheets[r[0]], r, x, y, r === room.bg || !!r.room);
    roomPiece = (r, x, y) => ctx.drawImage(art(r, x, y), x, y); roomPiece.art = art;
  }
  roomBlit(wxRoom(now) || room.bg, 0, 0); if (S.view === "backyard") holFireworks(now);          // (behind everything in the yard)
  wxBack(now, LT); if (window.JuneDecor) JuneDecor.draw(now, LT, false, d);
  if (d && d.rock && d.stage) drawRocker(d.rock);
  const yard = S.view === "backyard" && room.wash, sewing = S.view === "study" && room.machine, near = d && d.feet >= 200;
  if (yard) { drawWash(now, false, d); if (!d || near) drawWash(now, true); }
  if (sewing && !(d && d.front)) drawSewing(jn, null, LT);
  shopDraw(now, LT, d, false);
  holDraw(now, LT, false); if (!(d && d.front)) { holDraw(now, LT, true); gameTable(now, LT, null); }
  giftProps(now, LT); if (window.JuneXmas) JuneXmas.keepsake(); drawRadio(now); showerBack(now, LT);
  rummyProps();
  if (d) {
    if ((!d.sp || d.sp.mattress === undefined) && !(poseOverride && poseOverride.noShadow && now < poseOverride.until)) {        // a soft shadow under her feet (none while perched on the counter)
      ctx.fillStyle = "rgba(60,40,30,0.18)";
      const fy = Math.round(d.feet + (d.stage ? d.stage.dy : 0));
      const sx = d.stage ? d.stage.dx : 0;          // phase 8: under her 3D body where it stands
      ctx.fillRect(Math.round(d.tx + sx + d.s.size[0] / 2 - 11), fy - 1, 22, 3);
      ctx.fillRect(Math.round(d.tx + sx + d.s.size[0] / 2 - 8), fy - 2, 16, 1);
    }
    const s = d.s;
    if (d.stage) {
      const g = d.stage, en = g.en, f0 = en.faces[g.i];
      let fc = d.face3 || f0; if (fc === "neutral" && d.blink) fc = "blink";
      her(d, LT, c => {
        if (g.cover) { c.save(); c.beginPath(); c.rect(0, 0, g.cover.x, HGT); c.clip(); }
        if (d.rock && d.rock.k && d.rock.sit) {           // rocking: her body dips with the chair, her shins and feet stay put
          const y = d.rock.r.cut, k = d.rock.k;
          c.save(); c.beginPath(); c.rect(0, y, W, HGT - y); c.clip(); JS3.draw(c, en, g.i, g.x, g.y, fc); c.restore();
          c.save(); c.beginPath(); c.rect(0, 0, W, y); c.clip(); JS3.draw(c, en, g.i, g.x, g.y + k, fc); c.restore();
        } else JS3.draw(c, en, g.i, g.x, g.y, fc, wash && wash.hold !== null ? WASH_TINTS[wash.hold] : null);
        if (g.cover) c.restore();
      });
      if (g.cover) roomBlit(g.cover.r, g.cover.x, g.cover.y);
    } else her(d, LT, c => {
      const put = (r, x, y) => { const im = sheetOf(r[0]); if (im) c.drawImage(im, r[1], r[2], r[3], r[4], x, y, r[3], r[4]); };
      put(s.r, Math.round(d.tx + s.o[0]), Math.round(d.ty + s.o[1]));
      for (const p of d.lg) put(p.r, Math.round(d.tx + p.o[0]), Math.round(d.ty + p.o[1]));
      if (d.face && man.faces[d.face]) {
        const f = man.faces[d.face];
        put(f.r, Math.round(d.tx + f.o[0] + s.head[0]), Math.round(d.ty + f.o[1] + s.head[1]));
      }
    });
    if (d.front) { roomBlit(d.front.slice(0, 5), d.front[5], d.front[6]); if (sewing) drawSewing(jn, d, LT); }
    if (yard && !near) drawWash(now, true);
    shopDraw(now, LT, d, true); if (window.JuneDecor) JuneDecor.draw(now, LT, true, d); if (d.front) { holDraw(now, LT, true); gameTable(now, LT, d); }          // on the table: nearer to you than she is
    if (!tableOn()) hits.push({ x: d.tx + s.o[0], y: d.ty + s.o[1], w: s.r[3], h: s.r[4], fn: () => { if (!menu) openMenu("talk"); } });
  }
  showerFront(now, LT); wxFront(now, LT); holOver(now);
  // little effects: hearts, music notes, sparkles, "!", "...", zzz
  parts = parts.filter(h => now - h.t0 < h.life);
  for (const h of parts) {
    const k = now - h.t0; if (k < 0) continue;
    const x = Math.round(h.x + k * h.vx * 10), y = Math.round(h.y - k * h.vy);
    const late = k > h.life * 0.7;
    if (h.kind === "heart") heart(x, y, late ? "#f0b0b8" : PINK);
    else if (h.kind === "note") note(x, y, late ? "#a8d6c4" : "#3d8c8c");
    else if (h.kind === "spark") spark(x, y, Math.floor(k / 120) % 2 ? "#fff8d0" : "#f2c94c");
    else if (h.kind === "paper") rect(x, Math.round(h.y - k * h.vy + k * k * 1.1e-4), Math.floor(k / 110) % 2 ? 2 : 1, Math.floor(k / 110) % 2 ? 1 : 2, h.c);          // bits of wrapping paper
    else if (h.kind === "bang") { box(x - 2, y - 2, 9, 13, "#fffaf0", PINK); text("!", x, y, PINK); }
    else if (h.kind === "dots") {                       // the "..." rides along with her as she moves
      let dx = x, dy = y;
      if (d) { dx = Math.round(d.tx + d.s.size[0] / 2 + 6); dy = Math.round(d.ty + d.s.o[1] + 2); }
      box(dx - 3, dy - 2, 21, 11, "#fffaf0"); text("...", dx - 1, dy - 1);
    }
    else if (h.kind === "z") text("z", x, y, late ? "#8aa0d0" : "#5a6ab0");
  }
  roomPiece = null;
  // room name + arrows
  const title = room.title;
  box(3, 25, textW(title) + 8, 14, "rgba(248,240,220,0.92)");
  text(title, 7, 28);
  if (S.pretend) { const x = textW(title) + 14; box(x, 25, textW("Pretend") + 8, 14, "#fff3c8", PINK); text("Pretend", x + 4, 28, PINK); hits.push({ x, y: 22, w: 50, h: 20, fn: () => { devRefresh(); document.getElementById("dev").hidden = false; } }); }          // so a pretend day is never mistaken for the real game
  if (S.frozen && !S.pretend) { const x = textW(title) + 14; box(x, 25, textW("Frozen") + 8, 14, "#dcecf6", "#4a7ba6"); text("Frozen", x + 4, 28, "#4a7ba6"); hits.push({ x, y: 22, w: 50, h: 20, fn: () => { openSettings(); document.querySelector('#settings [data-tab=cal]').click(); } }); }
  drawSpeaker();
  if (!gamePanel()) { arrow(2, 186, -1); arrow(W - 16, 186, 1); }
  statusBar(now);
  if (!S.frozen) thoughtBubble(now, d);
  if (rummyOn() && !dlg.cur && !dlg.queue.length) { menu = null; rummyUI(now); } else if (gamePanel()) gameUI(now); else dialogue(now);
  if (rummyOn()) rummyRoom(now); gameBubble(now);
  holKeepClose(); if (menu) drawMenu(now);
  if (toast && now < toast.until) {
    const lines = wrap(toast.t, 160);
    box(6, 44, 168, lines.length * 11 + 8, "#fff8ec", PINK);
    lines.forEach((l, i) => text(l, 12, 49 + i * 11, PINK));
  }
  drawDoor(now);
  drawOverlay(now);
  if (fade) drawFade(now);
}
// the rocker in two halves: the wall behind it, then the chair with everything above the seat's edge dipped by k px
function drawRocker(o) {
  const { bare, chair, cut } = o.r, [s, sx, sy, w, h, x, y] = chair, n = cut - y, k = o.k;
  if (!k) return;
  roomBlit(wxBare(bare) || bare.slice(0, 5), bare[5], bare[6]);
  roomBlit([s, sx, sy, w, n - k], x, y + k);
  roomBlit([s, sx, sy + n, w, h - n], x, y + n);
}
// v4 (person, 12 Dec): what you buy her shows up around the house (GIFT_PROPS in data.js; art man.props),
// and she wears the charm bracelet some days (wearsBracelet)
// the box of chocolates on the side table: a flat red box with a gold ribbon, like the one in her hands (person 19 Dec)
const CHOC_BOX = [".oooooooooooo.",
                  "orrrrryyrrrrro",
                  "orrrrryyrrrrro",
                  "oyyyyyyyyyyyyo",
                  "oRRRRRyyRRRRRo",
                  "oDDDDDYYDDDDDo",
                  ".oooooooooooo."];
const CHOC_COLS = { o: "#3a2420", r: "#e86a7a", R: "#c8324a", D: "#9a2238", y: "#f2d470", Y: "#d4aa3a" };
function pixGrid(g, cols, x, y) { g.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (cols[row[i]]) rect(x + i, y + j, 1, 1, cols[row[i]]); }); }
function giftProps(now, LT) {
  if (!man.props) return;
  for (const g0 of GIFT_PROPS) {
    if (g0.view !== S.view || !g0.show(S, now)) continue;
    const g = Object.assign({}, g0, (({ x, y }) => ({ x, y }))(shopShift(g0)));
    let name = typeof g.art === "function" ? g.art(S) : g.art;
    if (carry && carry.hidden && THINGS[carry.id].art.test(name)) {           // round 4b: it's in her hands
      if (carry.id !== "record" || (S.gifts.record || 0) <= 1) continue;
      name = "records" + Math.min(3, (S.gifts.record || 0) - 1);               // one record off the stack
    }
    const r = man.props[name];
    if (name === "chocbox") { const lc = LT ? JuneLight.onHer(S.view, LT.L, LT.lamp, g.x, g.y) : null, cols = lc ? Object.fromEntries(Object.entries(CHOC_COLS).map(([k, c]) => [k, "rgb(" + [1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * lc[j])).join(",") + ")"])) : CHOC_COLS;
      pixGrid(CHOC_BOX, cols, g.x - 1, g.y - CHOC_BOX.length); continue; }   // 19 Dec: the same flat red box she holds
    if (r) roomBlit(r, g.x, g.y - r[4]);
  }
}
function wearsBracelet(now) {
  if (!S.gifts || !S.gifts.bracelet || !vis) return false;
  const { dow, dom } = juneInfo(now), o = vis.outfit;
  if (o === "cat" || o === "princess") return false;          // white gloves (and paws)
  if (OUTFITS[o] && OUTFITS[o].night && !OUTFITS[o].lg) return false;     // not to bed
  const cl = window.JuneClothes && JuneClothes.OUTFITS ? JuneClothes.OUTFITS[o] : null;
  if (o.startsWith("sunday") || (cl && cl.gloves)) return false;          // person 19 Dec: not under her white gloves (Sunday dresses)
  if (OUTFITS[o].lg) return true;                                         // dressed up for you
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
// the arrows walk through the house (person, 24 Dec): in at the front door, living room, down the hall, back by the dining room and kitchen,
// out at the back door, and round the house to the porch again. (man.order is only the order of the light pictures: leave that one alone.)
const ROOM_WALK = ["porch", "living_couch", "living_radio", "bedroom_bed", "bedroom_dresser", "bathroom", "study", "dining", "kitchen_stove", "kitchen_sink", "backyard"];
function step(dir) {
  const o = ROOM_WALK, i = o.indexOf(S.view);
  S.view = o[(i + dir + o.length) % o.length];
  leaveRoom(); snapJune(clock()); save();
}
function goTo(view) { S.view = view; leaveRoom(); snapJune(clock()); save(); }
function leaveRoom() {               // what she was saying stays in the room you left
  if (reactPending) reactPending.flush();          // he left before she could answer: what he did still counts
  greetHold = Date.now() + GREET_MS; greetDue = false;
  menu = null; turnedUntil = 0; poseOverride = null; vis = null; wash = null; fx = {}; pendingArrive = null;
  if (dlg.cur && dlg.cur.who) { dlg.cur = null; dlg.queue = dlg.queue.filter(l => !l.who); }
}

// ---- time-of-day lighting (21 Dec; light.js does the colouring)
// Lamps: on when it's dark and she's up, in the room she's in (she turns them off behind her). In the dark rooms
// and while she sleeps there's moonlight. They fade on and off over LAMP_MS; stepping into a room shows it as it is.
const LAMP_MS = 500;
const lampLv = { view: null, k: 0, t: 0 };
let roomPiece = null;               // set while a frame's room is drawn: draws a room piece in the current light
// a room piece in the current light as a picture to draw parts of: { c: canvas, x, y: where it starts in it }
function roomArt(r, x, y) { return roomPiece && roomPiece.art ? { c: roomPiece.art(r, x, y), x: 0, y: 0 } : { c: sheets[r[0]], x: r[1], y: r[2] }; }
function roomBlit(r, x, y) { if (roomPiece) roomPiece(r, x, y); else blit(r, x, y); }
function lampsOn(view, L, now) {
  const p = plan(now); if (!L.dark || !p.awake) return false;
  return p.view === view || !!(vis && vis.view === view);
}
function lightNow(now) {
  if (!window.JuneLight || !JuneLight.on || !JuneLight.VIEWS[S.view]) return null;
  const { d } = juneInfo(now), L = wxLight(JuneLight.dayLight(d.getHours() * 60 + d.getMinutes()), now);
  const want = lampsOn(S.view, L, now) ? 1 : 0, t = performance.now();
  if (lampLv.view !== S.view) { lampLv.view = S.view; lampLv.k = want; }
  else { const st = Math.min(1, (t - lampLv.t) / LAMP_MS); lampLv.k += Math.max(-st, Math.min(st, want - lampLv.k)); }
  lampLv.t = t;
  return { L, lamp: lampLv.k };
}
function her(d, LT, fn) {           // June in the light where she's standing
  if (!LT) return fn(ctx);
  const x = d.tx + (d.stage ? d.stage.dx : 0) + d.s.size[0] / 2, y = d.feet ? Math.min(200, d.feet - 80) : 140;        // (in bed there is no feet row)
  JuneLight.drawHer(ctx, fn, JuneLight.onHer(S.view, LT.L, LT.lamp, x, y), JuneLight.edge(S.view, LT.L, LT.lamp, x, y));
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
  hits.push({ x: 76, y: 0, w: 46, h: 22, fn: () => showToast(`You earn ${money(PAY_PER_HOUR)} an hour.`, 2500) });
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
  } else if (dating()) {
    wrap(`(You're ${DATES[S.date.id].at} with June.)`, 166).forEach((l, i) => text(l, 7, BOX + 8 + i * 11, "#8a7066"));
  } else {
    const here = vis && vis.view === S.view;
    const where = ROOM_NAMES[man.rooms[p.view].room];
    const away = !vis && now < (S.awayUntil || 0);            // v4: she stepped out to freshen up (was "June is in <this room>")
    let t;
    if (S.frozen) t = p.view === S.view ? "(June is frozen. Tap \"Frozen\" to wake her.)" : `June is frozen, ${inRoom(man.rooms[p.view].room)}. Tap here to go to her.`;
    else if (here && vis.mode === "idle") t = `(June is ${washSaving(now) ? "bringing the wash in out of the " + (weather(now).kind === "snow" ? "snow" : "rain") : captionDoing(p.a)}.)`;
    else if (here && vis.mode === "out") t = vis.why ? `(June is ${vis.why}.)` : p.view === S.view ? "(June is stepping out for a moment.)" : `(June is heading to ${where}.)`;
    else if (here) t = "(June is on her way.)";
    else if (away) t = `(June ${S.awayWhy || "stepped out to freshen up"}. She'll be right back.)`;
    else if (p.view === S.view) t = p.outfit === "wintercoat" ? "(June is buttoning up her coat.)" : "(June is on her way.)";
    else t = `June is ${inRoom(man.rooms[p.view].room)}, ${captionDoing(p.a)}. Tap here to go to her.`;
    t = showerCaption() || t;
    wrap(t, 166).slice(0, 5).forEach((l, i) => text(l, 7, BOX + 8 + i * 11, "#8a7066"));
    if (!here && !away && p.view !== S.view) hits.push({ x: 0, y: BOX, w: W, h: 64, fn: () => goTo(p.view) });
  }
  if (dating()) { dateButtons(now); return; }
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

function openMenu(b, old) {
  if (S.frozen) { frozenNote(); return; }
  if (reactPending) return;
  if (showerMenu()) return;
  if (dating()) { dateSmall(); return; }          // ("..." in the text bar on a date)
  if (b === "talk" && !old && chatReady()) { menu = null; openChat(); return; }
  if (menu && menu.b === b) { menu = null; return; }
  const now = clock(), c = ctxFor(now);
  if (dlg.cur) { dlg.queue = []; dlg.cur = null; }
  const list = available(b, c).filter(a => !a.sub);
  const title = BTN.find(x => x[0] === b)[1];
  if (!list.length) {
    const p = plan(now);
    const why = !c.here ? `June is ${inRoom(man.rooms[p.view].room)}.` : !c.awake ? "June is asleep." : "Nothing for that right now.";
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
  if (k >= 2200 && !fade.done) { fade.done = true; if (fade.mid) fade.mid(now); else fadeMid(now); }
  ctx.fillStyle = `rgba(20,14,16,${a})`; ctx.fillRect(0, 0, W, HGT);
  const later = fade.label || "Later...";
  if (k > (fade.label ? 1000 : 2400) && k < 4300) text(later, Math.round(W / 2 - textW(later) / 2), 150, "#f0b0b8");
  if (k > 5200) fade = null;
  hits = [{ x: 0, y: 0, w: W, h: HGT, fn: () => {} }];        // no taps during the fade
}

// ---------------------------------------------------------------- input
function onTap(e) {
  e.preventDefault(); lastInputAt = Date.now();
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
// tabs of a menu: [data-tab] buttons show the [data-pane] of the same name
function setupTabs(id) {
  const root = document.getElementById(id), tabs = [...root.querySelectorAll("[data-tab]")], panes = root.querySelectorAll("[data-pane]");
  const show = k => { tabs.forEach(b => { b.classList.toggle("on", b.dataset.tab === k); b.setAttribute("aria-pressed", b.dataset.tab === k); }); panes.forEach(p => p.hidden = p.dataset.pane !== k); };
  tabs.forEach(b => b.onclick = () => show(b.dataset.tab)); show(tabs[0].dataset.tab);
}
function setupSettings() {
  const $ = id => document.getElementById(id);
  setupTabs("settings");
  $("close").onclick = () => { $("settings").hidden = true; const f = $("freeze").checked; if (S.frozen) { if (!f) unfreezeJune(); } else if (f) { if (!freezeJune()) showToast("She's in the middle of something. Try again in a moment.", 3500); } else { vis = null; snapJune(clock()); } save(); };
  $("freeze").onchange = () => { if ($("freeze").checked && !S.frozen && !freezeJune()) { $("freeze").checked = false; $("freezeNote").textContent = "She's in the middle of something. Try again in a moment."; } else freezeNote(); };
  $("shiftDown").onclick = () => { S.shift = Math.max(-12, S.shift - 1); refresh(); };
  $("season").onchange = () => { S.season = $("season").value || null; save(); };
  $("dayOff").onchange = () => { datesS().dayOff = +$("dayOff").value; save(); };
  for (const id of ["birthday", "anniversary"]) for (const k of ["M", "D"]) $(id + k).onchange = () => {
    const m = +$(id + "M").value, d = Math.min(+$(id + "D").value, [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]); holOwn()[id] = [m, d]; $(id + "D").value = String(d); save(); };
  $("shiftUp").onclick = () => { S.shift = Math.min(14, S.shift + 1); refresh(); };
  $("backup").onclick = async () => {
    save();
    const o = Object.assign({}, S.pretend && realSave() || S); try { o.movesBak = localStorage.getItem(MOVES_KEY) || undefined; } catch (e) {}          // (never the pretend one)
    const data = JSON.stringify(o), name = `june-backup-${new Date().toISOString().slice(0, 10)}.json`, done = () => { S.backupAt = Date.now(); save(); };
    const code = why => { $("paste").value = data; $("codeBox").open = true; $("paste").select(); note(why); done(); };
    // inside Claude a page may only hand over a file through Claude's own save window (the old link did nothing there, and said it had)
    if (dlApi) {
      try { await dlApi.save({ filename: name, data }); done(); note("Your backup file is ready. Keep it somewhere safe."); }
      catch (e) { code("No file was saved. The save code below holds the whole game: copy it somewhere safe."); } return;
    }
    if (window.claude) { code("Files can't be saved here. The save code below holds the whole game: copy it somewhere safe."); try { navigator.clipboard.writeText(data).then(() => note("Files can't be saved here, so your save code is copied. Paste it somewhere safe."), () => {}); } catch (e) {} return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = name; a.click(); done(); note("Saved a backup file.");
  };
  $("restoreFile").onchange = async ev => {
    const f = ev.target.files[0]; if (f) restoreFrom(await f.text());
  };
  $("restorePaste").onclick = () => restoreFrom($("paste").value);
  $("reset").onclick = () => { $("reset2").hidden = false; $("reset2").scrollIntoView({ block: "center", behavior: "smooth" }); };
  $("reset2").onclick = () => {      // 19 Dec: a real fresh start, her saved memories with Claude included (they used to come back)
    if (S.pretend) pretendEnd();
    const old = memsArr().map(m => m.id);
    const ended = endedWith(S.seed); newGame(newSave(Date.now())); S.ended = ended;
    for (const id of old) { if (dbApi && dbUid) dbApi.collection("data/users/" + dbUid).doc(id).delete().catch(() => brain().tomb.push(id)); else brain().tomb.push(id); }
    seedCore(); save(); cloudForce();
    $("reset2").hidden = true; $("settings").hidden = true;
    arrive(clock()); refresh();
    askName(null);          // who is she married to this time?
  };
  function restoreFrom(txt) {
    try {
      const s = JSON.parse(txt);
      if (!s || s.v !== 1 || typeof s.love !== "number") throw 0;
      if (s.movesBak) try { localStorage.setItem(MOVES_KEY, s.movesBak); } catch (e) {}          // the little moves she made up
      delete s.movesBak;
      if (S.pretend) pretendEnd();
      const ended = endedWith(S.seed), n = dropOld(Object.assign(newSave(Date.now()), s)); n.ended = ended.filter(x => x !== n.seed); delete n.pretend;
      newGame(n); mendTimes(); snapJune(clock()); save(); cloudForce(); refresh(); note("Restored.");
    } catch (e) { note("That doesn't look like a June backup."); }
  }
  function note(t) { $("note").textContent = t; }
}
// ticking it stops her at once; unticking wakes her when Settings closes, so he sees and hears it
function freezeNote() { const on = document.getElementById("freeze").checked; document.getElementById("freezeNote").textContent = !on && S.frozen ? "She'll wake up when you close Settings." : "Time goes on, but she won't miss you or mind."; }
function refresh() {
  const $ = id => document.getElementById(id);
  const sh = Math.abs(S.shift), hrs = `${sh} hour${sh === 1 ? "" : "s"}`;
  $("shift").textContent = !sh ? "the same as yours" : S.shift > 0 ? `${hrs} ahead of you` : `${hrs} behind you`;
  $("dayOff").value = String(datesS().dayOff);
  for (const id of ["birthday", "anniversary"]) { const [m, d] = holOwn()[id];
    if (!$(id + "M").options.length) { $(id + "M").innerHTML = MONTHS.map((n, i) => `<option value="${i + 1}">${n}</option>`).join(""); $(id + "D").innerHTML = [...Array(31).keys()].map(i => `<option>${i + 1}</option>`).join(""); }
    $(id + "M").value = String(m); $(id + "D").value = String(d); }
  $("jtime").textContent = fmtTime(juneDate(clock()));
  $("reset2").hidden = true; $("cloudNote").textContent = cloudText();
  $("season").value = S.season || ""; $("freeze").checked = !!S.frozen; freezeNote();
  $("sndOn").checked = snd().on; $("sndMusic").value = snd().music; $("sndFx").value = snd().fx;
  refreshBrain();
}
function setupDev() {
  const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q);
  const note = t => { $("dNote").textContent = t; };
  const reset = () => { vis = null; poseOverride = null; fx = {}; turnedUntil = 0; clockMoved(); snapJune(clock()); save(); devRefresh(); };
  const PRETENDING = "Nothing you do while pretending is kept. \"Back to real time\" brings back your real game.";
  const pretend = () => { if (pretendStart()) return true; note("There's no room on this device to put your real game aside, so nothing was changed."); return false; };
  // a list that does something once and then goes back to its first line
  const pick = (id, fn) => { $(id).onchange = () => { const v = $(id).value; $(id).value = ""; if (v !== "") fn(+v); }; };
  setupTabs("dev");
  $("openDev").onclick = () => { $("settings").hidden = true; devRefresh(); note(""); $("dev").hidden = false; };
  $("dClose").onclick = () => { $("dev").hidden = true; reset(); };
  // time
  all("[data-t]").forEach(b => b.onclick = () => { if (!pretend()) return; S.debugOffset += +b.dataset.t * MIN; S.lastPay = clock(); reset(); note(PRETENDING); });
  pick("dJump", m => { if (!pretend()) return; S.debugOffset += ((m + 2 - juneInfo(clock()).min + 1440) % 1440) * MIN; S.lastPay = clock(); reset(); note(PRETENDING); });
  if (window.JuneDecor) { $("dDay").innerHTML = '<option value="">Pick a day</option>' + JuneDecor.pretend().map((o, i) => `<option value="${i}">${o.label}</option>`).join("");
    pick("dDay", i => { if (!pretend()) return; JuneDecor.jump(i); reset(); note(PRETENDING); }); }
  pick("dAway", h => { if (!pretend()) return;
    const ms = h * HOUR; S.lastSeen = clock() - ms; S.lastPay = clock() - ms; S.greeted = "";
    arrive(clock()); devRefresh(); note(`Pretended you were away ${h < 24 ? h + " hours" : h / 24 + " days"}. ${PRETENDING}`); });
  $("dWx").onchange = () => { S.dev.wx = $("dWx").value || null; reset(); };
  $("dReal").onclick = () => { const kept = pretendEnd(); reset(); note(kept ? "Back to your real game, just as you left it." : "Back on the real clock."); };
  // June
  $("dLove").oninput = () => { S.love = +$("dLove").value; S.tier = stageOf(S.love).tier; $("dLoveVal").textContent = S.love + " " + stageOf(S.love).name; };
  $("dLove").onchange = reset;
  $("dPace").onchange = () => { S.dev.pace = $("dPace").checked ? "fast" : "real"; reset(); };
  $("dRoom").onchange = () => { const v = $("dRoom").value; S.fadeBed = null;
    if (v) { S.called = { view: v, until: clock() + 60 * MIN }; S.awakeUntil = clock() + 60 * MIN; S.view = v; reset(); note("She's there, awake, for an hour."); }
    else { S.called = null; S.awakeUntil = 0; if (S.brain) { S.brain.cur = null; S.brain.pos = null; } reset(); note("She's back to her own day."); } };
  $("dOutfit").onchange = () => { const o = $("dOutfit").value; S.outfitReq = o ? { oid: o, until: clock() + 24 * HOUR } : null; reset(); };
  $("dInvite").onclick = () => { const now = clock(); S.lastInvite = 0; S.invite = { until: now + INITIATE.minutes * MIN };
    S.greeted = ""; S.dev.forceInvite = true; const p = plan(now); S.lastInvite = 0;
    if (!tryInitiate(Object.assign({}, p, { awake: true, busy: false, act: p.act === "asleep" ? "evening" : p.act }))) note("Needs Head over heels.");
    S.dev.forceInvite = false; reset(); };
  // testing
  $("dMoney").onchange = () => { S.money = Math.max(0, +$("dMoney").value || 0); reset(); };
  all("[data-m]").forEach(b => b.onclick = () => { S.money += +b.dataset.m; reset(); });
  $("dUnlim").onchange = () => { S.dev.unlimited = $("dUnlim").checked; save(); devRefresh(); };
  $("dOverlay").onchange = () => { S.dev.overlay = $("dOverlay").checked; save(); };
  $("dShop").onclick = () => { __shop.shopNow(); save(); note("The truck is outside: close this and look."); };
  $("dUses").onclick = () => { S.uses = {}; S.dayGain = 0; S.fades = []; S.lines = {}; reset(); note("Repeat, daily and scene limits and line shuffles cleared."); };
  $("dFirsts").onclick = () => { S.firsts = {}; reset(); note("First-time scenes will play again."); };
  $("dOutfit").innerHTML = '<option value="">Her own choice</option>' + Object.entries(OUTFITS).map(([k, o]) => `<option value="${k}">${o.name}</option>`).join("");
  $("dRoom").innerHTML = '<option value="">Her own choice</option>' + ROOM_WALK.map(v => `<option value="${v}">${man.rooms[v].title}: ${v.split("_")[1] || "table"}</option>`).join("");
}
function devRefresh() {
  const $ = id => document.getElementById(id), now = clock(), p = plan(now), j = juneInfo(now);
  $("dTime").textContent = `${fmtTime(j.d)}, ${MONTHS[j.d.getMonth()]} ${j.dom}`;
  $("dAct").textContent = `${p.act} in ${p.view} (${p.spot}), ${p.awake ? "awake" : "asleep"}`;
  $("dReal").hidden = !S.debugOffset && !S.pretend;
  $("dMoney").value = S.money.toFixed(2);
  $("dLove").value = Math.round(S.love); $("dLoveVal").textContent = Math.round(S.love) + " " + stageOf(S.love).name;
  $("dPace").checked = S.dev.pace === "fast";
  $("dOutfit").value = S.outfitReq && now < S.outfitReq.until ? S.outfitReq.oid : "";
  $("dRoom").value = S.called && now < S.called.until ? S.called.view : ""; $("dOverlay").checked = !!S.dev.overlay; $("dUnlim").checked = !!S.dev.unlimited; $("dWx").value = S.dev.wx || "";
  const fb = fadeBlocked(now), today = (S.fades || []).filter(t => dayOf(t) === dayOf(now)).length;
  $("dFades").textContent = `Scenes today: ${today} of ${FADE_LIMIT.perDay}` + (fb === "soon" ? ", too soon for another." : ".");
  refreshBrain();
}
function drawOverlay(now) {
  if (!S.dev || !S.dev.overlay) return;
  const p = plan(now);
  const lines = [`${p.act} ${p.view}/${p.spot}`, `love ${S.love.toFixed(1)} day+${(S.dayGain || 0).toFixed(1)} ${S.dev.pace}`,
    `${p.outfit} ${vis ? vis.mode : "away"}${S.mood ? " " + S.mood.kind : ""}`, `line ${bagInfo}`,
    S.brain ? `brain ${S.brain.cur ? S.brain.cur.act + "/" + S.brain.cur.by : "-"} ${brainBusy ? "thinking" : ""} left ${budgetLeft()}` : "brain -"];
  rect(0, 40, W, lines.length * 9 + 2, "rgba(0,0,0,0.55)");
  lines.forEach((l, i) => text(l.slice(0, 30), 2, 42 + i * 9, "#ffffff"));
}
function openSettings() { refresh(); document.getElementById("note").textContent = ""; document.getElementById("settings").hidden = false; menu = null; }

// ---------------------------------------------------------------- June (Enhanced) phase 1: typed Talk (12 Dec 2026)
// Talk opens a text box. Claude answers as June through the artifact "sample" capability (the viewer's own plan).
// Her answer comes back as JSON: spoken beats with a face and a gesture each, plus an optional game action
// (a touch / interact / talk option that is open right now), an optional outfit change and a small love change.
// Outside the Claude viewer (or if the person declines) Talk falls back to the old option list.
let dlApi = null;                 // Claude's way to save a file from the page (the backup); null where there is none
let sampleFn = null, chatBusy = false, chatOn = false, chatAbort = null;
const CHAT_KEEP = 16;                     // messages of recent chat she remembers (longer memory comes in phase 2)
const CHAT_FACES = ["neutral", "happy", "beaming", "bashful", "pouty", "anxious", "wink", "flirty", "surprised", "kiss", "sleepy", "down", "glow"];
const CHAT_GESTURES = { none: "", hop: "hop", bounce: "bounce", shake: "shake", sway: "sway", hearts: "hearts3", sparkle: "sparkle", notes: "notes3",
  dots: "dots", gasp: "gasp", hand_to_mouth: "mouth", hand_to_chest: "chest", pout: "pout", cross_arms: "cross", stamp: "stamp",
  blow_kiss: "kiss", hug: "hug", jump: "jump", hands_on_hips: "hips", pose: "model", dance: "dance", turn_away: "back" };
const CHAT_PARTICLES = ["none", "hop", "bounce", "shake", "hearts", "sparkle", "notes", "dots"];     // all she can do lying down
// talk options that are only words: typed chat replaces them, so they are not offered as actions
const CHAT_WORDS_ONLY = ["day", "yourday", "cooking", "pretty", "reassure", "joke", "sorry", "letters", "love", "flirt", "home", "plandate",
  "tease", "whisper", "fantasy", "underneath", "goodnight", "change", "slip", "wear"];
const chatReady = () => true;          // she always has words: Claude's, or her own (own.js, 24 Dec)
const fillIn = (o, d) => { for (const k in d) if (!(k in o)) o[k] = d[k]; return o; };     // defaults filled in place (callers keep the same object)
const enh = () => fillIn(S.enh || (S.enh = {}), { name: "", chat: [], off: false });

async function setupChat() {
  const $ = id => document.getElementById(id);
  $("chatForm").addEventListener("submit", e => { e.preventDefault(); const m = $("chatIn").value.trim(); if (m) { $("chatIn").value = ""; chatSend(m); } });
  $("chatOpts").onclick = () => { closeChat(); openMenu("talk", true); };
  $("chatClose").onclick = () => closeChat();
  $("chatIn").addEventListener("blur", () => setTimeout(placeChat, 50));
  $("chatIn").addEventListener("input", () => { lastInputAt = Date.now(); });
  if (window.visualViewport) { visualViewport.addEventListener("resize", placeChat); visualViewport.addEventListener("scroll", placeChat); }
  addEventListener("resize", placeChat);
  $("nameIn").value = enh().name;
  $("nameIn").addEventListener("change", () => { enh().name = cleanName($("nameIn").value); $("nameIn").value = S.enh.name; save(); });
  $("chatClear").onclick = () => { S.enh.chat = []; S.log = []; save(); $("chatClear").textContent = "Cleared"; setTimeout(() => $("chatClear").textContent = "Clear recent chat", 1500); };
  const saveName = e => { if (e) e.preventDefault(); const n = cleanName($("nameFirst").value);
    if (!n) { $("nameFirst").focus(); return; }
    enh().name = n; $("nameIn").value = n; save(); $("namecard").hidden = true;
    if (nameThen) { const f = nameThen; nameThen = null; f(); } };
  $("nameForm").addEventListener("submit", saveName);
  $("nameSave").addEventListener("click", saveName);
  $("nameLater").onclick = () => { $("namecard").hidden = true; nameThen = null; };
  // claude.use resolves later (or null outside the Claude viewer): the game runs without it meanwhile
  // (the free web page never has Claude, so there's nothing to wait for there)
  const waits = /\.github\.io$/.test(location.hostname) ? 0 : 100;
  for (let i = 0; i < waits && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 200));
  const known = memInit();          // also looks for her saved game with the account (cloudSync)
  try { sampleFn = window.claude ? sameGame(JuneOwn.wrap(await window.claude.use("sample"))) : null; } catch (e) { sampleFn = null; }
  sampleChecked = true;
  if (window.claude) window.claude.use("downloads").then(d => { dlApi = d || null; }, () => {});
  // saved on this phone alone (the account's storage out of reach): a word about a backup, at most once a week
  // and once a month when the account does keep it: a file of his own is safe whatever happens to either
  setTimeout(() => { const kept = !!cloud.okAt && cloud.state === "ok"; if (S.pretend || Date.now() - Math.max(S.backupAt || 0, S.backupTold || 0) < (kept ? 30 : 7) * 24 * HOUR) return;
    S.backupTold = Date.now(); showToast(kept ? "Time for a backup of your game. It's in Settings > Save." : "Saved on this device only. Settings > Save makes a backup.", 7000); save(); }, window.__fastBackup || 90e3);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}          // asks the browser not to clear the game to make room
  JuneOwn.setup(); JuneOwn.status();
  await Promise.race([known, new Promise(r => setTimeout(r, CLOUD_HOLD))]);          // the account may already know his name
  if (!enh().name && $("savecard").hidden) askName(null);        // the very first time: ask before anything else
}
// ---------------------------------------------------------------- the save, also kept with his Claude account (23 Dec)
// This device's copy (localStorage) stays the one the game runs on; a copy goes to the account (artifact db, his own private
// space, one document). A device that lost its copy, or whose copy is older, gets the account's. Two different games, or one
// game played on two devices at once: he picks (#savecard). Nothing is written before the account has truly answered.
// S.seed = which game this is; S.playedAt = his last tap (real time); S.ended = games he erased or replaced himself;
// S.unsure = started here with nothing saved, before the account could say.
const CLOUD_HOLD = 20000, CLOUD_PLAY_MS = 30e3, CLOUD_IDLE_MS = 5 * MIN, CLOUD_MAX = 240e3, MOVES_KEY = "juneEnhMoves1";
const cloud = { done: false, base: 0, from: Date.now(), at: 0, who: Math.random().toString(36).slice(2), busy: null, state: "none", okAt: 0, tryAt: 0, fails: 0, force: false, ask: null };
const playedOf = o => o.playedAt || (o.unsure ? 0 : o.lastSeen - (o.debugOffset || 0));
const endedWith = seed => [...new Set([...(S.ended || []), seed])].slice(-20);
const cloudDoc = () => dbApi.collection("data/users/" + dbUid + "/lists/save").doc("main");
function cloudPlayed(e) { if (S && readyGate.done && !(e.target.closest && e.target.closest("#savecard"))) S.playedAt = Date.now(); }
// a brand-new device: wait (behind the loading screen) for the account's answer before starting the story
function cloudHold() { return !!S.unsure && !S.playedAt && !cloud.done && performance.now() < (window.claude ? CLOUD_HOLD : 3000) && !/[?&]fast\b/.test(location.search); }
function cloudBody() {
  let moves = null; try { moves = localStorage.getItem(MOVES_KEY); } catch (e) {}
  const o = Object.assign({}, S), d = { v: 1, seed: S.seed, played: playedOf(S), at: Date.now(), who: cloud.who, ended: S.ended || [], love: S.love, money: S.money, moves };
  delete o.unsure;
  // one document holds 256 KB: far more than a save needs, but if it ever grows past that, what can be done without goes first
  for (const drop of [[], ["mems"], ["lines"], ["log"]]) { for (const k of drop) delete o[k]; d.save = JSON.stringify(o); if (new TextEncoder().encode(JSON.stringify(d)).length < CLOUD_MAX) break; }
  return d;
}
const cloudWait = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), 10000))]);
// cloud.base = his last tap here when the two last agreed; cloud.from = since when he's been playing here since then
// push = this device's copy goes up, pull = the account's comes down, ask = he picks
function cloudPick(c) {
  if (!c || cloud.force || c.who === cloud.who) return "push";
  if (c.seed !== S.seed) return (c.ended || []).includes(S.seed) || (S.unsure && !S.playedAt) ? "pull" : (S.ended || []).includes(c.seed) ? "push" : "ask";
  if (c.played <= cloud.base) return "push";
  return playedOf(S) - cloud.from > MIN ? "ask" : "pull";          // played here too since the last time they agreed
}
function cloudSync() {
  if (!dbApi || cloud.ask || S.pretend) return Promise.resolve();          // (a pretend day never reaches the account)
  return cloud.busy || (cloud.busy = cloudRun().finally(() => { cloud.busy = null; cloudShow(); }));
}
async function cloudRun() {
  cloud.tryAt = Date.now();
  try {
    let snap = await cloudWait(cloudDoc().get());
    for (let i = 0; i < 3 && snap.metadata && snap.metadata.fromCache; i++) { await new Promise(r => setTimeout(r, 1500)); snap = await cloudWait(cloudDoc().get()); }
    if (snap.metadata && snap.metadata.fromCache) throw { code: "cached" };
    if (S.pretend) return;
    let c = snap.exists ? snap.data() : null;
    if (c && !cloudParse(c)) c = null;
    const to = cloudPick(c);
    if (to === "push") { save(); await cloudPut(); }
    else if (to === "pull") { if (cloud.done && (sceneOn(clock()) || chatBusy)) { cloud.tryAt = 0; return; } cloudTake(c); }          // never in the middle of a scene: the next tick tries again
    else cloudAsk(c);
    cloud.fails = 0; cloud.state = "ok";
  } catch (e) { cloud.fails++; cloud.state = e && e.code === "quota_exceeded" ? "full" : "away"; }
}
async function cloudPut() {
  const d = cloudBody(), forced = cloud.force;
  await cloudWait(cloudDoc().set(d));
  if (d.seed !== S.seed) return;          // he started over meanwhile: that one goes up next
  if (forced) cloud.force = false;
  delete S.unsure; cloud.base = d.played; cloud.okAt = d.at; cloud.from = Date.now();
}
function cloudParse(c) { try { const s = JSON.parse(c.save); return s && s.v === 1 && typeof s.love === "number" ? s : null; } catch (e) { return null; } }
// the account's copy becomes this device's game (what was here stays on the device under another name, just in case)
function cloudTake(c) {
  const $ = id => document.getElementById(id), s = cloudParse(c);
  try { if (S.playedAt) localStorage.setItem(SAVE_KEY + ".before", JSON.stringify(S)); if (c.moves) localStorage.setItem(MOVES_KEY, c.moves); } catch (e) {}
  const ended = S.ended || [];
  newGame(dropOld(Object.assign(newSave(Date.now()), s))); delete S.pretend; S.dev = Object.assign({ pace: "real", overlay: false }, s.dev); S.playedAt = c.played;
  S.ended = [...new Set([...ended, ...(s.ended || [])])].filter(x => x !== S.seed).slice(-20);
  if (c.moves && window.JuneCompose) JuneCompose.loadGallery();
  mendTimes();
  cloud.base = c.played; cloud.okAt = c.at; cloud.from = Date.now();
  if (enh().name) $("namecard").hidden = true;
  $("nameIn").value = enh().name;
  arrive(clock()); refresh();
  if (cloud.done) memLoad();
}
function cloudAsk(c) {
  const $ = id => document.getElementById(id), day = t => new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const line = (love, cash, t) => `Love ${Math.round(love)}, ${money(cash)}, last played ${day(t)}`;
  cloud.ask = c; $("scAcct").textContent = line(c.love, c.money, c.played); $("scHere").textContent = line(S.love, S.money, playedOf(S));
  $("namecard").hidden = true; $("savecard").hidden = false;
  const done = f => () => { cloud.ask = null; $("savecard").hidden = true; f(); };
  $("scTakeAcct").onclick = done(() => { cloudTake(c); cloudShow(); });
  $("scTakeHere").onclick = done(() => { if (c.seed !== S.seed) S.ended = endedWith(c.seed); S.playedAt = Date.now(); save(); cloudForce(); });
}
// he started over or restored a backup: this device's game is the one, whatever the account has
function cloudForce() {
  delete S.unsure; S.playedAt = cloud.base = Date.now(); cloud.force = true; save();
  if (dbApi) Promise.resolve(cloud.busy).then(() => cloudSync());
}
function cloudTick() {
  if (!S || S.pretend || !cloud.done || !dbApi || document.hidden || cloud.ask || cloud.busy) return;
  const since = Date.now() - cloud.tryAt;
  if (cloud.state !== "ok" ? since > Math.min(CLOUD_IDLE_MS, 15e3 * Math.pow(2, cloud.fails)) : since > (cloud.force || playedOf(S) > cloud.base ? CLOUD_PLAY_MS : CLOUD_IDLE_MS)) cloudSync();
}
// leaving the app: there may only be a moment, so skip the look first if the account was checked a little while ago
function cloudHide() {
  if (!dbApi || S.pretend || cloud.ask || cloud.busy || !cloud.okAt || cloud.state !== "ok" || playedOf(S) <= cloud.base) return;
  if (Date.now() - cloud.tryAt > 2 * MIN) { cloudSync(); return; }
  cloud.busy = cloudPut().catch(() => { cloud.fails++; cloud.state = "away"; }).finally(() => { cloud.busy = null; });
}
function cloudText() {
  if (S.pretend) return "You're pretending it's another time (Dev mode). Your real game is put aside safely and comes back with \"Back to real time\".";
  const last = S.backupAt ? ` Last backup: ${new Date(S.backupAt).toLocaleDateString([], { month: "short", day: "numeric" })}.` : " Make a backup now and then.";
  if (!dbApi) return cloud.done ? "Saved on this device only: your Claude account isn't reachable here." + last : "Checking your Claude account...";
  if (cloud.state === "full") return "Saved on this device only: the game's storage with your Claude account is full." + last;
  if (cloud.state === "away" || !cloud.okAt) return "Saved on this device. Your Claude account can't be reached right now; it will try again." + last;
  return `Also kept with your Claude account, last at ${new Date(cloud.okAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`;
}
function cloudShow() { const n = document.getElementById("cloudNote"); if (n) n.textContent = cloudText(); }
// ---------------------------------------------------------------- pretend days (23 Dec)
// Dev > Time used to change the real game: what was said on a pretend day stayed in June's record, a jump ahead made her forget
// real memories, and a pretend Christmas Eve used up the tree. Now the real game is put aside when the pretending starts
// (REAL_KEY on this device) and "Back to real time" brings it back. S.pretend = this is the pretend one: nothing of it goes to
// the account (neither the save nor her memories).
const REAL_KEY = SAVE_KEY + ".real";
let gameNo = 0;                    // counts up when another game takes this one's place
// an answer from Claude that was asked for in a game that's gone since never arrives
const sameGame = f => f && ((...a) => { const n = gameNo; return new Promise((ok, no) => { Promise.resolve(f(...a)).then(r => { if (n === gameNo) ok(r); }, e => { if (n === gameNo) no(e); }); }); });
function realSave() { try { const s = JSON.parse(localStorage.getItem(REAL_KEY)); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
function pretendStart() {
  if (S.pretend || S.debugOffset) return true;          // (a clock moved before 23 Dec has nothing to go back to)
  save();
  try { localStorage.setItem(REAL_KEY, JSON.stringify(S)); } catch (e) { return false; }
  S.pretend = 1; save(); return true;
}
function pretendEnd() {            // true = the real game is back
  const P = S, r = S.pretend ? realSave() : null;
  if (r) {
    newGame(dropOld(Object.assign(newSave(Date.now()), r))); delete S.pretend;
    // what he set in Settings meanwhile stays as he set it
    for (const k of ["snd", "season", "shift", "dev"]) if (P[k] !== undefined) S[k] = P[k];
    for (const k of ["name", "persona", "phys", "physV2"]) if (P.enh && k in P.enh) enh()[k] = P.enh[k];
    if (P.brain) { brain().limit = P.brain.limit; brain().bubble = P.brain.bubble; }
    if (P.dates && P.dates.dayOff !== undefined) datesS().dayOff = P.dates.dayOff;
    if (P.hol && P.hol.own) holS().own = P.hol.own;
    S.lastSeen = Date.now();
    cloud.base = playedOf(S); cloud.from = Date.now(); cloud.tryAt = 0;
  } else { S.debugOffset = 0; S.lastPay = Date.now(); delete S.pretend; newGame(S); }
  mendTimes(); save(); try { localStorage.removeItem(REAL_KEY); } catch (e) {}
  if (r && dbApi) memLoad();
  refresh(); return !!r;
}
// another game takes this one's place (a pretend day over, a backup, a new start, the account's copy): nothing of what was
// going on may carry on in it, and the rooms get its own furniture
function newGame(n) {
  const $ = id => document.getElementById(id);
  gameNo++; if (reactPending) reactPending.flush();
  S = n; try { if (chatAbort) chatAbort.abort(); } catch (e) {}
  chatBusy = false; freshBusy = false; brainBusy = false; brainQueue = null; $("chatSend").disabled = false; if (chatOn) closeChat();
  vis = null; stg = null; stageLast = null; bodyAsk = null; bodyFace = null; bodyKneel = null; bodyLast = null; bubble = null; poseOverride = null; turnedUntil = 0; fx = {}; parts = [];
  thawed = null; dlg.queue = []; dlg.cur = null; menu = null; fade = null; toast = null; carry = null; carryAfter = null; wash = null; pendingArrive = null; dateBody = null; dateLine = []; glance = { on: false, t: 0 };
  Object.assign(SH, { ph: "", water: false, steam: 0, hum: [], door: null, doorShut: false, meet: null, told: false, asked: 0, fresh: true });
  if (window.JuneXmas) JuneXmas.reset();
  tgReset(); clockMoved(); shopApply(); if (window.JuneDecor) JuneDecor.refresh();
}
// her clock was moved: whatever waits for a moment on the old clock starts afresh (going back used to stop her thoughts until it caught up)
function clockMoved() {
  lastSave = blinkAt = blinkUntil = brainTickAt = lastTidyTry = stageAheadAt = dateAheadAt = shopTickAt = hifiAt = tvT0 = coatFrom = stageHeldAt = 0; stageHeld = false; dlg.faceUntil = 0; wxWas = null;
  rocker = { from: 0, k: 0, t: 0 }; sndMem = {}; sndAt = { t: 0, act: null }; Object.assign(HOL, { candles: 0, smoke: 0, conf: null, bang: [], next: 0 }); wasHere = false; cameAt = leftAt = 0;
}
// left over from pretend days before this was fixed: whatever is dated after now, or from before June existed, can't be real
const JUNE_BORN = Date.UTC(2026, 11, 12), unreal = t => typeof t === "number" && t > 1e12 && (t > Date.now() + 10 * MIN || t < JUNE_BORN);
function mendMems() {
  if (S.debugOffset || S.pretend) return [];
  const bad = memsArr().filter(m => m.layer !== "core" && m.by !== "you" && !m.pinned && unreal(m.t)); bad.forEach(m => memDelete(m.id)); return bad;
}
function mendTimes() {
  if (!S || S.debugOffset || S.pretend) return;
  const was = JSON.stringify(S), now = Date.now(), gone = mendMems();
  if (S.log) S.log = S.log.filter(e => !unreal(e.t));
  if (S.brain && S.brain.thoughts) S.brain.thoughts = S.brain.thoughts.filter(e => !unreal(e.t));
  if (S.fades) S.fades = S.fades.filter(t => !unreal(t));
  for (const k in S.uses || {}) if (Array.isArray(S.uses[k])) S.uses[k] = S.uses[k].filter(t => !unreal(t));
  const d = holDate(now), y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate(), h = juneDate(now).getHours(), X = S.xmas, q = S.hol;
  if (X && X.y === y && md <= 1224) {          // this year's Christmas, before it has come
    const eve = md === 1224;
    if (X.hello && !(eve && h >= 12) && X.hello.alone || gone.some(m => /trimmed our Christmas tree together/.test(m.text)) && !memsArr().some(m => /trimmed our Christmas tree together/.test(m.text))) { X.trim = 0; X.top = null; X.sw = null; if (X.hello) delete X.hello.alone; }
    if (!(eve && h >= 17)) { if (X.hers && X.gift && S.xmasKeep) S.xmasKeep = S.xmasKeep.filter(g => g !== X.gift); X.hers = X.his = 0; }
    if (X.hello) { delete X.hello.day; if (!eve) delete X.hello.eve; }
  }
  if (q) {
    for (const k in q.keep || {}) if (q.keep[k] && unreal(q.keep[k].at)) delete q.keep[k];
    for (const k in q.said || {}) if (parseInt(k) > y || (md < 1231 && parseInt(k) === y && /^\d+(newyear|count)/.test(k))) delete q.said[k];
    if (q.mid > y || (q.mid === y && md < 1231)) q.mid = 0;
  }
  const late = o => { for (const k in o) { const v = o[k]; if (v && typeof v === "object") late(v); else if (typeof v === "number" && v > now + 26 * HOUR && v > 1e12) o[k] = now; } }; late(S);          // (nothing real waits longer than a day)
  if (JSON.stringify(S) !== was) { try { if (!localStorage.getItem(SAVE_KEY + ".beforefix")) localStorage.setItem(SAVE_KEY + ".beforefix", was); } catch (e) {} save(); }
}
// phase 2: her memories live with Claude (artifact db, the viewer's own private space)
async function memInit() {
  try {
    const u = window.claude ? await window.claude.use("user") : null;
    dbUid = u ? await u.id() : null;
    dbApi = dbUid ? await window.claude.use("db") : null;
  } catch (e) { dbApi = null; }
  if (dbApi) await cloudSync();
  cloud.done = true; cloudShow();
  if (dbApi) memLoad();
  else { const B = brain(); if (!memsArr().length && !B.seeded) seedCore(); fixCore(); save(); }
}
// her personality: what the person wrote in Settings > Her personality, else the defaults (data.js PERSONA_DEFAULT)
function persona() {
  const P = (S.enh && S.enh.persona) || {}, D = PERSONA_DEFAULT;
  const txt = (v, d, n) => { v = typeof v === "string" ? chatClean2(v).slice(0, n) : ""; return v.trim() ? v : d; };
  return { traits: txt(P.traits, D.traits, PERSONA_MAX.traits), short: txt(P.short, D.short, PERSONA_MAX.short),
    stages: D.stages.map((d, i) => txt(P.stages && P.stages[i], d, PERSONA_MAX.stage)) };
}
// plain characters only (keeps line breaks)
const chatClean2 = t => String(t).replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, ", ").replace(/…/g, "...").replace(/[^\x20-\x7E\n]/g, "");
function setupPersona() {
  const $ = id => document.getElementById(id), D = PERSONA_DEFAULT;
  const fill = () => { const P = (S.enh && S.enh.persona) || {};
    $("psTraits").value = P.traits || D.traits; $("psShort").value = P.short || D.short;
    D.stages.forEach((d, i) => { $("psStage" + i).value = (P.stages && P.stages[i]) || d; }); $("psNote").textContent = ""; };
  $("openPersona").onclick = () => { $("settings").hidden = true; fill(); $("persona").hidden = false; menu = null; };
  $("psSave").onclick = () => {
    const v = id => chatClean2($(id).value).trim();
    const P = { traits: v("psTraits").slice(0, PERSONA_MAX.traits), short: v("psShort").slice(0, PERSONA_MAX.short),
      stages: D.stages.map((d, i) => v("psStage" + i).slice(0, PERSONA_MAX.stage)) };
    // only what differs from the defaults is kept, so later default updates still reach the rest
    const keep = {}; if (P.traits && P.traits !== D.traits) keep.traits = P.traits; if (P.short && P.short !== D.short) keep.short = P.short;
    if (P.stages.some((t, i) => t && t !== D.stages[i])) keep.stages = P.stages.map((t, i) => t && t !== D.stages[i] ? t : null);
    enh().persona = Object.keys(keep).length ? keep : undefined; save();
    $("psNote").textContent = "Saved. She'll be like this from her next reply or thought.";
  };
  $("psReset").onclick = () => { enh().persona = undefined; save(); fill(); $("psNote").textContent = "Back to the default personality."; };
  $("psClose").onclick = () => { $("persona").hidden = true; };
}
const cleanName = t => String(t || "").replace(/[^A-Za-z .'-]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);

let nameThen = null;
function askName(then) {
  const $ = id => document.getElementById(id);
  nameThen = then; menu = null; $("nameFirst").value = ""; $("namecard").hidden = false; $("nameFirst").focus();
}
function openChat() {
  if (S.frozen) { frozenNote(); return; }
  const $ = id => document.getElementById(id), c = ctxFor(clock());
  if (!enh().name) { askName(openChat); return; }
  if (!c.here && !dating()) { const p = plan(clock()); menu = { b: "talk", title: "Talk", items: [], empty: `June is ${inRoom(man.rooms[p.view].room)}.`, page: 0 }; return; }
  if (!dating()) { turnRound(clock(), null); bodyAhead(); }
  chatOn = true; $("chatbar").hidden = false;
  $("chatIn").placeholder = c.awake || dating() ? "Say something to June..." : "Whisper to her (she's asleep)...";
  placeChat(); $("chatIn").focus();
}
function closeChat() {
  const $ = id => document.getElementById(id);
  chatOn = false; $("chatbar").hidden = true; $("chatIn").blur();
}
// the text box sits just above the dialogue box; with the keyboard up it rides above the keyboard
function placeChat() {
  const bar = document.getElementById("chatbar"); if (bar.hidden) return;
  const r = cv.getBoundingClientRect(), k = r.height / HGT;
  const vv = window.visualViewport, vh = vv ? vv.height + vv.offsetTop : innerHeight;
  const want = r.top + BOX * k - bar.offsetHeight;
  bar.style.left = r.left + "px"; bar.style.width = r.width + "px";
  bar.style.top = Math.max(vv ? vv.offsetTop : 0, Math.min(want, vh - bar.offsetHeight)) + "px";
}

// what she knows right now
function chatActions(c, now) {
  if (!c.here) return [];
  const fadeOk = (S.dev && S.dev.unlimited) || !fadeBlocked(now);
  return ["talk", "touch", "act"].flatMap(b => available(b, c))
    .filter(a => !CHAT_WORDS_ONLY.includes(a.id) && !a.menu && !a.cost && (!a.fade || fadeOk));
}
function chatOutfits(c) {
  if (!c.awake || c.inBed || (OUTDOORS.has(c.room) && wxCoat(clock()))) return [];          // (nobody changes her dress out in the snow)
  const night = c.min >= H(20) || c.min < H(6, 30);
  return Object.entries(OUTFITS).filter(([id, o]) => id !== (vis && vis.outfit) && (!o.night || (OUTDOORS.has(c.room) ? canDare(id, c.tier) : night || c.tier >= 2)) && outfitOwned(id, o) && (!o.lg || c.tier >= 2));
}
const fillWords = t => String(t).replace(/\{Show\}/g, () => showNow().replace(/^./, x => x.toUpperCase())).replace(/\{show\}/g, () => showNow()).replace(/\{Flowers\}/g, FLOWER_KINDS[S.flowerKind || "roses"].name).replace(/\{flowers\}/g, FLOWER_KINDS[S.flowerKind || "roses"].name.toLowerCase())
  .replace(/\{dress\}/g, "dress");
function giftName(id) {
  if (id === "flowers") return (S.flowerKind && S.flowerKind !== "roses" ? FLOWER_KINDS[S.flowerKind].name.toLowerCase() : "a bouquet of red and pink roses");
  const a = ACTIONS.find(x => x.id === id); return a ? a.label.replace(/^A /, "a ").replace(/^([A-Z])(?=[a-z])/, m => m.toLowerCase()) : id;
}
function giftMemory(a, st) {
  const said = st.map(b => b[1]).filter(t => t && !/^\(/.test(t)).map(fillWords).join(" ").replace(/\s+/g, " ").slice(0, 130);
  return `My husband gave me ${giftName(a.id)}.${said ? ` I said: "${said}"` : ""}`;
}
const GIFT_REPEAT_RX = /\b(another|again|the others|collection|every day of the week|getting full|so full|new charm|more)\b/i;
// where each gift is and what's true about it (so her words match the house)
const GIFT_FACTS = {
  note: "kept on your dresser, the newest in your keepsake box",
  flowers: "red and pink roses; in a vase on the dining table for a few days",
  chocolates: "a flat red box tied with a gold ribbon; on top of the console radio for a couple of days",
  ribbon: "pink; on your vanity",
  record: "kept by the console radio; you have no record player yet, so you can't play them; you hum them instead",
  perfume: "a pink glass bottle; it sits on your dresser",
  bracelet: "a bright gold charm bracelet; each later gift is a new charm for it",
};
// person 19 Dec: she always knows what he bought or gave her, and never thinks she got it herself
function giftsText(now) {
  const G = S.gifts || {}, W2 = S.giftWhen || {}, out = [];
  const ago = t => { if (!t) return ""; const d = Math.round((new Date(dayOf(now)) - new Date(dayOf(t))) / (24 * HOUR)); return d <= 0 ? ", last today" : d === 1 ? ", last yesterday" : `, last ${d} days ago`; };
  for (const [id, n] of Object.entries(G)) {
    if (!n) continue;
    let name = null;
    if (/^lg_/.test(id)) { const k = id.slice(3), it = LINGERIE.sets[k] || LINGERIE.garters[k] || LINGERIE.negs[k]; name = it && it.name; }
    else { const a = ACTIONS.find(x => x.id === id); name = a && a.label; }
    if (id === "flowers") name = "Roses";
    let fact = GIFT_FACTS[id] || (/^lg_/.test(id) ? "lingerie; yours to wear" : "");
    if (id === "bracelet") fact += wearsBracelet(now) ? "; you're wearing it on your left wrist right now" : vis && /^sunday/.test(vis.outfit) ? "; not on today, your white gloves cover your wrists" : "; you're not wearing it today";
    if (name) out.push(`- ${name}${n > 1 ? ` (${n} times)` : ""}${ago(W2[id])}${fact ? ` (${fact})` : ""}`);
  }
  out.push(...shopText(now)); if (window.JuneXmas) out.push(...JuneXmas.keepText());
  return out.join("\n") || "- nothing yet";
}
function voiceSamples(c) {
  const ids = c.tier >= 2 ? ["flirt", "love", "tease", "day"] : ["day", "flirt", "pretty", "joke"];
  return ids.map(id => { const a = ACTIONS.find(x => x.id === id); const pool = a ? poolOf(a.lines, c.tier) : []; return pool.length ? lineText(rnd(pool)[1]) : ""; })
    .filter(Boolean).map(t => "- " + t).join("\n");
}
// what she'll do outside, for her chat: private outfits only when he asks and she loves him enough
function dareText(c, now) {
  const out = OUTDOORS.has(c.room), oid = vis && vis.outfit, priv = !!(OUTFITS[oid] || {}).night;
  const how = "You are very, very embarrassed (stammering, blushing, worried who might see, a funny little protest first), but you do say a clear, willing yes, because you trust him and it's a tiny bit thrilling; and you jokingly scold him for making you do something so shameful (he's a terrible man, he owes you for this, what would Mother say). Teasing, never truly upset.";
  if (out && dared(now)) return `\n- You are OUTDOORS wearing only this (${OUTFITS[oid].name}), because HE asked you to. You are mortified and keep an eye on the neighbours' windows, and you playfully berate him for it, a different joke each time, but you're doing it willingly for him. Kisses and cuddles are fine; anything more waits until you're both indoors. If he says you can change or go in, be relieved (pick a dress in "outfit", or a place indoors in "move").`;
  if (out) return `\n- You are OUTDOORS and the neighbours could see. You would never wear a private outfit (nightie, lingerie) out here by yourself. ${canDare("nightgown", c.tier) ? `If HE asks you to wear one of the private outfits listed under OUTFITS out here: ${how} Then pick it in "outfit".${canDare("lingerie", c.tier) ? "" : " Lingerie outside is still too much for you: decline that sweetly, maybe one day."}` : "If he asks you to, you're too shy for that yet: decline sweetly."} Showing underthings or undressing out here waits until you're both indoors: say so shyly.`;
  if (priv) return `\n- You are in a private outfit indoors. If you go out to the porch or backyard you put a dress on first. ${canDare(oid, c.tier) ? `Only if HE clearly asks you to go outside dressed just as you are: ${how} Then pick the place outside in "move" and set "bold" to true. Otherwise "bold" stays false.` : `If he asks you to go out dressed like this, you're too shy for that yet: decline sweetly, and leave "bold" false.`}`;
  return "";
}
const decorText = now => window.JuneDecor ? JuneDecor.fact(now) : "";          // holidays: what day it is and how the house looks
// true to events (23 Dec): everything June knows this minute. Her chat, her reactions and her thoughts all read THIS, so they can't disagree
function juneFacts(c, now, query, touch) {
  const p = plan(now), E = enh(), st = stageOf(S.love), oid = vis ? vis.outfit : p.outfit, fadeWhy = shopWearing() ? "dressed" : fadeBlocked(now);
  const today = Object.keys(c.today || {}).map(k => k.replace(/_/g, " ")).join(", ") || "nothing special yet", body = on3D() && c.here ? bodyNow(c, now) : "";
  const lastT = trueThoughts(now).slice(-1)[0];
  return `WHO YOU ARE
${persona().traits.split("\n").map(t => t.trim()).filter(Boolean).map(t => "- " + t.replace(/^-\s*/, "")).join("\n")}
- How much you love him right now: ${st.name} (${Math.floor(S.love)}/100), ${persona().stages[c.tier]}.${S.mood ? ` He has been away a long time and you feel ${S.mood.kind}.` : ""}

YOUR HUSBAND
- His name is ${himName()}. Call him ${E.name || "darling"} or a sweet pet name (darling, honey, dear). Never invent any other name for him.
- ${himText(c, now)}

RIGHT NOW
- THE TIME: ${timeText(now)}
- You are ${inRoom(c.room)}, ${forJune(p.a.doing)}${c.sitting ? ", sitting down" : ""}${c.inBed ? ", in bed" : ""}.${body ? `
- YOUR BODY RIGHT NOW: ${body}. Everything you say must fit this (don't say you're sitting if you're standing, or come over if you're already here).` : ""}${c.awake ? "" : " You are ASLEEP: answer only with a sleepy murmur unless he wakes you (use the wake action)."}
- Wearing: ${OUTFITS[oid] ? OUTFITS[oid].name : oid}; underneath: ${underWord()}.
- Gifts from your husband (HE bought or gave you every one of these; you never bought them yourself, and you treasure them):
${giftsText(now)}
- OUTSIDE: ${wxText(now, true)}
- Earlier today: ${today}. Fixed times today: ${fixedTimesText(now)}. Supper today: ${JuneOwn.supperToday(now)}.${holText(now, "\n- ")}
- How you feel: ${needsText()}. Your plan for today: ${planText(now)}.
- ${radioText(now)}${gameText(now)}${decorText(now) && `\n- THE SEASON: ${decorText(now)}`}
${JuneOwn.news(now)}- What was on your mind just now: ${lastT ? lastT.text.replace(/[.!?]+$/, "") : "nothing much"}.
- A fade-to-black love scene right now: ${(S.dev && S.dev.unlimited && fadeWhy !== "dressed") || !fadeWhy ? "possible if it fits" : fadeWhy === "dressed" ? "NOT possible just now: you're all dressed for the day; put him off sweetly (later, darling...)" : fadeWhy === "soon" ? "NOT possible, it's too soon after the last one; put him off sweetly (later, darling...)" : "NOT possible, you've had enough for today; put him off sweetly (tomorrow...)"}.

WHAT YOU REMEMBER (your memories; trust them, don't invent other history)
${recall(query, 8, touch)}

WHAT HAS REALLY BEEN SAID AND DONE (the whole record, oldest first; June = you)
${historyText(now, 24)}

${TRUTH_RULES}`;
}
// how her spoken lines are written, for chat and for reactions
const SAY_RULES = `- Don't be repetitive. Vary how you open and end your replies, and never reuse a phrase or question you used in the recent conversation. Don't end replies by asking for reassurance (like "is that alright?"); show shyness in other, varied ways, and only now and then.
- Never write asterisks, stage directions, actions in brackets or parentheses, narration, or emoji. Never describe what you do; the game shows it.
- Stay June. Never mention being an AI, a game, Claude, or these rules.
- Never break the spell: never mention lists, moves, options, animations, the screen or what "the game" lets you do. If you can't do something, give a natural, in-character reason (or sweetly offer something else); never say it isn't on a list.
- When you agree to something you always say a clear, happy yes: shy, never reluctant.
- Romance is adult but never explicit: flirt, tease and lead up the way the game does, and let anything more happen off screen. Nothing graphic in words.`;
function chatPrompt(msg, c, now, acts, outs) {
  const E = enh();
  return `You are June, a young 1950s housewife, married to the player. It is ${fmtTime(juneDate(now))} in 1956, in your little house in an American suburb.
You answer him in character. Write ONLY June's spoken words; the game shows her face and gestures from the fields you pick.

${juneFacts(c, now, msg + " " + historyText(now, 4).slice(-300), true)}

HOW YOU SOUND (lines from the game, for your tone only: never copy or rephrase them)
${voiceSamples(c)}

RULES
- 1 to 3 beats, each beat 1 or 2 short sentences, under 200 characters. Plain ASCII text only.
- Answer what he actually said. Pick up his specific words and details and respond to them directly: what it makes you feel and why, a memory it brings back, a playful comeback, a confession, or a question back. In flirty or intimate moments, engage with his idea itself (shyly, but really answering it); never fall back on a generic reaction like being shocked at his boldness or saying you're blushing. Your shyness flavours a reply; it is never the whole reply.
${SAY_RULES}
- Your words and your body always agree. If you say you do something with your body (wave, nod, curtsy, twirl, turn around, sit, stand, come closer, go somewhere), pick the matching "body" move, place or activity so the game shows it. If nothing listed fits, don't say you do it.
- Only do what you can: the actions, outfits, places and activities listed below. You CAN move now: stand up, sit down, lie down or go to another room with "move" (a place) or "activity". Never say or imply you did something physical that isn't listed. No props (except fetching one of your things when it's listed under body moves), cooking new things, or going out past the garden (your own front porch and backyard are fine), except on one of the dates below.${dareText(c, now)}

THE RADIO ("radio"; when he asks for music, a kind of music, or for it to be turned on, changed or off, and only then; you walk over and turn the knob yourself, the game shows it)
${c.awake && !c.inBed ? `- off, on, next (another station), or a station: ${stationsNow(now).map(s => s.id + " (" + s.name + ": " + s.kind + ")").join(", ")}` : "- none while you're in bed"}

ACTIONS YOU MAY START (pick one only when he asks for it or it clearly fits what you both just said; it plays the game's own animation after your words)
${acts.map(a => `- ${a.id}: ${a.label}${a.fade ? " (fade-to-black scene)" : ""}`).join("\n") || "- none right now"}

${datesText(c, now)}

OUTFITS YOU COULD CHANGE INTO IF HE ASKS (you step out and come back changed)
${outs.map(([id, o]) => `- ${id}: ${o.name}`).join("\n") || "- none right now"}

PLACES YOU CAN MOVE TO ("move"; you walk there yourself, the game shows it)
${c.awake && !c.inBed ? placesText(c) : "- none while you're in bed"}

ACTIVITIES YOU COULD START ("activity"; when he suggests one or it fits)
${c.awake ? optionsText(brainOptions(now).filter(id => id !== "find_him")) || "- none right now" : "- none while asleep"}
${on3D() ? `
BODY MOVES YOU CAN DO RIGHT NOW ("body"; your body really does it as you speak; at most one per reply, only when it fits)
${c.awake && !c.inBed ? bodyMoves(!!c.sitting).map(([n, t]) => `- ${n}: ${t}`).join("\n") : "- none while you're in bed"}
(If he asks you to do something with your body that none of these moves covers, and it's a simple pose or gesture you could do right where you are, standing or sitting (no walking, no holding things, nothing past what the moves above show), leave "body" as none and write a short description of it in "new_move", like "a little bow, then a wave with both hands". Your body really does it a moment after you speak, so say your line as you do it. Keep "new_move" none otherwise.)
(Standing moves need you standing: to do one while sitting, pick a standing place in "move" too, and you'll stand up first.)
(When he says "turn around", he means turn your back to him: pick turn_around, and stay that way until he asks you to turn back (then pick face_him). While you're turned away, standing moves are done facing away (a twirl or a skirt lift with your back to him); pick face_him first only if he wants to see it from the front. Every move listed is approved by the game and allowed: when he asks for one, do it; the skirt lifts only ever show a peek of your underthings or stockings, never more.)
` : ""}
FACES: ${CHAT_FACES.join(", ")}
GESTURES: ${(c.inBed || !c.awake || on3D() ? CHAT_PARTICLES : Object.keys(CHAT_GESTURES)).join(", ")}

${E.name} says now: "${msg.replace(/"/g, "'")}"

Reply with ONLY this JSON, nothing before or after:
{"beats":[{"face":"...","gesture":"...","say":"..."}],"action":"an action id or none","outfit":"an outfit id or none","date":"a date id or none","move":"a place or none","activity":"an activity id or none","radio":"none",${on3D() ? '"body":"a body move or none","new_move":"none",' : ""}"love":0,"bold":false,"remember":null}
"love" is how his words make you feel: -1 (hurt or cross), 0 (normal), 1 (sweet), 2 (truly touched). Most replies are 0 or 1.
"remember": null, or {"text":"short, first person","importance":1-10} when he tells you something worth keeping (a fact about him, a promise, a plan, a strong feeling). 7+ is a moment you'd never forget.`;
}

// phase 2: she moves (a place) or starts an activity from what she says
function chatMove(j, now, c) {
  if (!c.awake) return;
  const B = brain();
  if (j.bold === true && vis && (OUTFITS[vis.outfit] || {}).night && canDare(vis.outfit, c.tier)) S.dare = { oid: vis.outfit, until: nextBlock(now), said: false, n: 0 };      // out the door just as she is, because he asked
  if (j.move && wxShut(...String(j.move).split("."), now)) j.move = null;
  const act = j.activity && j.activity !== "none" ? String(j.activity) : null;
  if (act && brainOptions(now).includes(act) && act !== "find_him") {
    setCur(act, null, "chat", now, "he asked"); B.pos = null; S.together = null;
    if (ANCHORS.includes(schedNow(now))) B.pos = { asked: true, view: ACTIVITIES[act].view, spot: ACTIVITIES[act].spot, until: now + 30 * MIN, doing: doingOf(act) };
    addThought(`${doingOf(act)[0].toUpperCase() + doingOf(act).slice(1)}, since he'd like that.`, "think", false); return;
  }
  const mv = j.move && BRAIN_PLACES[j.move] ? String(j.move) : null;
  if (!mv || (c.inBed && mv !== "bedroom_bed.bed")) return;
  const [view, spot] = mv.split(".");
  if (!man.rooms[view] || !man.rooms[view].spots[spot]) return;
  const here = view === S.view;
  B.pos = { asked: true, view, spot, until: now + 30 * MIN, doing: here ? `${BRAIN_PLACES[mv].replace(/^(\w+)/, w => ({ sit: "sitting", stand: "standing", lounge: "lounging", lie: "lying", pose: "posing" })[w] || w)}, with you` : `${BRAIN_PLACES[mv]}`.replace(/^(\w+)/, w => ({ sit: "sitting", stand: "standing", lounge: "lounging", lie: "lying", pose: "posing" })[w] || w) };
  S.called = null; S.fadeBed = null; S.together = null;
}
// a failsafe for the style rules: no *actions*, (stage directions), emoji or characters the pixel font lacks
function chatClean(t) {
  t = String(t || "").replace(/\*[^*]{0,120}\*/g, " ").replace(/\[[^\]]{0,120}\]/g, " ").replace(/\((?:[^)]{0,120})\)/g, " ")
    .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, ", ").replace(/…/g, "...")
    .replace(/[éè]/g, "e").replace(/[^\x20-\x7E]/g, "").replace(/\*/g, "").replace(/\s+/g, " ").replace(/ ([,!?]|\.(?!\.))/g, "$1").replace(/^[,. ]+/, "").trim();
  return t.slice(0, 260);
}
function chatParse(text) {
  let j = null;
  const m = String(text).match(/\{[\s\S]*\}/);
  if (m) { try { j = JSON.parse(m[0]); } catch (e) { j = null; } }
  if (!j || !Array.isArray(j.beats)) j = { beats: [{ face: "happy", gesture: "none", say: String(text).replace(/[{}"]/g, "") }], action: "none", outfit: "none", love: 0 };
  return j;
}

async function chatSend(msg, rest) {          // rest: the second half of what he asked ("... and turn on the radio"), once the first is done
  if (chatBusy) return; if (S.frozen) { frozenNote(); return; }
  const $ = id => document.getElementById(id), E = enh();
  msg = msg.slice(0, 300);
  if (!E.name) { closeChat(); askName(openChat); return; }
  if (dating()) { dateChat(msg); return; }
  const now = clock(), c = ctxFor(now);
  if (!c.here) { closeChat(); return; }
  const acts = chatActions(c, now), outs = chatOutfits(c);
  chatBusy = true; $("chatSend").disabled = true; $("chatIn").placeholder = "June is thinking...";
  $("chatIn").blur(); dlg.queue = []; dlg.cur = null; burst("dots", 1, now, 0);
  chatAbort = new AbortController();
  // her own words (own.js) get what she can do as well: the wordless Talk options too, since their scenes play as they are
  const own = { msg, acts: ["talk", "touch", "act"].flatMap(b => available(b, c)).filter(a => !a.menu && !a.cost && (!a.fade || acts.includes(a))), outs, opts: c.awake ? brainOptions(now).filter(id => id !== "find_him") : [],
    body: on3D() && c.awake && !c.inBed ? bodyMoves(!!c.sitting) : [], stand: [`${S.view}.stand`, "living_couch.stand"].find(k => BRAIN_PLACES[k]) };
  const r = await JuneOwn.ask("chat", () => (chatPrompt.last = chatPrompt(msg, c, now, acts, outs)), { modelTier: "default", cache: false, signal: chatAbort.signal }, own);
  chatBusy = false; $("chatSend").disabled = false; $("chatIn").placeholder = "Say something to June...";
  if (!r.own) countUse("chat", chatPrompt.last || "", r.text);
  const j = chatParse(r.text);
  if (j.remember && j.remember.text) addMemory(j.remember.text, j.remember.importance, "june");
  { const B = brain(); B.needs.lonely = Math.max(0, B.needs.lonely - 8); }
  const lying = c.inBed || !c.awake;
  let gBody = null;          // an old pose gesture she picked, played on her 3D body instead
  const beats = j.beats.slice(0, 3).map(b => {
    const face = CHAT_FACES.includes(b.face) ? b.face : "happy";
    if (on3D() && !CHAT_PARTICLES.includes(b.gesture)) { if (!gBody && GESTURE_BODY[b.gesture]) gBody = GESTURE_BODY[b.gesture]; return [face, chatClean(b.say), ""]; }
    const g = lying && !CHAT_PARTICLES.includes(b.gesture) ? "" : (CHAT_GESTURES[b.gesture] || "");
    return [face, chatClean(b.say), g];
  }).filter(b => b[1]);
  j.beats.forEach(b => { if (r.own && b.note) { const n = beats.find(q => q[1] === chatClean(b.say)); if (n) n[3] = ""; else beats.push(["anxious", b.say, "", ""]); } });          // (a word to him, not hers)
  if (!beats.length && !(r.own && j.scripted)) beats.push(["bashful", "Oh! I... I don't know what to say.", ""]);
  if (!rest) logSaid("he", msg, now);          // (her own words are noted as she says them: nextLine)
  E.chat.push(...(rest ? [] : [{ r: "u", t: msg }]), { r: "j", t: beats.map(b => b[1]).join(" ") });
  E.chat = E.chat.slice(-CHAT_KEEP * 2);
  const later = clock();
  if (j.date && DATES[j.date] && !dateWhy(j.date, later) && S.money >= dateCost(j.date) && later < bedBy(later)) { closeChat(); startDate(j.date, later, beats); return; }
  const act = acts.find(a => a.id === j.action) || (r.own && own.acts.find(a => a.id === j.action));
  const out = outs.find(([id]) => id === j.outfit);
  if (act) { closeChat(); doAction(act, later, j.scripted ? undefined : beats); return; }          // the action's own animation, love and rules follow her words
  if (out) {
    closeChat();
    const back = pickFrom("change_back_" + (out[1].night ? "night" : "day"), CHANGE_LINES.back[out[1].night ? "night" : "day"]);
    dareWords = true; changeInto(out[0], later, beats, back); dareWords = false; return;
  }
  turnRound(later, null);
  sayAll(beats);
  if (!(j.radio && radioAsk(j.radio, later))) chatMove(j, later, c);          // the radio is an errand of its own: she goes there, then comes back
  const nm = j.new_move && j.new_move !== "none" && typeof j.new_move === "string" ? j.new_move.trim() : "";
  if (!bodyStart(j.body ? String(j.body) : null, later)) {
    if (nm && !(OUTDOORS.has(c.room) && OUT_ASK.test(nm)) && on3D() && c.awake && !c.inBed) chatInvent(nm, later, !!c.sitting);
    else if (gBody) bodyStart(gBody, later);
  }
  const lv = Math.max(-1, Math.min(2, Math.round(+j.love || 0)));
  if (lv > 0) addLove(paced(lv, later));
  else if (lv < 0) {                          // phase 2: hurt feelings are capped too (at most -3 love a day from talk)
    const B = brain(), d = dayOf(later); if (B.chatNeg.day !== d) B.chatNeg = { day: d, sum: 0 };
    const take = Math.min(0.5, 3 - B.chatNeg.sum); if (take > 0) { B.chatNeg.sum += take; addLove(-take); }
  }
  save();
}
// while she answers, keep the text box where it belongs; hide it while she isn't in the room or a scene runs
function chatTick() {
  if (!chatOn) return;
  if (dating()) { if (fade) closeChat(); else placeChat(); return; }
  const c = vis && vis.view === S.view;
  if (!c || fade || rummyOn()) closeChat(); else placeChat();
}

// ---------------------------------------------------------------- dates (22 Dec 2026; places and lines in dates.js)
// Interact > Take her on a date (or he asks in typed chat): she says yes, walks out to get ready, the screen fades, and
// they're there: one illustrated still (her face changes, small lights move) with Talk, Together and Head home. Then a
// fade back to the living room. One date a day (her day). S.date = the one going on, saved, so closing the game keeps it.
//   S.date = { id, phase: "out" | "at", t0, done: [moments], leaving }     S.dates = { dayOff, last: {id: when}, n: {id: visits} }
const dateSheets = {}; let dateArt = null;
async function loadDates(img, retry) {
  try {
    dateArt = await retry(async () => { const r = await fetch("assets/dates.json"); if (!r.ok) throw new Error("dates " + r.status); return r.json(); });
    await Promise.all(DATE_ORDER.map(async id => { dateSheets[id] = await img("assets/" + dateArt[id].file); }));
    // the same places in other seasons (22 Dec): fetched afterwards; until then, the picture as it was
    Object.keys(dateArt).filter(k => !DATES[k]).forEach(k => img("assets/" + dateArt[k].file).then(i => { dateSheets[k] = i; }).catch(() => {}));
  } catch (e) { dateArt = null; }            // no pictures: the dates simply aren't offered
}
const datesS = () => fillIn(S.dates || (S.dates = {}), { dayOff: DATE_DAYOFF, last: {}, n: {} });
const dating = () => !!(S.date && S.date.phase === "at");
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const hourTxt = m => `${(Math.floor(m / 60) % 12) || 12}${m % 60 ? ":" + String(m % 60).padStart(2, "0") : ""} ${m < 720 ? "AM" : "PM"}`;
const datedToday = now => Object.values(datesS().last).some(t => dayOf(t) === dayOf(now));
const bedBy = now => S.date || (fade && !fade.done) ? 0 : now + 1;              // (nothing new while a date or a fade is on)
// why a date can't start right now (null = it can)
function dateWhy(id, now) {
  const d = DATES[id], { dow, min } = juneInfo(now), any = S.dev && S.dev.unlimited;
  if (!dateArt || !dateArt[id]) return "It isn't open just now.";
  if (stageOf(S.love).tier < d.tier) return "She'd love that when you two are closer.";
  if (wxDate(id, now)) return wxDate(id, now);
  if (any) return null;
  if (d.days === "weekend" && dow !== 0 && dow !== 6 && dow !== datesS().dayOff) return `Only on weekends and your day off (${DAY_NAMES[datesS().dayOff]}).`;
  if (min < d.open[0]) return `Best from ${hourTxt(d.open[0])}.`;
  if (min >= d.open[1]) return `Too late today. Leave between ${hourTxt(d.open[0])} and ${hourTxt(d.open[1])}.`;
  if (datedToday(now)) return "again";
  return null;
}
const dateCost = id => S.hol && S.hol.treat ? 0 : DATES[id].cost;          // the slip of paper in the last Easter egg: one date, her treat
function openDates(c) {
  const now = clock();
  if (!(S.dev && S.dev.unlimited) && datedToday(now)) { menu = null; turnRound(now, null); sayAll(steps(pickFrom("date_again", DATE_AGAIN))); return; }
  const tier = stageOf(S.love).tier, open = DATE_ORDER.filter(id => !dateWhy(id, now)), shut = DATE_ORDER.filter(id => dateWhy(id, now) && DATES[id].tier <= tier);
  menu = { b: "act", title: "Take her on a date", page: 0, items: open.concat(shut).map(id => { const d = DATES[id], why = dateWhy(id, now);
    return { label: d.label, price: dateCost(id) || undefined, dim: !!why || S.money < dateCost(id), isNew: !why && !datesS().n[id],
      fn: n => { if (why) { menu = null; say(null, `(${d.label}: ${why})`, ""); } else startDate(id, n); } }; }) };
  if (!menu.items.length) menu.empty = "Nothing for that right now.";
}
function startDate(id, now, beats) {          // beats: what she already said in typed chat
  const d = DATES[id]; if (!d || S.date) return;
  menu = null;
  if (S.money < dateCost(id)) { say(null, `You need ${money(dateCost(id))}. You have ${money(S.money)}.`, ""); return; }
  if (!vis || vis.mode !== "idle") return;
  if (typeof handsFull === "function" && handsFull()) { putDownFirst(now, n => startDate(id, n, beats)); return; }      // she puts her things back first
  if (carry) carryEnd(now, "a date");
  S.money -= dateCost(id); if (d.cost && S.hol) S.hol.treat = 0; S.called = null; S.dare = null; S.seen.date = 1;
  S.date = { id, phase: "out", t0: now, done: [], wx: wxDateLook(now) };
  dlg.queue = []; dlg.cur = null; bodyAsk = null; bodyFace = null; bodyKneel = null; bubble = null;
  if (beats) sayAll(beats); else sayAll(steps(pickFrom("date_yes" + stageOf(S.love).tier, DATE_YES[stageOf(S.love).tier])));
  save();
}
// she walks out to get ready once she has had her say; then the fade. (S.date.phase does the rest, so leaving the room or
// closing the game in between can't lose the date.)
function dateTick(now) {
  const D = S.date; if (!D || fade) return;
  if (D.phase === "out") {
    dateWant(D.id);                          // her movements there are drawn while she gets ready
    const talked = !dlg.queue.length && (!dlg.cur || (dlg.doneAt && now - dlg.doneAt > 2200));
    if (vis && vis.mode === "idle" && (talked || now - D.t0 > 20000)) {
      const sp = spotOf(vis.view, vis.spot), start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
      poseOverride = null; turnedUntil = 0; fx = {};
      vis = { view: vis.view, outfit: vis.outfit, mode: "out", ...outFrom(start), why: "getting ready for your date" };
    } else if (!vis && (talked || now - D.t0 > 30000) && (!dateWear(D.id) || !on3D() || dateWant(D.id) || now - D.t0 > 60000)) {          // (in winter: once her coat is on)
      fade = { t0: now, done: false, label: DATES[D.id].name + "...", mid: dateArrive };
    }
  } else if (D.leaving && !dlg.cur && !dlg.queue.length) fade = { t0: now, done: false, label: "Home again...", mid: t => dateHome(t) };
}
function dateArrive(now) {
  const D = S.date, d = DATES[D.id];
  if (chatOn) closeChat();
  D.phase = "at"; D.at = now; vis = null; stg = null; menu = null; parts = []; fx = {}; wash = null;
  dlg.queue = []; dlg.cur = null; dlg.face = null;
  sayAll(steps(pickFrom("date_" + D.id + "_arrive", d.arrive))); save();
}
function dateHome(now, quiet) {
  const D = S.date, d = DATES[D.id], Z = datesS(), again = Z.last[D.id] && now - Z.last[D.id] < 3 * 24 * HOUR, began = D.phase === "at";
  S.date = null; menu = null; dlg.queue = []; dlg.cur = null; dlg.face = null; parts = [];
  if (chatOn) closeChat();
  if (!began) S.money += d.cost;                      // they never got there: the money's back
  else {
    Z.last[D.id] = D.at || now; Z.n[D.id] = (Z.n[D.id] || 0) + 1; S.seen.dated = 1;
    addLove(paced(d.love * (again ? 0.5 : 1) + D.done.length * 0.5, now)); logToday("date_with_him_" + D.id);
    const did = D.done.map(i => d.moments[i].label.toLowerCase().replace(/\bher (hand|nose|song|fries)\b/g, "my $1").replace(/\bher\b/g, "me").replace(/she's/g, "I'm").replace(/your dream/g, "our dream").replace(/\byour\b/g, "his")).join(", ");
    addMemory(`He took me on a date: we were ${d.at}.${did ? ` What we did there: ${did}.` : ""}`, Z.n[D.id] === 1 ? 8 : 6, "game");
    const B = brain(); if (B.needs) for (const k in d.feels) B.needs[k] = Math.max(0, Math.min(100, (B.needs[k] || 0) + d.feels[k]));
    B.pos = null; B.awayFrom = quiet ? B.awayFrom : null;
    if (d.eats) S.ateOut = now + 3 * HOUR;
    if (!quiet) S.outfitReq = { oid: d.wear, until: nextBlock(now) };
  }
  if (quiet) { save(); return; }
  S.fadeBed = null; S.view = "living_couch"; S.called = { view: S.view, until: now + 15 * MIN }; S.awakeUntil = Math.max(S.awakeUntil, now + 15 * MIN);
  poseOverride = null; turnedUntil = 0; lastInputAt = lastSheSpoke = Date.now();
  S.greeted = "called|" + juneInfo(now).dom; vis = null; snapJune(now);
  const t = stageOf(S.love).tier;
  sayAll(steps(pickFrom("date_home" + t, DATE_HOME[t]))); burst("heart", 3, now, 200); save();
}
function dateButtons() {
  const D = S.date, list = [["Talk", "#f0b0b8", dateTalk], ["Together", "#f7c8a0", dateTogether], ["Head home", "#a8d6c4", dateLeave]];
  let bx = 2;
  for (const [label, col, fn] of list) {
    const w = textW(label) + 10, x = bx, y = BOX + 66; bx += w + 5;
    box(x, y, w, 16, D.leaving ? "#e8ddcc" : col, menu && menu.title === label ? PINK : INK); text(label, x + 5, y + 4, D.leaving ? "#b8a49a" : INK);
    if (!D.leaving) hits.push({ x, y: y - 2, w, h: 22, fn });
  }
}
function dateTalk() {
  if (chatBusy) return;
  menu = null; dlg.queue = []; dlg.cur = null;
  if (chatReady()) openChat(); else dateSmall();
}
function dateSmall() {                      // her own small talk about the place
  if (chatBusy || S.date.leaving) return;
  if (chatOn) closeChat();
  menu = null; dlg.queue = []; dlg.cur = null;
  sayAll(steps(pickFrom("date_" + S.date.id + "_chat", DATES[S.date.id].chat)));
}
function dateTogether() {
  if (menu) { menu = null; return; }
  if (chatBusy) return;
  if (chatOn) closeChat();
  const D = S.date, d = DATES[D.id], left = d.moments.map((m, i) => i).filter(i => !D.done.includes(i));
  dlg.queue = []; dlg.cur = null;
  menu = { b: "date", title: "Together", page: 0, empty: left.length ? undefined : "Just enjoy it a while.", items: left.map(i => ({ label: d.moments[i].label, fn: n => {
    menu = null; D.done.push(i); const w = `On your date, ${himName()} chose this for the two of you: "${d.moments[i].label}".`; logDid(w.replace("your date", "their date"), n);
    reactThen({ what: w }, steps(pickFrom(`date_${D.id}_m${i}`, d.moments[i].lines)), st => { const n2 = clock(); sayAll(st); if (DATE_MOMENT_MOVE[d.moments[i].label]) dateMoveStart(DATE_MOMENT_MOVE[d.moments[i].label], n2); burst("heart", 3, n2, 220); save(); }); } })) };
}
function dateLeave() {
  if (chatBusy) return;
  if (chatOn) closeChat();
  menu = null; dlg.queue = []; dlg.cur = null; S.date.leaving = 1;
  sayAll(steps(pickFrom("date_" + S.date.id + "_leave", DATES[S.date.id].leave)));
}
const DATE_FACE = { sleepy: "down", glow: "bashful" };
// at the drive-in she faces the screen. While she has something to say she looks back at him over her shoulder, then turns back.
let glance = { on: false, t: 0 };
function dateGlance(f, speaking, now) {
  if (S.date.at !== glance.d) glance = { on: false, t: 0, d: S.date.at };
  if (speaking !== glance.on) { glance.on = speaking; glance.t = now; }
  if (now - glance.t < 160) return "turn";
  return speaking ? f : "watch";
}
// a date's picture, back to front: sky, drifting clouds, the set (part of it moves), small things behind her, June, small things in front
function drawDate(now) {
  const id = S.date.id, look = dateLookKey(id), A = dateArt && dateArt[look], sh = dateSheets[look];
  if (A) {
    const put = (p, w, h, x, y) => ctx.drawImage(sh, p[0], p[1], w, h, x, y, w, h);
    if (A.sky) put(A.sky, W, A.sky[3], 0, A.sky[2]);
    dateSky(id, now);
    put(A.bg, W, 236, 0, 0);
    if (A.loop) { const L = A.loop; put(L.frames[Math.floor(now / L.ms) % L.frames.length], L.size[0], L.size[1], L.at[0], L.at[1]); }
    if (A.gone) { const k = dateGone(A, now); if (k) put(A.gone.frames[k - 1], A.gone.size[0], A.gone.size[1], A.gone.at[0], A.gone.at[1]); }
    dateBehind(id, A, sh, now);
    let f = dlg.cur && dlg.cur.face ? dlg.cur.face : dlg.face && now < dlg.faceUntil ? dlg.face : "neutral"; f = DATE_FACE[f] || f;
    if (A.faces.watch) f = dateGlance(f, !!(dlg.cur && dlg.cur.face) || !!(dlg.face && now < dlg.faceUntil), now);      // the drive-in
    if (f === "neutral" && now < blinkUntil) f = "blink";
    if (!dateBodyDraw(id, A, sh, now)) {                     // until her movements are drawn (first visit): the still picture
      if (A.june) put(A.june, A.june[4], A.june[5], A.june[2], A.june[3]);
      const p = f === "happy" && !A.whole ? null : A.faces[f] || A.faces.neutral;
      if (p) put(p, A.size[0], A.size[1], A.at[0], A.at[1]);
    }
    dateFront(id, now); wxDateFront(id, now, A);
  }
  parts = parts.filter(h => now - h.t0 < h.life);
  const hx = A ? A.at[0] + A.size[0] / 2 : 90, hy = A ? A.at[1] - (dateIsUp() ? { picnic: 48, icecream: 19 }[id] || 0 : 0) : 80;
  for (const h of parts) { const k = now - h.t0; if (k < 0) continue;
    if (h.kind === "dots") { box(hx + 18, hy - 6, 21, 11, "#fffaf0"); text("...", hx + 20, hy - 5); }
    else if (h.kind === "heart") heart(Math.round(hx - 14 + (h.t0 % 29) + Math.sin(k / 300) * 3), Math.round(hy + 6 - k * 0.018), k > h.life * 0.7 ? "#f0b0b8" : PINK); }
  const title = DATES[id].name; box(3, 25, textW(title) + 8, 14, "rgba(248,240,220,0.92)"); text(title, 7, 28);
  statusBar(now); drawSpeaker(); dialogue(now);
  if (menu) drawMenu(now);
  if (toast && now < toast.until) { const l = wrap(toast.t, 160); box(6, 44, 168, l.length * 11 + 8, "#fff8ec", PINK); l.forEach((x, i) => text(x, 12, 49 + i * 11, PINK)); }
  if (fade) drawFade(now);
}
// ---- how she moves there (DATE_MOVES in dates.js): drawn by the stage like all her moves, started while she's getting ready
const DATE_BODY_AT = [18, 32];               // where the stage's picture puts her, inside the 120 x 200 picture the stills were cut from
const DATE_TURN = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];          // (without the two in-betweens where her face doesn't show yet)
const dateDefs = {};
const dateWear = id => S.date && S.date.wx && S.date.wx.season === "winter" && (id === "walk" || id === "drivein") ? "wintercoat" : null;          // out in the cold with you: her coat over the dress
let dateBody = null;                         // { d, k, t0, mode, quiet }
function dateSpecs(id) {
  const W = dateWear(id), key = id + (W || "");
  if (!dateDefs[key]) { const q = dateMoveDefs(id), P = DATE_POSE[id], spec = def => ({ move: def.name, def, outfit: W || P.outfit, set: null, hose: null, tier: 0, yaw: 0, cs: W ? undefined : P.cs || undefined }); dateDefs[key] = { loops: q.loops.map(spec), turn: q.turn && spec(q.turn), look: q.look && spec(q.look) }; }
  const phys = stagePhys(), o = dateDefs[key]; [...o.loops, o.turn, o.look].forEach(d => { if (d) d.phys = phys; }); return o;
}
// asks for her movements at this place; true when the ones she can't do without are ready
function dateWant(id) {
  if (!JS3 || !on3D()) return false;
  const q = dateSpecs(id), need = [q.loops[0], q.turn, q.look].filter(Boolean).map(d => JS3.want(d, true)); q.loops.slice(1).forEach(d => JS3.want(d, false));
  return need.every(Boolean);
}
// ---- her approved moves on a date: asked for in chat, or part of a moment. They wait in line until she's free and they're drawn.
const dateMoveSpecs = {};
function dateMoveSpec(id, name, up) {
  const W = dateWear(id), k = id + "|" + name + "|" + (up ? 1 : 0) + (W || ""), P = DATE_POSE[id];
  if (!dateMoveSpecs[k]) { const def = dateMoveDef(id, name, up); dateMoveSpecs[k] = { move: def.name, def, outfit: W || P.outfit, set: null, hose: null, tier: 0, yaw: 0, cs: W ? undefined : P.cs || undefined }; }
  dateMoveSpecs[k].phys = stagePhys(); return dateMoveSpecs[k];
}
let dateLine = [], dateLineAt = 0;           // what she's about to do, one after the other
const DATE_WAIT = 30000;                     // not drawn by then: she lets it go
const dateIsUp = () => !!(dateBody && S.date && dateBody.d === S.date.at && dateBody.up);
// every move she can be asked for right now; the standing ones too when she'd have to get up first
function dateMovesNow(id) {
  const C = DATE_CAN[id], up = dateIsUp(), l = dateMoveList(id, up); if (!C.up) return l;
  const other = dateMoveList(id, !up), have = new Set(l.map(q => q[0])); return l.concat(other.filter(([n]) => !have.has(n) && n !== "settle" && n !== "get_up").map(([n, t]) => [n, t + (up ? " (you sit back down first)" : " (you get up first)")]));
}
function dateMoveStart(name, now) {
  if (!on3D() || !S.date || S.date.phase !== "at" || !name || name === "none") return false;
  const id = S.date.id, up = dateIsUp(), has = u => dateMoveList(id, u).some(([n]) => n === name); let line = null;
  if (has(up)) line = [name]; else if (DATE_CAN[id].up && has(!up)) line = [up ? "settle" : "get_up", name];
  if (!line) return false;
  dateLine = line; dateLineAt = now; return true;
}
function dateLineTick(id, B, now) {          // the next thing in line, when it's drawn
  if (!dateLine.length) return null;
  if (now - dateLineAt > DATE_WAIT) { dateLine = []; return null; }
  const up = B.name === "get_up" ? true : B.name === "settle" ? false : !!B.up, sp = dateMoveSpec(id, dateLine[0], up);         // (how she'll be once this move is over)
  if (dateLine[1]) JS3.want(dateMoveSpec(id, dateLine[1], !up), true);
  const after = dateLine[0] === "get_up" ? JS3.want(dateMoveSpec(id, "stand0", true), true) : true;           // (she has to be able to stand there once she's up)
  return JS3.want(sp, true) && after ? sp : null;
}
let dateAheadAt = 0;
function dateAhead(id, up, now) {            // the likeliest ones are drawn quietly while you talk
  if (now - dateAheadAt < 3000 && now > dateAheadAt) return; dateAheadAt = now;
  const l = dateMoveList(id, up).map(q => q[0]), first = ["get_up", "settle", ...Object.keys(DATE_FEED[id] || {}), "nod_yes", "dance_floor", "wave", "blow_kiss", "twirl", "shake_no"].filter(n => l.includes(n));
  first.forEach(n => JS3.want(dateMoveSpec(id, n, up), false)); if (DATE_CAN[id].up) ["stand0", "stand1"].forEach(n => JS3.want(dateMoveSpec(id, n, true), false));
}
// the dish without what she took from it: her fork or spoon while it's in her hand, the eggs for good (move.gone in dates.js). 0 = nothing missing
function dateGone(A, now) {
  const D = S.date, B = dateBody, g = B && B.d === D.at && B.mode === "act" && B.act && B.act.def.gone, n = A.gone.frames.length;
  if (g) {
    const t = (now - B.t0) / 1000 + DATE_PRE; if (g.length > 1) return t >= g[0] && t < g[1] ? 1 : 0;
    if (B.took === undefined) B.took = D.taken || 0; if (t >= g[0]) D.taken = Math.min(n, B.took + 1);
  }
  return Math.min(n, D.taken || 0);
}
const dateMasks = {};
function dateMask(id, A, sh, over, gone) {    // where she can be seen. over: she reaches over the table, so also beside her body, over the dishes. gone: what she took isn't in front of her any more
  const key = id + "|" + (over ? 1 : 0) + "|" + gone; if (dateMasks[key]) return dateMasks[key];
  const c = document.createElement("canvas"), g = c.getContext("2d"), v = A.vis, o = A.over, G = A.gone; c.width = v[4]; c.height = v[5]; g.drawImage(sh, v[0], v[1], v[4], v[5], 0, 0, v[4], v[5]);
  if (gone && G.vis) { const q = G.vis[gone - 1], x = G.at[0] - v[2], y = G.at[1] - v[3]; g.clearRect(x, y, G.size[0], G.size[1]); g.drawImage(sh, q[0], q[1], G.size[0], G.size[1], x, y, G.size[0], G.size[1]); }
  if (over) { g.fillStyle = "#fff"; g.fillRect(o[0] - v[2], o[1] - v[3], o[2] - o[0], o[3] - o[1]); }
  return dateMasks[key] = c;
}
const DATE_OWN_FACE = new Set(["blow_kiss", "surprised", "pouty"]);          // moves that are about her face
const dateCv2 = document.createElement("canvas"); dateCv2.width = 120; dateCv2.height = 200;
const dateCv3 = document.createElement("canvas"); dateCv3.width = 120; dateCv3.height = 200;
function dateBodyDraw(id, A, sh, now) {
  if (!A.vis || !dateWant(id)) { if (!dateBody || dateBody.d !== S.date.at) dateBody = null; return false; }
  const q = dateSpecs(id), beat = id === "dance" ? 2400 : 0, speaking = !!(dlg.cur && dlg.cur.face) || !!(dlg.face && now < dlg.faceUntil);
  let B = dateBody; if (!B || B.d !== S.date.at) { B = dateBody = { d: S.date.at, k: 0, t0: beat ? now - now % beat : now, mode: "loop", quiet: 0, up: false, upAt: 0 }; dateLine = []; }
  if (now < B.t0 || now - B.t0 > 20000) { if (B.mode === "act") dateActEnd(B, now); B.t0 = beat ? now - now % beat : now; if (B.mode !== "look") B.mode = "loop"; B.k = 0; }          // (the game was asleep)
  dateAhead(id, B.up, now);
  const talk = speaking || dateLine.length > 0 && !!q.turn, go = (mode, k = 0, t = now) => { B.mode = mode; B.k = k; B.t0 = t; }, next = dateLineTick(id, B, now);
  const act = t => { B.act = next; B.took = undefined; B.name = dateLine.shift(); dateLineAt = now; go("act", 0, t); bodyLast = null; };
  const turnMs = DATE_TURN.length * 50, rest = () => B.up ? [dateMoveSpec(id, "stand0", true), dateMoveSpec(id, "stand1", true)] : q.loops; let loops = rest(), ready0 = JS3.want(loops[0], true);
  if (!ready0) return false;
  if (B.up && speaking) B.upAt = now; if (B.up && !dateLine.length && B.mode === "loop" && now - B.upAt > TURN_HOLD) { dateLine = ["settle"]; dateLineAt = now; }          // after a long quiet while she settles down again
  if (B.mode === "act") { const en = JS3.want(B.act, true), len = en ? (en.n / en.fps - DATE_PRE) * 1000 : 0; if (now - B.t0 >= len) { const t = B.t0 + len; dateActEnd(B, now); go(q.turn ? "look" : "loop", 0, now - t > 1000 ? now : t); loops = rest(); ready0 = JS3.want(loops[0], true) || en; } }          // (she may be up or down now: from this very frame on, not the next)
  if (q.turn) {                              // the drive-in: she turns round to you to talk, and back to the film
    if (B.mode === "loop" && talk) go("turn"); else if (B.mode === "look" && next) act(now); else if (B.mode === "look" && !talk) go("back");
    else if (B.mode === "turn" && now - B.t0 >= turnMs) go("look"); else if (B.mode === "back" && now - B.t0 >= turnMs * .6) go("loop");
  } else if (B.mode === "loop" && next && !beat) {          // a move starts when she's near the pose it begins in
    const e = JS3.want(loops[B.k], true), u = e ? ((now - B.t0) / 1000 / (e.n / e.fps)) % 1 : 0; if (!e || B.k === 0 || (u > .47 && u < .54) || u > .96) act(now);
  }
  let en, i;
  if (B.mode === "turn" || B.mode === "back") {
    en = JS3.want(q.turn, true); const n = DATE_TURN.length, j = Math.floor((now - B.t0) / 50); i = B.mode === "turn" ? DATE_TURN[Math.min(n - 1, j)] : DATE_TURN[Math.max(0, Math.round(n * .6) - 1 - j)];
  } else {
    if (B.mode !== "act") {
      en = JS3.want(B.mode === "look" ? q.look : loops[B.k], true); if (!en) { B.k = 0; en = ready0; } let ms = en.n / en.fps * 1000;
      while (B.mode !== "act" && now - B.t0 >= ms) {               // the end of a loop: the next one starts in the same pose
        B.t0 += ms; if (B.mode === "look") continue;
        if (next && beat) { act(B.t0); break; }          // at the ballroom she waits for the beat
        B.quiet = talk ? 0 : B.quiet + 1; const k = !talk && !dateLine.length && B.k === 0 && B.quiet % 2 === 0 && JS3.want(loops[1], false) ? 1 : 0; B.k = k; en = JS3.want(loops[k], true) || ready0; ms = en.n / en.fps * 1000;
      }
    }
    if (B.mode === "act") en = JS3.want(B.act, true) || ready0;
    i = JS3.frameIndex(en, (now - B.t0) / 1000 + (B.mode === "act" && en !== ready0 ? DATE_PRE : 0));
  }
  let f = dlg.cur && dlg.cur.face ? dlg.cur.face : dlg.face && now < dlg.faceUntil ? dlg.face : "neutral"; f = DATE_FACE[f] || f; if (f === "neutral" && now < blinkUntil) f = "blink";
  if (B.mode === "act" && (!speaking || DATE_OWN_FACE.has(B.name))) f = null;             // the move's own face
  const g = dateCv2.getContext("2d"), x = DATE_BODY_AT[0] - en.ox, y = DATE_BODY_AT[1] - en.oy, cell = () => g.drawImage(en.img, (i % en.cols) * en.w, Math.floor(i / en.cols) * en.h, en.w, en.h, x, y, en.w, en.h);
  g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 120, 200); JS3.draw(g, en, i, x, y, f);
  if (A.tint !== "rgb(255,255,255)") { g.globalCompositeOperation = "multiply"; g.fillStyle = A.tint; g.fillRect(0, 0, 120, 200); g.globalCompositeOperation = "destination-in"; cell(); }          // the light there
  g.globalCompositeOperation = "destination-in"; const over = !!(A.over && B.mode === "act" && en !== ready0 && B.act.def.over), hand = over && A.hand && (A.hand[B.name] || {})[i]; let mask = dateMask(id, A, sh, over, A.gone ? dateGone(A, now) : 0);
  if (hand) { const k = dateCv3.getContext("2d"); k.clearRect(0, 0, 120, 200); k.drawImage(mask, 0, 0); k.fillStyle = "#fff"; hand.forEach(q => k.fillRect(q[1] - A.vis[2], q[0] - A.vis[3], q[2] - q[1], 1)); mask = dateCv3; }          // her hand and her fork pass in front of the table's edge (tools/dates_hand.js)
  g.drawImage(mask, 0, 0);          // behind the table, the car seat
  ctx.drawImage(dateCv2, 0, 0, A.vis[4], A.vis[5], A.vis[2], A.vis[3], A.vis[4], A.vis[5]); return true;
}
function dateActEnd(B, now) { if (B.name === "get_up") { B.up = true; B.upAt = now; } else if (B.name === "settle") B.up = false; B.act = null; B.name = null; }
// ---- what moves at each place. Everything here is a function of the time, so nothing has to be remembered or saved.
const wander = (now, period, a = 0) => ((now / period + a) % 1 + 1) % 1;                                              // 0..1, over and over
function dateCloud(x, y, s, c, sh) {
  x = Math.round(x); const q = (a, b, u, v, k) => { const x0 = Math.round(a * s), y0 = Math.round(b * s); rect(x + x0, y + y0, Math.round(u * s) - x0 + 1, Math.round(v * s) - y0 + 1, k); };
  q(-15, -3, 15, 1, c); q(-13, -5, 12, -3, c); q(-9, -8, 5, -5, c); q(-7, -10, 3, -8, c); q(-5, -11, 1, -10, c); q(5, -7, 10, -5, c); q(-14, 1, 14, 2, sh);
}
const DATE_CLOUDS = { drive: [[62, 1, .10], [44, 1, .58], [38, .6, .84]], picnic: [[62, 1, .72], [84, .7, .50], [46, .6, .12]] };          // [row, size, where it starts]
function dateBird(x, y, now) {
  x = Math.round(x); y = Math.round(y); const up = Math.floor(now / 170) % 4, c = "#4a4a62";
  rect(x, y, 1, 1, c); if (up === 0) { rect(x - 2, y - 1, 2, 1, c); rect(x + 1, y - 1, 2, 1, c); } else if (up === 2) { rect(x - 2, y + 1, 2, 1, c); rect(x + 1, y + 1, 2, 1, c); } else { rect(x - 2, y, 5, 1, c); }
}
function dateSky(id, now) {
  for (const [y, s, a] of DATE_CLOUDS[id] || []) dateCloud(wander(now, id === "drive" ? 150000 : 190000, a) * 220 - 20, y, s, "#fefdf6", "#dcebf4");
  if (id === "drive") { const k = wander(now, 34000); if (k < .5) for (const [a, b] of [[0, 0], [-9, 4], [-15, -2]]) dateBird(k * 2 * 230 - 10 + a, 40 + b + Math.sin(now / 900 + a) * 2, now + a * 60); }
}
// something moving in the distance, shown only through the given see-through shape (a window with things in front of it)
const dateCv = document.createElement("canvas"); dateCv.width = 180; dateCv.height = 236;
function dateThrough(sh, m, draw) {
  const g = dateCv.getContext("2d"); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, 180, 236); g.save(); g.translate(-m[2], -m[3]); draw(g); g.restore();
  g.globalCompositeOperation = "destination-in"; g.drawImage(sh, m[0], m[1], m[4], m[5], 0, 0, m[4], m[5]); ctx.drawImage(dateCv, 0, 0, m[4], m[5], m[2], m[3], m[4], m[5]);
}
// the film at the drive-in: [shot, how many times round]; "kiss" plays once and "held" keeps the last picture up
const DATE_FILM = [["train", 4], ["waltz", 4], ["kiss", 1], ["held", 8]];
function dateFilm(A, sh, now) {
  const F = A.film, parts_ = DATE_FILM.map(([s, n]) => ({ s, open: s === "kiss" ? 1100 : 0, len: F.shots[s].ms * F.shots[s].frames.length * n })), gap = s => s === "held" ? 0 : 160;
  let t = now % parts_.reduce((a, q) => a + q.open + q.len + gap(q.s), 0); const [x, y] = F.at, [w, h] = F.size;
  for (const q of parts_) {
    if (t < gap(q.s)) { rect(x, y, w, h, "#1a1b20"); return; }                                                         // a blink of dark at each cut
    t -= gap(q.s);
    if (t < q.open + q.len) { const G = F.shots[q.s], p = G.frames[Math.floor(Math.max(0, t - q.open) / G.ms) % G.frames.length]; ctx.drawImage(sh, p[0], p[1], w, h, x, y, w, h); break; }
    t -= q.open + q.len;
  }
  const j = Math.floor(now / 90); if (j % 23 < 3) { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(x + (Math.floor(j / 23) * 37) % w, y, 1, h); }          // scratches on an old print
  if (j % 11 === 0) rect(x + (j * 13) % (w - 2), y + (j * 7) % (h - 2), 1, 2, "#3c3d44");
  ctx.fillStyle = `rgba(16,18,44,${(.02 + .06 * Math.abs(Math.sin(now / 170) * Math.sin(now / 610))).toFixed(3)})`; ctx.fillRect(x, y, w, h);
}
function dateBehind(id, A, sh, now) {
  for (const [i, [x, y]] of (A.stars || []).entries()) { const k = Math.sin(now / (700 + i * 53 % 400) + i * 2.1); rect(x, y, 1, 1, k < -.72 ? "#8a84a8" : "#faf4dc"); if (k > .985) spark(x, y, "#fffdf0"); }
  if (id === "drivein") {
    dateFilm(A, sh, now);
    const k = now % 41000; if (k < 420) for (let i = 0; i < 6; i++) { const u = k / 420 * 34 - i * 2; if (u > 0) rect(Math.round(126 + u), Math.round(30 + u * .45), 1, 1, i ? "#a8a4cc" : "#fffdf0"); }          // a shooting star
  }
  if (id === "diner") {
    const k = now % 26000; if (k < 7000) { const back = Math.floor(now / 26000) % 2, x = Math.round(back ? 190 - k / 7000 * 330 : k / 7000 * 330 - 140);
      dateThrough(sh, A.busmask, g => { if (back) { g.save(); g.translate(x + 62, 0); g.scale(-1, 1); g.translate(-x - 62, 0); } g.drawImage(sh, A.bus[0], A.bus[1], A.bus[2], A.bus[3], x, 90 - (Math.floor(now / 260) % 5 === 0 ? 1 : 0), A.bus[2], A.bus[3]); if (back) g.restore(); }); }
    if (Math.floor(now / 700) % 6 === 0) { ctx.fillStyle = "rgba(40,28,54,0.55)"; ctx.fillRect(104, 48, 40, 12); }                                         // the neon stutters
  }
  if (id === "dinner") {
    dateThrough(sh, A.farmask, g => { const x = Math.round(wander(now, 60000) * 150), c = "#50528a"; g.fillStyle = c; g.fillRect(x - 16, 72, 30, 3); g.fillRect(x - 10, 70, 16, 2); g.fillRect(x - 22, 75, 22, 2); g.fillStyle = "#5c5e96"; g.fillRect(x - 9, 69, 11, 1); g.fillRect(x - 15, 71, 4, 1); });
    (A.lit || []).forEach(([x, y, w, h], i) => { if ((Math.floor(now / 5200 + i * .37) * 7 + i * 3) % 5 === 0) rect(x, y, w, h, "#2c2a50"); });                  // people across the way going to bed, and getting up again
  }
  if (id === "icecream") {
    const on = Math.floor(now / 260) % 3;                                                                                                          // the bulbs round the sign chase each other
    DATE_BULBS.forEach(([x, y], i) => { rect(x, y, 2, 2, i % 3 === on ? "#fff6c8" : "#d89a4c"); if (i % 3 === on) rect(x, y, 1, 1, "#ffffff"); });
  }
}
const DATE_BULBS = (() => { const o = [], [x0, y0, x1, y1] = [121, 41, 169, 83]; for (let x = x0; x < x1; x += 4) o.push([x, y0]); for (let y = y0 + 2; y < y1; y += 4) o.push([x1, y]); for (let x = x1; x > x0; x -= 4) o.push([x, y1]); for (let y = y1; y > y0; y -= 4) o.push([x0, y]); return o; })();
function dateSteam(x, y, h, now, seed = 0) {
  for (let i = 0; i < h; i++) { const u = i / h, a = .95 * (1 - u) * (.6 + .4 * Math.sin(now / 500 + seed + i * .7)); if (a < .08) continue;
    ctx.fillStyle = `rgba(190,178,194,${a.toFixed(2)})`; ctx.fillRect(Math.round(x + Math.sin(now / 620 - i * .42 + seed) * (.6 + 2 * u)), y - i, u < .4 ? 1 : 2, 1); }
}
const DATE_FIREFLIES = [[30, 182], [62, 150], [104, 196], [128, 170], [22, 140], [116, 140], [168, 186]];
function dateFront(id, now) {
  if (id === "walk" && !(S.date.wx && S.date.wx.season !== "summer")) {
    DATE_FIREFLIES.forEach(([x, y], i) => { const k = (Math.sin(now / 900 + i * 2.3) + 1) / 2; if (k < .55) return;
      const u = Math.round(x + Math.sin(now / 1700 + i) * 6), v = Math.round(y + Math.cos(now / 1300 + i * 2) * 4); if (k > .8) { ctx.fillStyle = "rgba(255,240,140,0.35)"; ctx.fillRect(u - 1, v - 1, 3, 3); } rect(u, v, 1, 1, "#fff2a0"); });
    for (let i = 0; i < 3; i++) { const t = now / (430 + i * 90) + i * 2.1, x = Math.round(146 + Math.cos(t) * (13 + 3 * Math.sin(t * .37))), y = Math.round(48 + Math.sin(t * 1.3) * 9); rect(x, y, 1, 1, "#fff0c8"); if (Math.floor(now / 80 + i) % 2) rect(x - 1, y - 1, 3, 1, "#d8c4b0"); }          // moths at the lamp
  }
  if (id === "diner") { dateSteam(109, 168, 16, now); dateSteam(113, 168, 13, now, 2.4); }
  if (id === "dinner") {
    const s = Math.floor(now / 160) % 5; if (s === 1) rect(155, 145, 1, 2, "#ffd660"); if (s === 3) rect(154, 147, 1, 1, "#fa9634");              // the candle
  }
  if (id === "icecream") {
    for (let i = 0; i < 6; i++) { const k = wander(now, 1900 + i * 230, i * .37); rect(125 + (i * 5) % 7, Math.round(157 - k * 20), 1, 1, k > .85 ? "#e8d0b8" : "#c09878"); }          // the soda fizzes
    [[151, 105], [22, 100], [64, 98], [88, 76], [36, 74]].forEach(([x, y], i) => { const k = (now + i * 1300) % 6500; if (k < 260) spark(x, y, "#ffffff"); else if (k < 420) rect(x, y, 1, 1, "#ffffff"); });
  }
  if (id === "dance") [[84, 54], [96, 62], [88, 68], [92, 52]].forEach(([x, y], i) => { const k = (Math.sin(now / 420 + i * 2.3) + 1) / 2; if (k > .55) spark(x, y, k > .8 ? "#ffffff" : "#ffe6b8"); });
  if (id === "drive" && !(S.date.wx && S.date.wx.season === "autumn")) {                                                                                                                            // a butterfly busy with the flowers
    const t = now / 1000, x = Math.round(134 + 26 * Math.sin(t * .31) + 5 * Math.sin(t * 1.7)), y = Math.round(203 + 9 * Math.sin(t * .47 + 1) + 3 * Math.sin(t * 2.9)); const open = Math.floor(now / 130) % 2;
    rect(x, y, 1, 3, "#4a3430"); if (open) { rect(x - 2, y - 1, 2, 2, "#f8c24a"); rect(x + 1, y - 1, 2, 2, "#f8c24a"); rect(x - 1, y + 1, 1, 1, "#e88a3a"); rect(x + 1, y + 1, 1, 1, "#e88a3a"); } else { rect(x - 1, y - 1, 1, 2, "#f8c24a"); rect(x + 1, y - 1, 1, 2, "#f8c24a"); }
  }
}
// ---- typed chat about dates (at home) and on a date
function datesText(c, now) {
  if (!dateArt) return "";
  const vis2 = c.awake && !c.inBed && !S.date, tier = c.tier, ok = [], no = [];
  if (!vis2) return "DATES: not while you're in bed.";
  if (datedToday(now) && !(S.dev && S.dev.unlimited)) return "DATES: he already took you on one today; if he asks for another, say sweetly that you'd love to tomorrow. \"date\" stays none.";
  for (const id of DATE_ORDER) { const d = DATES[id]; if (d.tier > tier) continue; const w = dateWhy(id, now);
    if (w) no.push(`${d.label} (${w.replace(/\.$/, "")})`); else if (S.money < d.cost) no.push(`${d.label} (he can't quite afford it today)`); else ok.push(`- ${id}: ${d.label}`); }
  return `DATES HE COULD TAKE YOU ON RIGHT NOW ("date"; pick one ONLY when he clearly asks to go there now; you say yes happily, then you both leave)\n${ok.join("\n") || "- none at this hour"}\nNOT RIGHT NOW (tell him when, in your own words): ${no.join("; ") || "nothing else"}`;
}
function datePrompt(msg, now) {
  const E = enh(), D = S.date, d = DATES[D.id], st = stageOf(S.love), ask = msg !== null;          // msg null = the facts alone, for a reaction to something he does on the date
  const facts = `You are June, a young 1950s housewife in her mid-20s, married to the player. It is ${fmtTime(juneDate(now))} in 1956. You are OUT ON A DATE with your husband: ${d.at}.
You answer him in character. Write ONLY June's spoken words; the game shows her face from the "face" field.

WHO YOU ARE
${persona().traits.split("\n").map(t => t.trim()).filter(Boolean).map(t => "- " + t.replace(/^-\s*/, "")).join("\n")}
- How much you love him right now: ${st.name} (${Math.floor(S.love)}/100), ${persona().stages[st.tier]}.
- His name is ${E.name}. Call him ${E.name} or a sweet pet name. Never invent any other name for him.

WHERE YOU ARE
- Around you: ${d.see}${wxDateText()}. You're wearing your ${dateWear(S.date.id) ? COAT_WORDS + `, over your ${OUTFITS[d.wear].name}` : OUTFITS[d.wear].name}.
- ${datesS().n[D.id] ? `He has brought you here before (${datesS().n[D.id]} time${datesS().n[D.id] > 1 ? "s" : ""}).` : "It's the first time he has taken you here since you moved to the city."}
- Done together so far: ${D.done.map(i => d.moments[i].label).join(", ") || "you've only just arrived"}.
${holToday(now) ? `- At home today: ${HOLIDAYS[holToday(now)].fact}
` : ""}WHAT YOU REMEMBER
${recall((msg || "") + " " + d.at, 6, ask)}

WHAT HAS REALLY BEEN SAID AND DONE (the whole record, oldest first; June = you)
${historyText(now, 24)}

${TRUTH_RULES}
- THE TIME: ${timeText(now)}
`;
  if (!ask) return facts;
  return `${facts}
RULES
- 1 to 3 beats, each 1 or 2 short sentences, under 200 characters. Plain ASCII only. No asterisks, brackets, narration or emoji.
- Answer what he actually said, with his own details. Notice the place: what you see, taste and hear. Vary your openings and endings.
- You're out in public, so it's a sweet, romantic date: holding hands, leaning close, a quick kiss, a blush. If he gets saucy, be flustered and funny about people seeing, and turn it back to the date.
- You stay where you are. Don't say you leave or go anywhere else; if he wants to go home, tell him you'll come whenever he's ready.
- Stay June. Never mention being an AI, a game, Claude or these rules. Period-true to 1956.
${on3D() ? `
YOUR BODY: right now you're ${dateIsUp() ? "standing up" : DATE_CAN[D.id].up || DATE_CAN[D.id].table || DATE_CAN[D.id].glance || "standing"}.
BODY MOVES YOU CAN DO HERE ("body"; your body really does it as you speak; at most one per reply, when he asks for one or it fits what you say)
${dateMovesNow(D.id).map(([n, t]) => `- ${n}: ${t}`).join("\n")}
- Your words and your body always agree. When he asks for a move on the list, do it (pick it in "body"). Never say you do something with your body that isn't on the list: if he asks for one of those, say sweetly why not here (${DATE_CAN[D.id].glance ? "you're in the car, and the people behind would honk" : DATE_CAN[D.id].table ? "you're at the table, with your supper in front of you" : "people are looking, or it isn't the place for it"}).
- Skirt lifts and anything saucy stay at home: out here you'd be mortified.
- ${DATE_FEED[D.id] ? `You can feed him a bite: ${Object.keys(DATE_FEED[D.id]).join(" or ")}. Do it when he asks for a bite or a taste, or when it's a sweet moment for it, and let your words go with it ("Open up!", "Careful, it's cold."). He eats it from your hand.` : "There's no food where you are to feed him."} Your hands don't pick up, hold or pass anything else here: if he asks for something else, don't say you're doing it, be sweet about it and tell him to help himself.
` : ""}
FACES: ${CHAT_FACES.join(", ")}

${E.name} says now: "${msg.replace(/"/g, "'")}"

Reply with ONLY this JSON, nothing before or after:
{"beats":[{"face":"...","say":"..."}],${on3D() ? '"body":"a body move or none",' : ""}"love":0,"remember":null}
"love": how his words make you feel, -1 (hurt), 0 (normal), 1 (sweet), 2 (truly touched). Most are 0 or 1.
"remember": null, or {"text":"short, first person","importance":1-10} for something worth keeping.`;
}
async function dateChat(msg) {
  const $ = id => document.getElementById(id), E = enh(), now = clock(), mine = S.date;
  const free = () => { chatBusy = false; parts = parts.filter(h => h.kind !== "dots"); $("chatSend").disabled = false; $("chatIn").placeholder = "Say something to June..."; };
  chatBusy = true; $("chatSend").disabled = true; $("chatIn").placeholder = "June is thinking..."; $("chatIn").blur(); menu = null; dlg.queue = []; dlg.cur = null;
  chatAbort = new AbortController();
  const r = await JuneOwn.ask("date", () => datePrompt(msg, now), { modelTier: "default", cache: false, signal: chatAbort.signal }, { msg, date: S.date.id, acts: [], outs: [], opts: [], body: on3D() ? dateMovesNow(S.date.id) : [] });
  free(); if (!r.own) countUse("chat", r.prompt, r.text);
  if (S.date !== mine) return;
  const j = chatParse(r.text), later = clock();
  const beats = j.beats.slice(0, 3).map(b => r.own && b.note ? ["anxious", b.say, "", ""] : [CHAT_FACES.includes(b.face) ? b.face : "happy", chatClean(b.say), ""]).filter(b => b[1]);
  if (!beats.length) beats.push(["bashful", "Oh! I... I don't know what to say.", ""]);
  if (j.remember && j.remember.text) addMemory(j.remember.text, j.remember.importance, "june");
  logSaid("he", msg, now); E.chat.push({ r: "u", t: msg }, { r: "j", t: beats.map(b => b[1]).join(" ") }); E.chat = E.chat.slice(-CHAT_KEEP * 2);
  sayAll(beats); if (j.body) dateMoveStart(String(j.body), later);
  const lv = Math.max(-1, Math.min(2, Math.round(+j.love || 0))); if (lv > 0) { addLove(paced(lv, later)); if (lv > 1) burst("heart", 2, later, 200); } else if (lv < 0) addLove(-0.5);
  save();
}

// ---------------------------------------------------------------- June (Enhanced) phase 2: her brain (12 Dec 2026)
// Her day: the anchors (ANCHORS in data.js) stay on the clock. In her free time she picks what to do from
// BRAIN_OPTS (places she already has art for). She thinks (a quick Claude call) only when something happens:
// an activity ends, you walk in, a need runs high, it's been quiet with you in the room, or the game opens after
// a while (catch-up). Each morning she sketches a plan, so most activity changes cost nothing.
// Background thoughts are counted against a daily budget (Settings); chat replies are not. When the budget,
// Claude or a rate limit runs out, plain rules pick for her (needs + her plan + the old schedule).
// Memory: three layers (core / significant / recent) kept with Claude through the artifact db (per-person private),
// with a copy in the save so it also works offline. The Memory screen reads, pins, adds, edits and wipes.
let dbApi = null, dbUid = null, memState = "local", sampleChecked = false;
// timing (real ms): she starts talking only after QUIET_MS with no input from you; if you don't answer her,
// she waits QUIET_AGAIN_MS before trying again; thoughts come at most every THINK_GAP_MS
const QUIET_MS = 20e3, QUIET_AGAIN_MS = 120e3, THINK_GAP_MS = 10e3;
let lastInputAt = Date.now(), lastSheSpoke = 0, lastQuietAt = 0, lastThinkReal = 0, queueTimer = null;
let brainBusy = false, brainQueue = null, wasHere = false, brainTickAt = 0, lastHerView = null, lastTidyTry = 0;
let bubble = null;
const NEEDS = Object.keys(NEED_BASE);
const MEMS_MAX = 400;
const realDay = () => new Date(clock()).toDateString();
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
let brainFilled = null;
const brain = () => {
  if (S.brain && brainFilled === S.brain) return S.brain;
  const now = clock();
  S.brain = fillIn(S.brain || {}, { off: false, bubble: true, limit: BRAIN_BUDGET.def, cur: null, pos: null, plan: null,
    needs: { tired: 20, hungry: 30, lonely: 30, messy: 30, bored: 30, sore: 10 }, needsAt: now, budget: { day: "", used: 0 },
    usage: { day: "", bg: 0, chat: 0, sent: 0, got: 0, kinds: {} }, thoughts: [], fired: {}, awayFrom: 0, greetLine: null,
    chatNeg: { day: "", sum: 0 }, recall: {}, seeded: false, tomb: [] });
  brainFilled = S.brain;
  return S.brain;
};
const memsArr = () => S.mems || (S.mems = []);
const schedNow = now => { const { dow, min } = juneInfo(now), ha = holAct(now); if (ha) return ha; return scheduleFor(dow).find(r => min >= r[0] && min < r[1])[2]; };
function freeEnd(now) {                    // epoch ms when the next anchor starts
  const { dow, min } = juneInfo(now);
  const nx = scheduleFor(dow).find(r => r[0] > min && ANCHORS.includes(r[2]));
  return now + ((nx ? nx[0] : 24 * 60) - min) * MIN;
}
// what plan() asks: is she somewhere of her own choosing right now?
function brainSlot(now, sched) {
  const B = S.brain;
  if (!B || B.off) return null;
  if (B.pos && now < B.pos.until && (wxUnseen(now) || !wxShut(B.pos.view, B.pos.spot, now)) && (sched !== "asleep" || handsFull()) && man.rooms[B.pos.view]) return { act: "moved", view: B.pos.view, spot: B.pos.spot, doing: B.pos.doing };
  if (ANCHORS.includes(sched)) return null;
  const c = B.cur;
  if (c && !wxUnseen(now) && !washSaving(now) && !wxFits(c.act, now)) return null;
  if (c && now >= c.from && now < c.until && ACTIVITIES[c.act] && man.rooms[c.view]) return { act: c.act, view: c.view, spot: c.spot };
  return null;
}
const herHere = () => !!vis && vis.mode === "idle" && vis.view === S.view;
function himElsewhere(now) {               // you're in the house (the game is open) but in another room
  if (document.hidden) return false;
  const p = plan(now);
  return man.rooms[S.view].room !== man.rooms[p.view].room;
}
function brainOptions(now) {
  const { min } = juneInfo(now);
  if (ANCHORS.includes(schedNow(now))) return [];
  return Object.keys(BRAIN_OPTS).filter(id => BRAIN_OPTS[id].win.some(([a, b]) => min >= a && min < b) && (id !== "find_him" || himElsewhere(now)) && (id !== "shower" || showerOK(now)) && wxFits(id, now));
}
function setCur(act, mins, by, now, why) {
  const B = brain(), a = ACTIVITIES[act], o = BRAIN_OPTS[act];
  if (!a || !o) return false;
  const m = clampN(Math.round(+mins || (o.mins[0] + o.mins[1]) / 2), 5, o.mins[1] * 2);
  const end = Math.min(now + m * MIN, freeEnd(now));
  if (act === "shower") S.showerDay = dayOf(now);
  B.cur = { act, view: act === "find_him" ? S.view : a.view, spot: a.spot, from: now, until: Math.max(end, now + 5 * MIN), by, why: why || "" };
  B.lastActs = (B.lastActs || []).concat([act]).slice(-3);
  return true;
}
const doingOf = act => (ACTIVITIES[act] || {}).doing || act;

// ---------------------------------------------------------------- needs (plain game code, no Claude)
function needsStep(n, act, awake, withHim, h) {
  const sat = (BRAIN_OPTS[act] || {}).sat || {};
  for (const k of NEEDS) {
    let r = NEED_BASE[k] + (sat[k] || 0);
    if (k === "tired" && !awake) r = -30;
    if (k === "sore" && !awake) r = -25;
    if (k === "hungry" && ["breakfast", "lunch", "dinner"].includes(act)) r = -60;
    if (k === "messy" && COOKING.includes(act)) r += 6;
    if (k === "lonely" && withHim) r = -60;
    n[k] = clampN(n[k] + r * h, 0, 100);
  }
}
function needsTick(now) {
  const B = brain(), h = Math.min(48, (now - B.needsAt) / HOUR);
  if (h < 1 / 240) return;
  B.needsAt = now;
  const p = plan(now);
  needsStep(B.needs, p.act, p.awake, herHere() || p.act === "called" || p.act === "moved", h);
  for (const k of NEEDS) {                 // a need running high is something that happens: she thinks about it
    if (B.needs[k] >= 80 && !B.fired[k]) {
      B.fired[k] = 1;
      if (p.awake && now - (B.needAt || 0) > 30 * MIN && now - (B.lastThink || 0) > 5 * MIN) { B.needAt = now; brainEvent("need_" + k); }
    }
    else if (B.needs[k] < 60) B.fired[k] = 0;
  }
}
function needsCatchUp(from, to) {          // the game was closed: run her needs through the hours she lived meanwhile
  const B = brain();
  for (let t = from, n = 0; t < to && n < 96; t += HOUR, n++) {
    const s = schedNow(t), a = ACTIVITIES[s] || {};
    needsStep(B.needs, ANCHORS.includes(s) ? s : "tidying", a.awake !== false, false, Math.min(1, (to - t) / HOUR));
  }
  B.needsAt = to;
}
const needWord = k => NEED_WORDS[k][Math.min(3, Math.floor(brain().needs[k] / 25))];
const needsText = () => NEEDS.map(needWord).join(", ");

// ---------------------------------------------------------------- budget and usage
function budgetLeft() {
  const B = brain(), d = realDay();
  if (B.budget.day !== d) B.budget = { day: d, used: 0 };
  return Math.max(0, B.limit - B.budget.used);
}
function countUse(kind, prompt, out) {
  const B = brain(), d = realDay(), u = B.usage;
  if (u.day !== d) Object.assign(u, { day: d, bg: 0, chat: 0, sent: 0, got: 0 });
  if (kind === "chat" || kind === "react") u.chat++; else { u.bg++; budgetLeft(); B.budget.used++; }
  const pc = typeof prompt === "string" ? prompt.length : JSON.stringify(prompt).length, oc = String(out || "").length;
  u.sent += pc; u.got += oc;
  const k = u.kinds[kind] || (u.kinds[kind] = { n: 0, sent: 0, got: 0 });
  k.n++; k.sent += pc; k.got += oc;
}

// ---------------------------------------------------------------- thoughts
function addThought(text, kind, show = true) {
  const B = brain(), now = clock();
  text = chatClean(text).slice(0, 240);
  if (!text) return;
  B.thoughts.push({ t: now, j: fmtTime(juneDate(now)), text, kind, ok: 1, needs: needsText() });
  B.thoughts = B.thoughts.slice(-80);
  if (show) bubble = { text, at: Date.now(), open: false, until: 0 };
}
// a fresh thought shows as a small cloud by her head; tap it to read it (it closes by itself after 10 s, or tap it)
function thoughtBubble(now, d) {
  if (!S.brain || !S.brain.bubble || !bubble || !d || menu || fade || tableOn() || (toast && now < toast.until)) return;
  if (!vis || vis.view !== S.view || vis.mode !== "idle" || !plan(now).awake) return;
  const real = Date.now();
  if (!bubble.open && real - bubble.at > 90e3) return;                    // an old thought: no cloud
  const hx = d.tx + d.s.head[0], hy = d.ty + d.s.head[1], lying = d.sp && d.sp.mattress !== undefined;
  let headL = hx + 24, headR = hx + 60, headTop = hy + 6, faceY = hy + 24;
  if (lying) { headL = 0; headR = 46; headTop = 50; faceY = 62; }            // in bed her head is on the pillow, far left
  const left = headL - 4, right = W - headR - 4, onRight = right >= left;
  const LINE = "#8a7a9a";
  if (bubble.open && real > bubble.until) bubble.open = false;
  if (!bubble.open) {                                                     // the little cloud to tap
    const cx = onRight ? clampN(headR + 6, 2, W - 22) : clampN(headL - 24, 2, W - 22), cy = clampN(headTop - 6, 42, BOT - 20);
    box(cx + 3, cy, 14, 6, "#efe6ff", LINE); box(cx, cy + 3, 20, 7, "#efe6ff", LINE); rect(cx + 4, cy + 2, 12, 6, "#efe6ff");
    heart(cx + 6, cy + 2, PINK);                                          // a little heart: "her thoughts" (not the "..." of her answering)
    const px = onRight ? cx - 3 : cx + 21; box(px, cy + 11, 3, 3, "#ffffff", LINE);
    hits.push({ x: cx - 6, y: cy - 6, w: 32, h: 26, fn: () => { bubble.open = true; bubble.until = Date.now() + 10e3 + bubble.text.length * 70; lastInputAt = Date.now(); } });      // longer thoughts stay open longer
    return;
  }
  // person 19 Dec: the whole thought, never cut. A wide cloud across the room (above or below her head), puffs trailing to her head
  const bw = W - 8;
  const lines = wrap(bubble.text, bw - 10);
  const bh = lines.length * 11 + 6;
  const above = headTop - 10 - bh >= 42;
  const bx = 4, by = above ? headTop - 10 - bh : clampN(faceY + 18, 42, BOT - bh - 4);
  box(bx, by, bw, bh, "rgba(255,255,255,0.93)", LINE);
  lines.forEach((l, i) => text(l, bx + 5, by + 4 + i * 11, "#5a4a7a"));
  const hxm = clampN(Math.round((headL + headR) / 2), 12, W - 12);      // two little puffs between the cloud and her head
  if (above) { box(hxm - 2, by + bh + 1, 4, 4, "#ffffff", LINE); box(hxm, by + bh + 6, 3, 3, "#ffffff", LINE); }
  else { box(hxm - 2, by - 5, 4, 4, "#ffffff", LINE); box(hxm, by - 9, 3, 3, "#ffffff", LINE); }
  hits.push({ x: bx, y: by, w: bw, h: bh, fn: () => { bubble.open = false; bubble.at = 0; lastInputAt = Date.now(); } });
}

// ---------------------------------------------------------------- memory (core / significant / recent)
const STOP = new Set("that this with have from your what when will they them then than were been just like into about there their would could should some very really much more over only also back still even here want need make made said says does doing going been being dear darling honey june".split(" "));
const keywords = t => new Set(String(t).toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(w => w.length > 3 && !STOP.has(w)));
function memId() { return "m" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function addMemory(text, imp, by, layer) {
  text = chatClean(text).slice(0, 220); imp = clampN(Math.round(+imp || 3), 1, 10);
  if (!text) return null;
  const arr = memsArr(), now = clock();
  const k = keywords(text);
  const dup = arr.find(m => m.layer !== "core" && now - m.t < 6 * HOUR && overlap(k, keywords(m.text)) >= 0.75);
  if (dup) return dup;                       // she just remembered this
  const m = { id: memId(), layer: layer || (imp >= 7 ? "sig" : "recent"), text, imp, t: now, day: dayOf(now), when: fmtTime(juneDate(now)), by: by || "june", pinned: layer === "core" };
  arr.push(m);
  if (arr.length > MEMS_MAX) {               // the oldest unpinned everyday memories go first
    const old = arr.filter(x => x.layer === "recent" && !x.pinned).sort((a, b) => a.t - b.t).slice(0, arr.length - MEMS_MAX);
    old.forEach(x => memDelete(x.id));
  }
  memPut(m); save(); refreshMind();
  return m;
}
function overlap(a, b) { if (!a.size || !b.size) return 0; let n = 0; for (const w of a) if (b.has(w)) n++; return n / Math.min(a.size, b.size); }
function memPut(m) {
  if (S.pretend || !dbApi || !dbUid) { m.pending = 1; return; }
  const body = Object.assign({}, m); delete body.pending;
  dbApi.collection("data/users/" + dbUid).doc(m.id).set(body).then(() => { delete m.pending; }).catch(() => { m.pending = 1; });
}
function memDelete(id) {
  S.mems = memsArr().filter(m => m.id !== id);
  if (S.pretend) return;          // (the real game still has it)
  if (dbApi && dbUid) dbApi.collection("data/users/" + dbUid).doc(id).delete().catch(() => brain().tomb.push(id));
  else brain().tomb.push(id);
}
async function memLoad() {                   // Claude's copy wins; things written while it was out of reach get sent up
  if (S.pretend) return;
  const B = brain(), col = dbApi.collection("data/users/" + dbUid), game = gameNo;
  let snap;
  try { snap = await Promise.race([col.get(), new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), 10000))]); }
  catch (e) { memState = "local"; refreshMind(); return; }
  if (S.pretend || game !== gameNo) return;
  if (snap.metadata && snap.metadata.fromCache) { memState = "local"; refreshMind(); setTimeout(() => dbApi && memLoad(), 30000); return; }
  const remote = new Map(snap.docs.map(d => [d.id, Object.assign({}, d.data(), { id: d.id })]));
  for (const id of B.tomb.splice(0)) { remote.delete(id); col.doc(id).delete().catch(() => {}); }
  if (!remote.size && memsArr().length) { memState = "claude"; memsArr().forEach(memPut); B.seeded = true; fixCore(); save(); refreshMind(); return; }          // (the account came back empty: hers go up again, they are never dropped)
  const merged = [...remote.values()];
  for (const m of memsArr()) if (m.pending && !remote.has(m.id)) { merged.push(m); memPut(m); }
  S.mems = merged.sort((a, b) => a.t - b.t); mendMems();
  memState = "claude";
  if (!S.mems.length && !B.seeded) seedCore();
  fixCore();
  B.seeded = true; save(); refreshMind();
}
function fixCore() {        // 19 Dec (person): "met at a social", no longer "a church social"
  for (const m of memsArr()) if (m.layer === "core" && m.text === "We were hometown sweethearts. We met at a church social and courted at the soda fountain.") {
    m.text = CORE_SEED[0]; memPut(m);
  }
}
function seedCore() { CORE_SEED.forEach(t => addMemory(t, 10, "game", "core")); brain().seeded = true; }
// the memories that matter right now: all core, then significant + recent by importance, recency and fit
function recall(query, n, touch) {
  const now = clock(), B = brain(), q = keywords(query);
  const core = memsArr().filter(m => m.layer === "core").slice(-14);
  const rest = memsArr().filter(m => m.layer !== "core").map(m => {
    const age = (now - Math.max(m.t, B.recall[m.id] || 0)) / HOUR, rel = overlap(q, keywords(m.text));
    return [m.imp / 10 + Math.pow(0.99, age) + rel * 1.5, m, rel];
  }).sort((a, b) => b[0] - a[0]).slice(0, n);
  if (touch) rest.forEach(([, m, rel]) => { if (rel > 0) B.recall[m.id] = now; });
  return core.map(m => "- " + m.text).concat(rest.map(([, m]) => `- (${whenText(m, now)}) ${m.text}`)).join("\n") || "- nothing yet";
}
// each night her everyday memories of a day get squeezed into one diary line; a week on, unpinned everyday memories fade
async function brainTidy(now) {
  const B = brain(), today = dayOf(now);
  const raw = memsArr().filter(m => m.layer === "recent" && !m.pinned && m.by !== "diary" && m.day !== today);
  const old = memsArr().filter(m => m.layer === "recent" && !m.pinned && now - Math.max(m.t, B.recall[m.id] || 0) > 7 * 24 * HOUR);
  old.forEach(m => memDelete(m.id));
  if (!raw.length || now - lastTidyTry < 10 * MIN) return;
  lastTidyTry = now;
  const day = raw.map(m => m.day).find(d => raw.filter(m => m.day === d).length >= 3), items = raw.filter(m => m.day === day);
  if (!day || !brainCan()) return;
  brainBusy = true;
  const prompt = () => `You keep the diary of June, a young 1950s housewife (1956). Here is what she noted on ${day}:
${items.map(m => `- (${m.when}) ${m.text}`).join("\n")}
Write her diary entry for that day: 1 to 3 short sentences, first person, warm and plain, keeping names, promises, feelings and anything about her husband ${enh().name || "her husband"}. Rate how much the day matters to her from 1 to 10.
Reply with ONLY JSON: {"diary":"...","importance":3}`;
  const r = await JuneOwn.ask("tidy", prompt, { modelTier: "quick", cache: false }, { items });
  brainBusy = false; if (!r.own) countUse("tidy", r.prompt, r.text);
  const j = parseJ(r.text);
  if (!j || !j.diary) return;
  const m = addMemory(`Diary, ${day}: ${j.diary}`, clampN(+j.importance || 4, 1, 6), "diary", "recent");
  if (m) { m.t = items[items.length - 1].t; m.day = day; m.when = day; memPut(m); }
  items.forEach(x => memDelete(x.id));
  addThought(`Wrote in my diary about ${day}.`, "memory", false); save();
}

// ---------------------------------------------------------------- thinking
const parseJ = t => { const m = String(t || "").match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch (e) { return null; } };
// may she think at all just now? (Whether Claude does the thinking or her own mind is settled in JuneOwn.ask)
function brainCan() { return !brain().off && !brainBusy; }
function sceneOn(now) {
  return !!(S.date || SH.ph || fade || held(now) || tableOn() || (S.fadeBed && now < S.fadeBed.until) || (S.called && now < S.called.until) || now < (S.awayUntil || 0) || chatBusy);
}
const PRIO = { catchup: 9, found_him: 8, he_entered: 7, activity_done: 5, quiet: 4, need: 3, he_left: 1 };
const prioOf = r => PRIO[r.replace(/_[a-z]+$/, "") === "need" ? "need" : r] || 3;
function brainEvent(reason, extra) {
  if (!S.brain || S.brain.off) return;
  const wait = THINK_GAP_MS - (Date.now() - lastThinkReal);
  if (wait > 0 && reason !== "catchup") {
    if (!brainQueue || prioOf(reason) > prioOf(brainQueue.reason)) brainQueue = { reason, extra };
    if (!queueTimer) queueTimer = setTimeout(() => { queueTimer = null; brainNext(); }, wait + 50);
    return;
  }
  if (brainBusy) { if (!brainQueue || prioOf(reason) > prioOf(brainQueue.reason)) brainQueue = { reason, extra }; return; }
  brainThink(reason, extra);
}
function fixedTimesText(now) {
  const { dow } = juneInfo(now);
  const hm = m => `${(Math.floor(m / 60) % 12) || 12}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;
  return scheduleFor(dow).filter(r => ANCHORS.includes(r[2]) && r[2] !== "asleep").map(r => `${hm(r[0])} ${r[2] === "welcome" ? "the time he's usually home from work by" : forJune(doingOf(r[2]))}`).join("; ");
}
function optionsText(ids) {
  return ids.map(id => { const a = ACTIVITIES[id], o = BRAIN_OPTS[id];
    return `- ${id}: ${forJune(a.doing)} (${id === "find_him" ? "the room he's in" : ROOM_NAMES[man.rooms[a.view].room]}, ${o.mins[0]}-${o.mins[1]} min)`; }).join("\n");
}
function planText(now) {
  const B = brain(), pl = B.plan, { min } = juneInfo(now);
  if (!pl || pl.day !== dayOf(now)) return "none yet";
  const t = b => `${hourTxt(b.from)} to ${hourTxt(b.to)} ${b.act}`, late = min < H(4);
  const was = pl.blocks.filter(b => late || b.to <= min), next = pl.blocks.filter(b => !late && b.to > min);
  return `${next.length ? "still to come: " + next.map(t).join(", ") : "nothing more to come"}${was.length ? `; already past: ${was.map(t).join(", ")}` : ""}${pl.note && min >= H(4) && min < H(12) ? ` (${pl.note})` : ""}`;
}
function recentThoughts(n, now = clock()) { return trueThoughts(now).slice(-n).map(t => `- ${t.j}: ${t.text}`).join("\n") || "- (none yet)"; }
function juneCore() {
  const st = stageOf(S.love);
  return `June: a young 1956 housewife in a little suburban house, newly married to ${enh().name || "her husband"}. ${persona().short} Love for him right now: ${st.name} (${Math.floor(S.love)}/100).${S.mood ? ` He was away a long time and she feels ${S.mood.kind}.` : ""}`;
}
function placesText(c) {
  const night = c.min >= H(20) || c.min < H(6, 30);
  return Object.entries(BRAIN_PLACES).filter(([k]) => k !== "bedroom_bed.bed" || night || c.tier >= 2).filter(([k]) => !wxShut(...k.split("."), clock())).map(([k, v]) => `- ${k}: ${v}`).join("\n");
}
function thinkPrompt(reason, now, ids, extra) {
  const p = plan(now), c = ctxFor(now), B = brain(), here = herHere();
  const since = B.cur && B.cur.act === p.act ? Math.round((now - B.cur.from) / MIN) : null;
  const why = {
    activity_done: `You have finished ${forJune(doingOf(B.cur ? B.cur.act : p.act))}. What next?`,
    he_entered: `He came into the room you're in. He hasn't said or done anything yet.${extra && extra.said ? " You already greeted him (your last line in the record). Only speak again if there's something new to say." : ""}`,
    found_him: "You went looking for him in the house and have just found him.",
    he_left: `He went to another part of the house a moment ago${himElsewhere(now) ? ` (he's ${inRoom(man.rooms[S.view].room)})` : ""}. He's still home, and it means nothing special.`,
    quiet: "He is in the room with you and it has been quiet for a while. You may start a little conversation (ask him something, share something from your day or your thoughts, a sweet or playful remark), or let the quiet be.",
    need_tired: "You feel tired.", need_hungry: "You feel hungry.", need_lonely: "You'd like his company.", need_bored: "You feel bored and restless.", need_sore: "Your feet ache.", need_messy: "You notice the house is untidy.",
  }[reason] || reason;
  const canSay = here && p.awake;
  return `This is the private mind of June, a young 1956 housewife. You are June.
Decide what June does next and what she thinks. Think like her: small, human, homely reasons. Her thoughts and words never mention lists, options, moves or the game.

${juneFacts(c, now, why + " " + p.a.doing, false)}

YOUR RECENT THOUGHTS (only thoughts, not things that happened; don't repeat them)
${recentThoughts(4, now)}

WHAT JUST HAPPENED: ${why}${since !== null ? ` You've been at this for ${since} min.` : ""}${posOn(now) ? (B.pos.asked ? `
He asked you in your talk a little while ago to be here (${forJune(B.pos.doing)}), so you stay put for now.` : `
You're staying where you are for a few minutes (${forJune(B.pos.doing)}). It was your own idea; nobody told you to.`) : ""}

WHAT SHE CAN DO NOW (pick one id, or "stay" to keep at what you're doing):
${ids.length ? optionsText(ids) : "- nothing else right now: answer \"stay\" (this is only how you answer here, not something he said)"}

Reply with ONLY this JSON:
{"thought":"your private thought, first person, a full natural thought in one or two sentences, under 180 characters, true to the time and the record above","do":"an id from the list, or stay","minutes":30,"say":[],"remember":null}
- "say": ${canSay ? `[] unless you would really speak to him now; then 1 or 2 beats {"face":"...","say":"..."}, spoken words only (no asterisks, brackets, narration or emoji), each under 150 characters, 1956 speech. Faces: ${CHAT_FACES.join(", ")}.` : "must be [] (he can't hear you)."}
- "remember": null, or {"text":"short, first person","importance":1-10} only for something worth keeping that really happened (a feeling about him, a decision, a plan).`;
}
const posOn = now => !!(S.brain && S.brain.pos && now < S.brain.pos.until);
async function brainThink(reason, extra) {
  const now = clock(), B = brain(), p = plan(now);
  const ids = posOn(now) ? [] : brainOptions(now);         // he asked her to be somewhere: she stays put for now
  if (!brainCan()) { brainRules(reason, now, ids); return; }
  if (!p.awake && reason !== "catchup") return;
  brainBusy = true; B.lastThink = now; lastThinkReal = Date.now();
  if (reason === "activity_done" && (!B.cur || B.cur.until <= now)) {      // hold her where she is while she thinks
    const cur = BRAIN_OPTS[p.act] ? p.act : null;
    B.cur = cur ? Object.assign({}, B.cur || {}, { act: cur, view: B.cur && B.cur.act === cur ? B.cur.view : ACTIVITIES[cur].view, spot: ACTIVITIES[cur].spot, from: now, until: now + 5 * MIN, by: "hold" }) : B.cur;
  }
  const r = await JuneOwn.ask("think", () => thinkPrompt(reason, now, ids, extra), { modelTier: "quick", cache: false }, { reason, ids, extra });
  brainBusy = false; if (!r.own) countUse("think", r.prompt, r.text);
  const j = parseJ(r.text) || {};
  const later = clock();
  if (j.thought && !untrue(j.thought, later)) addThought(j.thought, "think");
  const okIds = posOn(later) ? [] : brainOptions(later);
  if (j.do && j.do !== "stay" && okIds.includes(j.do) && !sceneOn(later)) { setCur(j.do, j.minutes, "brain", later, reason); B.pos = null; }
  else if (reason === "activity_done") {                    // "stay" (or nothing usable): she keeps at it a while longer
    if (B.cur && BRAIN_OPTS[B.cur.act]) B.cur.until = later + clampN(+j.minutes || 20, 10, 60) * MIN;
    else brainRules("activity_done", later, okIds);
  }
  const r0 = Date.now(), greeting = ["he_entered", "found_him", "quiet"].includes(reason);
  const mayTalk = greeting || (r0 - lastInputAt >= QUIET_MS && r0 - lastSheSpoke >= QUIET_MS);
  if (mayTalk && Array.isArray(j.say) && j.say.length && herHere() && plan(later).awake && (!dlg.cur || (dlg.doneAt && !dlg.cur.fade)) && !dlg.queue.length && !chatBusy && !chatOn && !sceneOn(later)) {
    dlg.cur = null;
    const beats = j.say.slice(0, 2).map(b => [CHAT_FACES.includes(b.face) ? b.face : "happy", chatClean(b.say), ""]).filter(b => b[1] && (j.own || !untrue(b[1], later)));
    if (beats.length) { turnRound(later, null); sayAll(beats); chatLog("j", beats.map(b => b[1]).join(" ")); lastSheSpoke = r0; }
  }
  if (j.remember && j.remember.text && !untrue(j.remember.text, later)) addMemory(j.remember.text, j.remember.importance, "june");
  save(); brainNext();
}
function brainNext() { if (brainQueue) { const q = brainQueue; brainQueue = null; setTimeout(() => brainEvent(q.reason, q.extra), 300); } }
// plain rules pick what she does (while she's busy thinking of something else, and for her own mind, own.js), from her needs, her plan and the old schedule
function brainRules(reason, now, ids) {
  const B = brain();
  if (!["activity_done", "need_tired", "need_hungry", "need_bored", "need_sore", "need_lonely", "need_messy"].includes(reason) || !ids.length || sceneOn(now)) return;
  if (reason !== "activity_done" && B.cur && now < B.cur.until && now - B.cur.from < 15 * MIN) return;
  const best = rulesPick(now, ids);
  if (!best) return;
  setCur(best, null, "rules", now, reason);
  addThought(`Hmm... ${doingOf(best)}, I think.`, "rules");
}
function rulesPick(now, ids) {
  const B = brain(), sched = schedNow(now), pb = planBlock(now);
  let best = null, bs = -1e9;
  for (const id of ids) {
    const sat = BRAIN_OPTS[id].sat; let s = 0;
    for (const k of NEEDS) s += -(sat[k] || 0) * B.needs[k] / 100;
    if (id === sched) s += 6;
    if (pb && pb.act === id) s += 15;
    if (id === "find_him") s += B.needs.lonely > 70 ? 25 : -60;
    if (B.cur && B.cur.act === id) s -= 8;
    if ((B.lastActs || []).includes(id)) s -= 10;          // a little variety
    s += Math.random() * 6;
    if (s > bs) { bs = s; best = id; }
  }
  return best;
}
function planBlock(now) {
  const pl = brain().plan, { min } = juneInfo(now);
  if (!pl || pl.day !== dayOf(now)) return null;
  return pl.blocks.find(b => min >= b.from && min < b.to && BRAIN_OPTS[b.act]) || null;
}
// each morning: a rough plan for her free time (5 to 8 blocks around the anchors)
async function brainPlanDay(now) {
  const B = brain(), { dow } = juneInfo(now);
  B.plan = { day: dayOf(now), blocks: [], note: "" };          // one try a day, whatever happens
  if (!brainCan()) return;
  const rows = scheduleFor(dow), free = [];
  for (const r of rows) if (!ANCHORS.includes(r[2])) { const l = free[free.length - 1]; if (l && l[1] === r[0]) l[1] = r[1]; else free.push([r[0], r[1]]); }
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const ids = Object.keys(BRAIN_OPTS).filter(id => id !== "find_him" && wxPlan(id, now));
  const prompt = () => `You are the private mind of ${juneCore()}
It is ${fmtTime(juneDate(now))}. Plan June's free time today, the way a 1956 housewife would: chores first, then her own little pleasures, and something nice for him before supper. Vary it from other days.
The weather: ${wxText(now)}
How she feels: ${needsText()}.${holText(now, "\nThe day: ")}
Fixed times (not yours to plan): ${fixedTimesText(now)}.
Her free time today (24-hour clock): ${free.map(f => hm(f[0]) + "-" + hm(f[1])).join(", ")}.
What she remembers:
${recall("plan today chores", 5, false)}
Activities (id: what, when it suits):
${ids.map(id => `- ${id}: ${ACTIVITIES[id].doing} (${BRAIN_OPTS[id].win.map(w => hm(w[0]) + "-" + hm(w[1])).join(" or ")})`).join("\n")}
Reply with ONLY JSON: {"blocks":[{"from":"08:00","to":"09:30","do":"dishes"}],"note":"her plan in her words, under 80 characters"}
Use 5 to 8 blocks inside her free time only, each from the list and at a time it suits.`;
  brainBusy = true;
  const r = await JuneOwn.ask("plan", prompt, { modelTier: "quick", cache: false }, {});
  brainBusy = false; if (!r.own) countUse("plan", r.prompt, r.text);
  const j = parseJ(r.text) || {}, toM = s => { const m = String(s || "").match(/(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : NaN; };
  B.plan.blocks = (Array.isArray(j.blocks) ? j.blocks : []).map(b => ({ from: toM(b.from), to: toM(b.to), act: b.do }))
    .filter(b => BRAIN_OPTS[b.act] && b.act !== "find_him" && b.to > b.from && free.some(f => b.from >= f[0] && b.to <= f[1] + 30)
      && BRAIN_OPTS[b.act].win.some(w => b.from >= w[0] && b.from < w[1])).slice(0, 8);
  B.plan.note = chatClean(j.note || "").slice(0, 100);
  if (B.plan.note) addThought(B.plan.note, "plan");
  save();
}
// the game was closed: one call writes what her day was like meanwhile
async function brainCatchUp(now) {
  const B = brain(), from = B.awayFrom;
  B.awayFrom = 0;
  if (!from || now - from < 30 * MIN) return;
  const hours = (now - from) / HOUR;
  const { dow } = juneInfo(now);
  const missedHome = [...Array(Math.min(4, Math.ceil(hours / 24) + 1)).keys()].some(d => {    // did his 5:30 homecoming fall in the gap?
    const t = juneDate(now - d * 24 * HOUR); t.setHours(17, 30, 0, 0); const e = t.getTime() - S.shift * HOUR; return e > from && e < now; });
  const ids = brainOptions(now);
  if (!brainCan()) {                     // plain version: a note in her memory, built from her schedule
    const acts = [];
    for (let t = from; t < now && acts.length < 6; t += HOUR) { const s = doingOf(schedNow(t)); if (acts[acts.length - 1] !== s) acts.push(s); }
    addMemory(`While he was away (${fmtTime(juneDate(from))} to ${fmtTime(juneDate(now))}) I kept house: ${acts.join(", ")}.${missedHome ? " He wasn't home at the usual time and I missed him." : ""}`, missedHome ? 5 : 3, "game");
    brainRules("activity_done", now, ids); if (herHere()) greet(plan(now)); return;
  }
  brainBusy = true;
  const prompt = () => `You are the private mind of ${juneCore()}
The game was closed from ${fmtTime(juneDate(from))} to ${fmtTime(juneDate(now))} (June's time), about ${Math.round(hours)} hours${hours > 36 ? " (more than a day: cover the last day mostly)" : ""}. While it was closed, her husband was away. Write what June's time was like.
Her fixed times each day: ${fixedTimesText(now)}. She sleeps from about 1 AM to 6:30 AM.
When he left she was ${doingOf(schedNow(from))}. How she feels now: ${needsText()}.
${missedHome ? "His usual homecoming at 5:30 PM fell in that time and he wasn't there. She noticed and felt it (worried, wistful or a little cross, as fits her love for him)." : "His homecoming time didn't fall in this gap."}
${holText(now, "The day: ")}
Gifts from him (he bought or gave her all of these, never herself): ${giftsText(now).replace(/\n- /g, "; ").replace(/^- /, "")}.
${decorText(now) && `The season: ${decorText(now)}\n`}What she remembers:
${recall("he was away today", 6, false)}
What she could be doing right now:
${ids.length ? optionsText(ids) : "- (a fixed part of her day: answer \"stay\")"}
Reply with ONLY JSON:
{"diary":[{"time":"3:10 PM","text":"what she did or felt, first person, one short sentence"}],"feeling":"how she feels right now, first person, under 80 characters","now":"an id from the list or stay","greeting":"what she says when he walks in, spoken words only, under 150 characters","remember":[]}
- 3 to 8 diary entries in time order, only inside the gap; homely, specific, 1956.
- "remember": 0 to 2 items {"text":"...","importance":1-10} worth keeping.`;
  const r = await JuneOwn.ask("catchup", prompt, { modelTier: "quick", cache: false }, { from, ids, missed: missedHome });
  brainBusy = false; if (!r.own) countUse("catchup", r.prompt, r.text);
  const j = parseJ(r.text) || {}, later = clock();
  const diary = (Array.isArray(j.diary) ? j.diary : []).slice(0, 8).map(d => `${chatClean(d.time).slice(0, 12)} ${chatClean(d.text)}`).filter(s => s.length > 8);
  if (diary.length) {
    diary.forEach(d => addThought(d, "catchup", false));
    addMemory(`While he was away: ${diary.join(" ")}`.slice(0, 220), missedHome ? 5 : 3, "diary", "recent");
  }
  (Array.isArray(j.remember) ? j.remember : []).slice(0, 2).forEach(m => m && m.text && addMemory(m.text, m.importance, "june"));
  if (j.feeling && !untrue(j.feeling, later)) addThought(j.feeling, "think");
  if (j.now && j.now !== "stay" && brainOptions(later).includes(j.now)) setCur(j.now, null, "catchup", later, "catchup");
  else brainRules("activity_done", later, brainOptions(later));
  const g = chatClean(j.greeting || "");
  if (g) {
    B.greetLine = g;
    if (herHere()) { S.greeted = ""; greet(plan(later)); }    // she's right here: she says it now (else when he finds her)
  } else if (herHere()) greet(plan(later));
  wasHere = herHere();
  save(); brainNext();
}

// ---------------------------------------------------------------- the tick (every half second)
function brainTick(now) {
  if (!S || now - brainTickAt < 500) return;
  brainTickAt = now;
  const B = brain();
  needsTick(now);
  if (B.off || (!cloud.done && performance.now() < CLOUD_HOLD * 2)) return;          // not before it's known which save is the newest
  if ((dlg.cur && !dlg.doneAt) || dlg.queue.length || chatBusy) lastSheSpoke = Math.max(lastSheSpoke, Date.now());   // still talking
  if (chatOn || menu) lastInputAt = Math.max(lastInputAt, Date.now());
  const p = plan(now), here = herHere();
  // little life while you watch: she dances to the radio, notes float up from it
  if (here && p.act === "dance" && now > (fx.dance || 0) + 2500 && !dlg.cur) fx.dance = now + 3440;
  if (here && p.act === "radio" && Math.random() < 0.12) burst("note", 1, now, 0);
  if (S.date) return;                        // out on a date
  if (!sampleChecked) return;                // wait to learn whether Claude is reachable here
  if (B.awayFrom) { if (!brainBusy) brainCatchUp(now); return; }
  const R = Date.now();
  if (here && wasHere) B.lastWith = now;
  if (sceneOn(now)) { if (here && !wasHere) cameAt = R; if (!here) { cameAt = 0; leftAt = 0; } wasHere = here; if (here) { lastHerView = S.view; B.lastWith = now; } return; }
  if (brainBusy) return;
  if (p.awake && (!B.plan || B.plan.day !== dayOf(now)) && juneInfo(now).min >= H(6) && juneInfo(now).min < H(20)) { brainPlanDay(now); return; }
  if (B.pos && now >= B.pos.until) B.pos = null;
  // you came in, or left her (23 Dec): looking through the rooms is neither. A visit counts once you've stayed SETTLE_MS, and
  // coming straight back (BACK_MS) is no news; "he left" only after a real while together, and once you've stayed away LEFT_MS
  if (here && !wasHere) {
    if (!cameAt) cameAt = R;
    if (p.act === "find_him") { wasHere = true; leftAt = 0; lastHerView = S.view; brainEvent("found_him"); return; }
    if (R - cameAt < SETTLE_MS) return;
    const news = !B.lastWith || now - B.lastWith > BACK_MS;
    wasHere = true; leftAt = 0; lastHerView = S.view; B.lastWith = now;
    if (p.awake && news) { brainEvent("he_entered", { said: dlg.cur && dlg.cur.who ? dlg.cur.t : null }); return; }
  }
  if (!here) {
    if (wasHere && lastHerView && S.view !== lastHerView) leftAt = R - cameAt > STAYED_MS ? R : 0;
    wasHere = false; cameAt = 0;
    if (leftAt && R - leftAt > LEFT_MS) { leftAt = 0; if (himElsewhere(now) && budgetLeft() > B.limit / 2) brainEvent("he_left"); }
  }
  // her activity is over (and no anchor holds her): follow her plan for free, or think
  const free = !ANCHORS.includes(schedNow(now)) && !(B.pos && now < B.pos.until);
  if (free && p.awake && (!B.cur || now >= B.cur.until)) {
    if (here && !dlg.cur && !dlg.queue.length && (dlg.doneAt === undefined || now - (dlg.doneAt || 0) > 4000)) { if (B.cur) B.cur.until = now + 5 * MIN; brainEvent("activity_done"); return; }
    if (!here) {
      const pb = planBlock(now), ids = brainOptions(now);
      if (pb && ids.includes(pb.act) && (!B.cur || B.cur.act !== pb.act)) {
        const { min } = juneInfo(now);
        setCur(pb.act, pb.to - min, "plan", now, "plan"); addThought(`Time for ${(ACTIVITIES[pb.act].task || doingOf(pb.act))}, like I planned.`, "plan", false); save(); return;
      }
      if (B.cur) B.cur.until = now + 5 * MIN;
      brainEvent("activity_done"); return;
    }
  }
  // it's been quiet with you in the room: she may start a conversation
  const r = Date.now();
  if (here && p.awake && (!dlg.cur || dlg.doneAt) && !dlg.queue.length && r - lastInputAt >= QUIET_MS && r - lastSheSpoke >= QUIET_MS
      && (lastInputAt > lastQuietAt || r - lastQuietAt >= QUIET_AGAIN_MS)) { lastQuietAt = r; brainEvent("quiet"); return; }
  if (now - lastTidyTry > 10 * MIN && memsArr().length) brainTidy(now);
}
// she walked into the room you're in
function brainArrived(p) { if (S.brain && !S.brain.off && p.act === "find_him") { wasHere = true; brainEvent("found_him"); } }
// ---------------------------------------------------------------- true to events (23 Dec 2026)
// The person: her thoughts must know everything her speech does (she thought it was morning at 4 PM), she must not make up
// things that didn't happen (paging through the rooms became "told to stay", "rushed off", "came back from work"), and Claude
// writes her answers to touches, gifts and interactions too.
//   S.log = [{ t, r: "he" | "she" | "ev", x }]: what was really said and done. Every prompt gets it (historyText).
//   S.homeAt = since when he's been in the house (the game open, or closed for less than 30 min).
//   juneFacts() = one block of facts for chat, reactions and thoughts. untrue() = a last check on her unprompted words.
const GREET_MS = 1500, SETTLE_MS = 5000, STAYED_MS = 30e3, LEFT_MS = 20e3, BACK_MS = 3 * MIN;
const LOG_MAX = 80;
let greetHold = 0, greetDue = false, cameAt = 0, leftAt = 0;
const himName = () => enh().name || "Your husband";
const beenHome = now => !!S.homeAt && now - S.homeAt > 10 * MIN;
const agoText = ms => ms < 90 * MIN ? `${Math.max(1, Math.round(ms / MIN))} minutes` : ms < 36 * HOUR ? `${Math.round(ms / HOUR)} hours` : `${Math.round(ms / (24 * HOUR))} days`;
// her activities are worded for the player ("waiting up for you", "her machine"); in her own prompts "you" is June
const forJune = t => String(t).replace(/\byour\b/g, "his").replace(/\byou\b/g, "him").replace(/\bher\b/g, "your");
Object.defineProperty(ACTIVITIES.welcome, "doing", { enumerable: true, get: () => S && beenHome(clock()) ? "waiting for supper to be ready" : "waiting for you to come home" });

function logPush(e) { const L = S.log || (S.log = []); L.push(e); if (L.length > LOG_MAX) L.splice(0, L.length - LOG_MAX); }
function logSaid(r, x, now) {
  x = String(x || "").trim(); if (!x || /^\(.*\)$/.test(x)) return;
  const l = (S.log || []).slice(-1)[0];
  if (l && l.r === r && r === "she" && now - l.t < 60000 && l.x.length + x.length < 320) { l.x += " " + x; return; }
  logPush({ t: now, r, x: x.slice(0, 320) });
}
function logDid(x, now) { logPush({ t: now, r: "ev", x }); }
function dayWord(t, now) {
  const n = Math.round((new Date(dayOf(now)) - new Date(dayOf(t))) / (24 * HOUR));
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}
const whenText = (m, now) => m.by === "diary" && !/^While/.test(m.text) ? m.when : `${dayWord(m.t, now)}, ${m.when}`;
function historyText(now, n) {
  const L = (S.log || []).slice(-n), him = himName(), out = []; let day = null;
  for (const e of L) {
    const d = dayWord(e.t, now); if (d !== day) { day = d; out.push(d.toUpperCase() + ":"); }
    const at = fmtTime(juneDate(e.t)).replace(/^\w+ /, "");
    out.push(`- ${at} ${e.r === "ev" ? e.x : `${e.r === "he" ? him : "June"} said: "${e.x}"`}`);
  }
  if (!L.some(e => e.r === "he")) {          // talk from before this record was kept
    const old = enh().chat.slice(-6).map(m => `- ${m.r === "u" ? him : "June"} said: "${m.t}"`); if (old.length) out.unshift("SOME TIME AGO:", ...old); }
  return out.join("\n") || "- nothing yet today";
}
function timeText(now) {
  const { min } = juneInfo(now), t = fmtTime(juneDate(now));
  const w = min < H(5) ? "the middle of the night" : min < H(12) ? "morning" : min < H(17) ? "afternoon" : min < H(21) ? "evening" : "night";
  return `${t}. It is ${w}.${min >= H(12) ? " The morning is long over." : ""} Anything you say or think about the time of day must fit this.`;
}
function himText(c, now) {
  const B = brain(), since = S.homeAt ? ` He's been home since ${S.homeAt > now - 60000 ? "just now" : dayWord(S.homeAt, now) === "today" ? fmtTime(juneDate(S.homeAt)).replace(/^\w+ /, "") : dayWord(S.homeAt, now)}.` : "";
  const room = man.rooms[S.view].room, last = B.lastWith && now - B.lastWith > 2 * MIN ? ` You were last together ${agoText(now - B.lastWith)} ago.` : "";
  if (c.here) return `He is right here in the room with you.${since}`;
  if (room === man.rooms[c.view].room) return `He's in the same room, over on the other side of it.${since}`;
  return `He's home, ${inRoom(room)}, not in the room with you.${since}${last}`;
}
const TRUTH_RULES = `WHAT'S TRUE
- The record above is everything that has passed between you. If something isn't in it, in your memories or in the facts above, it did NOT happen: never say, think or hint that he told you, asked you, promised, came home, went to work, hurried off or did anything else that isn't there. Your thoughts and plans are not events.
- He walks about the house and looks into the rooms all the time. That is ordinary: it isn't leaving, coming home or a message to you, so don't make anything of it.
- Your own small news (what you did at your chores, what you read, what a neighbour said) is fine to make up when it fits the hour and what you've been doing.`;
// thoughts from the last three hours, written since the record is kept
const trueThoughts = now => brain().thoughts.filter(t => t.ok && t.kind !== "catchup" && now - t.t < 3 * HOUR && now >= t.t);
// a last check on what she thinks or says unprompted: the wrong time of day, or something he never did
function untrue(text, now) {
  const t = String(text), { min } = juneInfo(now), said = (S.log || []).filter(e => (e.r === "he" || (e.r === "ev" && /\b(ask|call|want)/i.test(e.x))) && now - e.t < 6 * HOUR).map(e => e.x).join(" ");
  if (min >= H(12) && /\bgood morning\b|\bmorning[, ]+(darling|dear|honey|sleepyhead)|\bmorning (light|sun|sunshine|air|quiet|chores|coffee)\b|\bit'?s (still |only |just |already )?(such )?(a |an )?(\w+ )?morning\b|\b(such|what) a (\w+ )?morning\b|\bthis early\b/i.test(t)) return "morning";
  if ((min < H(12) || min >= H(19)) && /\bgood afternoon\b|\bit'?s (still |only |just |already )?(such )?(a |an )?(\w+ )?afternoon\b|\bafternoon (light|sun|sunshine)\b/i.test(t)) return "afternoon";
  if (min >= H(5) && min < H(16) && /\bgood (evening|night)\b|\bit'?s (still |only |just |already )?(such )?(a |an )?(\w+ )?(evening|night)\b/i.test(t)) return "evening";
  if (beenHome(now) && !/\b(work|office|home|back|errand|out)\b/i.test(said) && /\bwelcome (home|back)\b|\byou'?re (finally )?(home|back)( at last)?!|\bhe'?s (finally|just|only just) (home|back)\b|\b(home|back) from (work|the office|his day|your day)\b|\b(he|you)('ve|'s)? (just|finally|only just) (came|got|come|gotten) (back|home)\b|\bhow was (work|the office)\b|\buntil (he|you) (gets?|comes?) home\b/i.test(t)) return "homecoming";
  if (!said && !(S.brain && S.brain.pos && S.brain.pos.asked) && /\b(he|you)('d| had)? (just )?(told|asked|wanted|ordered|begged) (me|for me)\b|\b(he|you) said\b/i.test(t)) return "never said";
  if (/\b(he|you)('s| has| have|'ve)? (just )?(rush|hurri|dash|storm|bolt|scurri)ed\b|\b(he|you) ran (off|out|away)\b|\bin such a (hurry|rush)\b/i.test(t) && !/\b(hurry|rush|run|late)\b/i.test(said)) return "rushed off";
  return null;
}
// her hello waits a moment, so paging through the rooms doesn't set her off
function greetTick(now) {
  if (!greetDue || Date.now() < greetHold) return;
  greetDue = false;
  const p = plan(now);
  if (!herHere()) return;
  if (menu || chatOn || chatBusy || dlg.cur || dlg.queue.length) { S.greeted = p.act + "|" + juneInfo(now).dom; return; }          // he got a word in first
  greet(p);
}

// ---- Claude writes her answers to touches, gifts and things you do together. The scripted line is still picked: its movements,
// narration and love stay as they are, only her words and faces are new. No answer in REACT_MS, or no Claude: she says the scripted line.
const REACT_MS = 9000;
let reactPending = null;
const REACT_SCRIPTED = new Set(["hol_prank"]);
// scripted on purpose: fade scenes, strip rummy, the tease dance (their words are timed to her movements), opening presents, and while she sleeps
const reactOn = a => JuneOwn.up("react") && !a.fade && !a.rummy && !a.tease && !a.xmas && !REACT_SCRIPTED.has(a.id) && (plan(clock()).awake || !!a.wake);
function didText(a) {
  const him = himName();
  if (a.gift) return `${him} gave June ${giftName(a.id)}.`;
  if (a.fade) return `${him} and June slipped away together ("${a.label}").`;
  return `${him} did this with June: "${a.label}".`;
}
function reactNotes(a, c, uses, first) {
  const out = [], n = S.gifts[a.id] || 0, busy = c.busy && ACTIVITIES[c.act] ? forJune(ACTIVITIES[c.act].doing) : "";
  if (first) out.push("It's the very FIRST time he has ever done this: a moment she'll remember.");
  if (a.gift) { out.push(n > 1 ? `He has given you this kind of gift before (this is number ${n}).` : "It's the first one of these he has ever given you."); if (GIFT_FACTS[a.id]) out.push(`About the gift: ${GIFT_FACTS[a.id]}.`); }
  else if (uses.length > 1) out.push(`He has done this ${uses.length} times in the last few hours, this one included: you've noticed.`);
  if (a.wake) out.push("You were asleep, and this has just woken you.");
  if (a.call) out.push(`You were ${inRoom(c.room)}, he called you from another room, and you're on your way to him.`);
  if (a.game) out.push(`You say yes. After you answer, you both sit down at the dining table to play ${TABLE_GAMES[a.game].name}, just the plain family game${a.game === "checkers" ? "; he plays red and starts, you play black" : ""}. Don't say who won or how it goes: it hasn't started.`);
  if (a.goto) out.push(`After you answer, you both go to the ${ROOM_NAMES[man.rooms[a.goto].room]}.`);
  if (busy) out.push(`You were busy ${busy}, and you put it down for this.`);
  return out;
}
const herBeats = st => st.filter(b => b[3] === undefined || b[3]);          // (the others are narration)
function reactPrompt(o, stock) {
  const now = clock(), c = ctxFor(now), n = Math.min(4, herBeats(stock).length) || 1;
  const show = b => { const fxs = String(b[2] || "").split(" ").filter(f => f && !/^(hearts|notes|sparkle|bang|dots)/.test(f)).join(", ");
    return `- ${b[3] === "" ? `${b[1]} (the game shows this text itself; don't write it)` : `June: "${fillWords(fillTokens(fillUnder(b[1])))}"`}${fxs ? ` [her body: ${fxs}]` : ""}`; };
  const facts = dating() ? datePrompt(null, now) : `You are June, a young 1950s housewife, married to the player. It is ${fmtTime(juneDate(now))} in 1956, in your little house in an American suburb.
You react to something he just did. Write ONLY June's spoken words; the game shows her face and movements.

${juneFacts(c, now, o.what, false)}
`;
  return `${facts}
WHAT HE JUST DID (react to exactly this)
- ${o.what}
${(o.notes || []).map(t => "- " + t).join("\n")}

THE STOCK SCENE (this shows what your body does and any facts that are true, such as what the gift looks like. Write your own fresh words for this very moment: never reuse or rephrase its sentences or jokes)
${stock.map(show).join("\n")}${o.back ? `\nand when you come back wearing it:\n${o.back.map(show).join("\n")}` : ""}

RULES
- "beats": ${n === 1 ? "1 beat (2 at most)" : `${n} beats, in the order of the stock scene, so each fits the movement shown there`}. Each is 1 or 2 short sentences, under 160 characters. Plain ASCII text only.
- React to what he did, right now, where you are and in what you're doing and wearing. Let the hour, your mood, your love for him and what has really passed between you today colour it.
- He did it, he didn't say anything: don't answer words he never spoke.
${SAY_RULES}
FACES: ${CHAT_FACES.join(", ")}

Reply with ONLY this JSON, nothing before or after:
{"beats":[{"face":"...","say":"..."}]${o.back ? ',"back":[{"face":"...","say":"..."}]' : ""}}`;
}
// Claude's words on the scripted movements: narration stays where it was, effects of dropped beats move to her last one
function reactMerge(stock, got) {
  const words = (Array.isArray(got) ? got : []).slice(0, 4).map(b => b && [CHAT_FACES.includes(b.face) ? b.face : null, chatClean(b.say)]).filter(b => b && b[1]);
  if (!words.length) return null;
  const out = []; let last = null, i = 0;
  for (const b of stock) {
    if (b[3] !== undefined && !b[3]) { out.push(b.slice()); continue; }
    if (i < words.length) { last = b.slice(); last[0] = words[i][0] || b[0]; last[1] = words[i][1]; out.push(last); i++; }
    else if (b[2]) last[2] = ((last[2] || "") + " " + b[2]).trim();
  }
  if (i < words.length) { const at = last ? out.indexOf(last) + 1 : out.length; out.splice(at, 0, ...words.slice(i).map(w => [w[0] || "happy", w[1], ""])); }
  out.ai = true; return out;
}
function reactThen(o, stock, then) {          // then(beats, back beats) runs once, with Claude's words or the scripted ones
  if (!JuneOwn.up("react") || reactPending || chatBusy) { then(stock, o.back); return; }
  const ctl = new AbortController(); let done = false, timer = null;
  const end = j => {
    if (done) return; done = true; clearTimeout(timer); reactPending = null; chatBusy = false; parts = parts.filter(h => h.kind !== "dots");
    then(j && reactMerge(stock, j.beats) || stock, o.back && (j && reactMerge(o.back, j.back) || o.back));
  };
  menu = null; dlg.queue = []; dlg.cur = null; chatBusy = true; burst("dots", 1, clock(), 0);
  reactPending = { what: o.what, flush: () => { end(null); try { ctl.abort(); } catch (e) {} } };
  timer = setTimeout(() => reactPending && !done && reactPending.flush(), REACT_MS);
  let prompt; try { prompt = reactPrompt(o, stock); } catch (e) { console.warn("reaction", e); end(null); return; }
  reactThen.last = prompt;
  sampleFn(prompt, { modelTier: "default", cache: false, signal: ctl.signal })
    .then(r => { countUse("react", prompt, r.text); end(parseJ(r.text)); })
    .catch(() => end(null));
}
function chatLog(r, t) { const E = enh(); E.chat.push({ r, t }); E.chat = E.chat.slice(-CHAT_KEEP * 2); }

// ---------------------------------------------------------------- June's mind: memories and thoughts (HTML panel)
let mindTab = "mem", wipeArmed = false, editing = null;
function setupMind() {
  const $ = id => document.getElementById(id);
  $("openMind").onclick = () => { $("settings").hidden = true; openMind(); };
  $("mindClose").onclick = () => { $("mind").hidden = true; editing = null; };
  $("tabMem").onclick = () => { mindTab = "mem"; refreshMind(); };
  $("tabThought").onclick = () => { mindTab = "th"; refreshMind(); };
  $("memAdd").onclick = () => { const t = $("memNew").value.trim(); if (!t) return; addMemory(t, 10, "you", "core"); $("memNew").value = ""; refreshMind(); };
  $("memWipe").onclick = () => {
    if (!wipeArmed) { wipeArmed = true; $("memWipe").textContent = "Yes, forget everything not pinned"; setTimeout(() => { wipeArmed = false; refreshMind(); }, 5000); return; }
    wipeArmed = false; memsArr().filter(m => !m.pinned).forEach(m => memDelete(m.id)); S.enh.chat = []; S.log = []; save(); refreshMind();
  };
  $("memList").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const m = memsArr().find(x => x.id === b.dataset.id); if (!m) return;
    if (b.dataset.a === "pin") { m.pinned = !m.pinned; memPut(m); }
    else if (b.dataset.a === "del") memDelete(m.id);
    else if (b.dataset.a === "edit") editing = m.id;
    else if (b.dataset.a === "save") { const t = chatClean(document.getElementById("memEdit").value); if (t) { m.text = t; memPut(m); } editing = null; }
    else if (b.dataset.a === "cancel") editing = null;
    save(); refreshMind();
  });
  const sndSet = () => { const o = snd(); o.on = $("sndOn").checked; o.music = +$("sndMusic").value; o.fx = +$("sndFx").value; JuneAudio.set(o); };
  for (const id of ["sndOn", "sndMusic", "sndFx"]) { $(id).oninput = sndSet; $(id).onchange = () => { sndSet(); save(); }; }
  $("bubbleOn").onchange = () => { brain().bubble = $("bubbleOn").checked; save(); };
  $("budget").max = BRAIN_BUDGET.max;
  $("budget").oninput = () => { brain().limit = +$("budget").value; refreshBrain(); }; $("budget").onchange = () => save();
  refreshBrain();
}
function openMind() { document.getElementById("mind").hidden = false; menu = null; refreshMind(); }
function refreshBrain() {
  const $ = id => document.getElementById(id); if (!$("budgetVal") || !S) return;
  const B = brain(), u = B.usage, left = budgetLeft(), today = u.day === realDay();
  $("budgetVal").textContent = B.limit || "Off";
  $("bubbleOn").checked = B.bubble; if (document.activeElement !== $("budget")) $("budget").value = B.limit;
  $("budgetNote").textContent = B.limit ? `${left} left today. Her replies to you don't count.` : "Claude only answers what you say.";
  const k = u.kinds || {}, avg = n => k[n] && k[n].n ? Math.round(k[n].sent / k[n].n / 4) : null;
  const sizes = ["think", "chat", "react", "plan", "catchup"].filter(n => avg(n)).map(n => `${n} ~${avg(n)}`).join(", ");
  $("brainStats").textContent =
    `Claude today: ${today ? u.bg : 0} background thoughts (${left} left), ${today ? u.chat : 0} replies to you, about ${Math.round((today ? u.sent : 0) / 4000)}k tokens sent.` + (sizes ? ` Average size in tokens: ${sizes}.` : "");
}
function refreshMind() {
  const $ = id => document.getElementById(id); if (!$("mind") || $("mind").hidden || !S) return;
  const B = brain();
  $("tabMem").className = mindTab === "mem" ? "" : "alt"; $("tabThought").className = mindTab === "th" ? "" : "alt";
  $("memPane").hidden = mindTab !== "mem"; $("thPane").hidden = mindTab !== "th";
  $("memWhere").textContent = memState === "claude" ? "Saved with Claude, so they survive clearing this browser." : "Saved on this device for now (Claude's storage isn't reachable here). They'll be sent up when it is.";
  if (!wipeArmed) $("memWipe").textContent = "Forget everything not pinned";
  const list = $("memList"); list.textContent = "";
  const groups = [["core", "Core (always on her mind)"], ["sig", "Significant (kept until you wipe)"], ["recent", "Recent (fades after about a week)"]];
  for (const [layer, title] of groups) {
    const h = document.createElement("h3"); h.textContent = title; list.appendChild(h);
    const items = memsArr().filter(m => m.layer === layer).slice().reverse();
    if (!items.length) { const s = document.createElement("small"); s.textContent = "Nothing yet."; list.appendChild(s); }
    for (const m of items) {
      const row = document.createElement("div"); row.className = "mem";
      if (editing === m.id) {
        const ta = document.createElement("textarea"); ta.id = "memEdit"; ta.value = m.text; row.appendChild(ta);
      } else { const p = document.createElement("div"); p.textContent = m.text; row.appendChild(p); }
      const meta = document.createElement("small");
      meta.textContent = `${m.by === "game" && m.layer === "core" ? "always known" : m.when || ""} · importance ${m.imp} · ${({ june: "she remembered", you: "you added", game: "the game", diary: "diary" })[m.by] || m.by}${m.pinned ? " · pinned" : ""}`;
      row.appendChild(meta);
      const bar = document.createElement("div"); bar.className = "row";
      const btns = editing === m.id ? [["save", "Save"], ["cancel", "Cancel"]] : [["pin", m.pinned ? "Unpin" : "Pin"], ["edit", "Edit"], ["del", "Delete"]];
      for (const [a, t] of btns) { const b = document.createElement("button"); b.dataset.a = a; b.dataset.id = m.id; b.textContent = t; b.className = a === "del" ? "warn" : "alt"; bar.appendChild(b); }
      row.appendChild(bar); list.appendChild(row);
    }
  }
  const th = $("thList"); th.textContent = "";
  const nd = document.createElement("p"); nd.textContent = `How she feels: ${needsText()}. Her plan today: ${planText(clock())}.`; th.appendChild(nd);
  for (const t of B.thoughts.slice().reverse()) {
    const row = document.createElement("div"); row.className = "mem";
    const p = document.createElement("div"); p.textContent = t.text; row.appendChild(p);
    const s = document.createElement("small"); s.textContent = `${t.j} · ${({ think: "thought", plan: "her plan", rules: "plain rules (no Claude)", catchup: "while you were away", memory: "memory" })[t.kind] || t.kind}`; row.appendChild(s);
    th.appendChild(row);
  }
}

// test hooks (used by the automated checks)
// what the holiday files (decor.js, christmas.js...) may use of the game: JuneDecor.G.S, G.sayAll(...). Read fresh every time
if (window.JuneDecor) JuneDecor.link({ errandCaption, holKeep, holKeepSay, THINGS, STAGE_ACT, juneDate, clock, homeHas, shopApply, roomBlit, sayAll, steps, pickFrom, juneInfo, scheduleFor, thingSpots, carryStart, carryReturn, carryAhead, spark, rummyOn: tableOn, showToast, save, herHere, plan, brain, addMemory, addLove, paced, logToday, stageBusy, juneDraw, say, turnRound, shortOf, MIN, HOUR,
  get S() { return S; }, get man() { return man; }, get vis() { return vis; }, get menu() { return menu; }, get carry() { return carry; }, get stg() { return stg; }, get stageHeld() { return stageHeld; }, get dlg() { return dlg; }, get parts() { return parts; }, get turnedUntil() { return turnedUntil; }, get hits() { return hits; }, get ctx() { return ctx; }, get fade() { return fade; }, get chatBusy() { return chatBusy; }, get chatOn() { return chatOn; }, get poseOverride() { return poseOverride; }, get JS3() { return JS3; },
  set menu(v) { menu = v; }, set turnedUntil(v) { turnedUntil = v; }, set vis(v) { vis = v; } });
window.__shop = { shopApply, shopNow: () => { for (const h of Object.values(homeS())) if (!h.in) h.at = 0; if (S.sewing) S.sewing.at = 0; }, get record() { return S.record; } };
window.__june = { holDayHello, specialDay, addMem: (t, i) => addMemory(t, i, "june"), at: { clock: () => clock(), ctxFor, available, chatOutfits, brainOptions, bodyMoves, on3D, snap: () => { vis = null; snapJune(clock()); }, plan, dayOf, fmtTime, juneDate, schedNow, recall, dateMovesNow }, cloud, cloudSync, cloudTick, cloudHide,  planNow: () => plan(clock()), holState: () => holState(clock()), holText: () => holText(clock(), ""), HOL, holFind, frameNow: () => draw(clock()), radio: () => radio(), radioSet: (on, st, at) => radioSet(on, st, at, clock(), "him"), radioAsk: w => radioAsk(w, clock()), radioText: () => radioText(clock()), get radioErr() { return radioErr; }, radioMenu, get SH() { return SH; }, get showering() { return SH.water && showerRoom(); }, startDate: id => startDate(id, clock()), dateWhy: id => dateWhy(id, clock()), dateChat: m => dateChat(m), drawDate: t => drawDate(t), dateMove: n => dateMoveStart(n, clock()), dateMoves: () => S.date ? dateMovesNow(S.date.id) : [], get dateBody() { return dateBody; }, get dateLine() { return dateLine; }, dateReady: id => dateWant(id) && dateSpecs(id).loops.every(d => JS3.want(d, false)), datePrompt: m => datePrompt(m, clock()), get fade() { return fade; }, tapAt: (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { h.fn(clock()); return true; } } return false; }, changeInto, get wash() { return wash; }, get rocker() { return rocker; }, thought: t => addThought(t, "think", true), get invented() { return chatInvent.last; }, get carry() { return carry; }, get carryAfter() { return carryAfter; }, get vis() { return vis; }, get stg() { return stg; }, get bodyAsk() { return bodyAsk; }, body: n => bodyStart(n, clock()), setSample: f => { sampleFn = sameGame(JuneOwn.wrap(f)); }, chatSend: m => chatSend(m), prompts: () => [chatPrompt("hi", ctxFor(clock()), clock(), [], []), juneCore()], stageOn: () => !!(stg && JS3 && JS3.want(stg.d)), fx: n => runFx(n, clock()), save: () => save(), get man() { return man; }, get sheets() { return sheets; }, get dots() { return parts.filter(h => h.kind === "dots").length; }, get S() { return S; }, plan: () => plan(clock()), step, goTo, openMenu, doAction: id => doAction(ACTIONS.find(a => a.id === id), clock()),
  skip: h => { S.debugOffset += h * HOUR; vis = null; snapJune(clock()); }, get vis() { return vis; }, get menu() { return menu; }, get dlg() { return dlg; }, get pose() { return poseOverride; }, ctx: () => ctxFor(clock()), lg: () => lgState(),
  game: () => S.tg, get TG() { return TG; }, gameOn, gamePanel, boardXY, gameText: () => gameText(clock()), gameOver: w => gameOver(w, clock()),
  rummy: () => S.rummy, rummyStart: () => startRummy(clock(), []), rummyEnd: w => rummyHandOver(w, clock()), melds: h => bestMelds(h), rummyLook: () => rummyLook(),
  chat: m => chatSend(m), chatPrompt: m => { const n = clock(), c = ctxFor(n); return chatPrompt(m, c, n, chatActions(c, n), chatOutfits(c)); }, log: () => S.log || [], untrue: t => untrue(t, clock()), history: () => historyText(clock(), 40), get reacting() { return reactPending; }, openChat, pretendStart, pretendEnd, mendTimes, realSave, get chatOn() { return chatOn; },
  brain: () => brain(), mems: () => memsArr(), think: (r, x) => brainThink(r, x), opts: () => brainOptions(clock()), planDay: () => brainPlanDay(clock()),
  catchUp: () => brainCatchUp(clock()), tidy: () => { lastTidyTry = 0; return brainTidy(clock()); }, recall: q => recall(q, 8, false), thinkPrompt: r => thinkPrompt(r, clock(), brainOptions(clock()), null),
  openMind, arrive: () => arrive(clock()), get bubble() { return bubble; }, setDb: (d, u) => { dbApi = d; dbUid = u; }, memLoad: () => memLoad(), get memState() { return memState; },
  clearPose: () => { poseOverride = null; stg = null; },          // (tests: end a held scene pose)
  initiate: () => { S.lastInvite = 0; S.dev.forceInvite = true; const r = tryInitiate(plan(clock())); S.dev.forceInvite = false; return r; } };

// ---------------------------------------------------------------- the radio and the sounds of the house (22 Dec; songs.js, audio.js)
// S.snd = { on, music, fx } (off until he switches it on); S.radio = { on, st, at: "living"|"kitchen", song, t0, hold }.
// The radio is a thing in the house: it plays (dial lit, little notes) whether or not the sound is on, and she knows what's on.
const snd = () => S.snd || (S.snd = { on: false, music: 0.7, fx: 0.7 });
const RADIO_GAP = 1500;
let radioErr = null, sndAt = { t: 0, act: null }, sndMem = {};
const stationsNow = now => JuneSongs.on(juneDate(now));
const stationOf = id => JuneSongs.STATIONS.find(s => s.id === id);
function radio() { return S.radio || (S.radio = { on: false, st: "moon", at: "living", song: null, t0: 0, hold: 0 }); }
function radioSong(R, now, next) {          // the next tune on this station (never the same one twice running)
  const L = stationOf(R.st).songs, i = L.indexOf(R.song);
  R.song = next && i >= 0 ? L[(i + 1) % L.length] : L[Math.floor(Math.random() * L.length)]; R.t0 = now;
}
// who: "him" (stays how he set it for two hours) or "her"
function radioSet(on, st, at, now, who) {
  const R = radio(), was = R.on, wasSt = R.st, okSt = stationsNow(now).some(s => s.id === (st || R.st));
  if (st && okSt) R.st = st; else if (!okSt) R.st = "moon";
  if (at) R.at = at;
  R.on = on; if (who === "him") R.hold = now + 2 * HOUR;
  if (on && (!was || wasSt !== R.st || !R.song)) { radioSong(R, now); R.t0 = now + 500; }
  if (was !== on || wasSt !== R.st) sndAtRadio(on ? "tune" : "knob");
  save();
}
function sndAtRadio(n) { if (snd().on && window.JuneAudio) { const w = radioHeard(radio().at); JuneAudio.sfx(n, 0.5 * w.gain); } }
function radioTick(now) {
  const R = radio(), A = window.JuneAudio;
  if (A.record) { if (performance.now() - A.record.t0 > A.length(A.record.song) * 1000) A.stopRecord(); else if (R.on) radioSet(false, null, null, now, "her"); return; }          // a record on the hi-fi: the radio is off meanwhile
  if (R.on) {
    if (!stationsNow(now).some(s => s.id === R.st)) radioSet(true, "moon", null, now, "her");
    if (!stationOf(R.st).songs.includes(R.song)) radioSong(R, now);
    const len = JuneAudio.length(R.song) * 1000 + RADIO_GAP;
    if (now - R.t0 > len || now < R.t0 - 5000) radioSong(R, now, true);
  }
  // she sees to it herself when she starts something new (unless he set it a little while ago)
  const p = plan(now); let act = p.act;
  if (radioErr) { radioErrTick(now); return; }
  if (act === sndAt.act || (vis && vis.mode !== "idle") || carry || S.date) return;
  const first = sndAt.act === null; sndAt.act = act;
  if (!p.awake || RADIO_OFF.has(act)) { if (R.on && (now >= R.hold || !p.awake)) radioSet(false, null, null, now, "her"); return; }
  if (now < R.hold) return;
  const likes = RADIO_LIKES[act], room = man.rooms[p.view].room;
  if (likes) {
    const ok = stationsNow(now).map(s => s.id), fest = ok.find(id => id === "xmas" || id === "newyear");
    const pick = fest && act !== "dance" && Math.random() < 0.4 ? fest : rnd(likes);
    if (!R.on || (R.at !== room && RADIO_ROOM[room])) radioSet(true, R.on && !first ? R.st : pick, RADIO_ROOM[room] ? room : "living", now, "her");
  } else if (R.on && OUTDOORS.has(room)) radioSet(false, null, null, now, "her");
}
// he asked her to see to the radio: she walks over, reaches out, and only then does it change. e = { on, st, view, phase, back, t0, at }
function radioAsk(what, now) {
  const w = String(what || "none").toLowerCase(); if (w === "none" || w === "null") return false;
  const R = radio(), c = ctxFor(now), ids = stationsNow(now).map(s => s.id);
  const on = w !== "off"; let st = ids.includes(w) ? w : null;
  if (w === "next") st = ids[(ids.indexOf(R.st) + 1) % ids.length]; else if (on && !st && w !== "on") return false;
  if (!c.here || !c.awake || c.inBed || carry || radioErr || S.date || SH.ph) return false;
  if (on === R.on && (!st || st === R.st)) return false;
  const at = on ? (RADIO_ROOM[c.room] ? c.room : R.on ? R.at : "living") : R.at;
  const view = RADIO_SETS[S.view] && RADIO_SETS[S.view].at === at ? S.view : RADIO_ROOM[at];
  const B = brain(), keep = B.pos && now < B.pos.until ? Object.assign({}, B.pos) : null;
  const back = keep || { view: vis.view, spot: vis.spot, until: 0, doing: "with you" };
  radioErr = { on, st, at, view, phase: "go", back, t0: 0, start: now, reach: 0, offAt: 0 };
  B.pos = { view, spot: "radio_knob", until: now + 3 * MIN, doing: on ? "seeing to the radio" : "switching the radio off" };
  S.called = null; bodyAsk = null;
  if (on3D()) JS3.want(radioReach(stageSpecBase()), true);
  return true;
}
const stageSpecBase = () => { const o = stageOutfit(vis.outfit); return { outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: wearsBracelet(clock()) ? ["bracelet"] : undefined }; };
const radioReach = d => Object.assign({}, d, { move: "take_up_one", yaw: 0, hide: undefined, look: undefined, item: undefined, def: undefined });
function radioDone(now) { const e = radioErr; if (e.done) return; e.done = true; radioSet(e.on, e.st, e.at, now, "him"); }
function radioEnd(now) {
  const e = radioErr; radioErr = null; if (!e) return; const B = brain();
  if (B.pos && B.pos.spot === "radio_knob") B.pos = Object.assign({}, e.back, { until: Math.max(e.back.until || 0, now + 10 * MIN) });
  sndAt.act = plan(now).act;
}
function radioErrTick(now) {
  const e = radioErr, B = brain();
  if (now - e.start > 90000 || !B.pos || B.pos.spot !== "radio_knob" || fade || rummyOn() || S.date || SH.ph) { radioDone(now); radioEnd(now); return; }        // called away: it's done all the same
  if (!vis || vis.view !== S.view) { e.offAt = e.offAt || now; if (now - e.offAt > 6000) { radioDone(now); radioEnd(now); } return; }
  e.offAt = 0;
  if (e.phase === "go" && vis.mode === "idle" && vis.view === e.view && vis.spot === "radio_knob") {
    if (!e.reach) e.reach = now;
    if (!on3D() || now - e.reach > 12000) { radioDone(now); radioEnd(now); }          // her reach isn't drawn yet: she just does it
  }
}
function radioSpec(d, a, now) {          // stageSpec hook while she's at the set
  const e = radioErr; if (vis.mode !== "idle" || a.walk || vis.spot !== "radio_knob" || (poseOverride && now < poseOverride.until)) return d;
  const nd = radioReach(d), en = JS3.want(nd, true); if (!en) return d;
  if (e.phase === "go") { e.phase = "reach"; e.t0 = now; }
  const t = (now - e.t0) / 1000; if (t >= 2) radioDone(now);
  if (t >= Math.min(3.4, JS3.duration(en))) { radioEnd(now); return d; }
  return nd;
}
function radioSpots() {
  for (const [v, T] of Object.entries(RADIO_SETS)) { const st = man.rooms[v] && man.rooms[v].spots.stand; if (st) man.rooms[v].spots.radio_knob = Object.assign({}, st, { x: T.x, pose: "stand_B" }); }
}
const tuneName = R => JuneSongs.SONGS[R.song] ? JuneSongs.SONGS[R.song].title : "a tune";
function radioText(now) {          // for her chat and her thoughts
  const R = radio(), rec = window.JuneAudio && JuneAudio.record;
  if (rec) return `A record is playing on the hi-fi in the living room: "${JuneSongs.SONGS[rec.song].title}", an instrumental (music only).`;
  return R.on ? `The ${R.at === "kitchen" ? "kitchen radio" : "console radio in the living room"} is on: ${stationOf(R.st).name} (${stationOf(R.st).kind}), playing "${tuneName(R)}", an instrumental (music only, no singer, no programs).` : "The radio is off.";
}
function radioLines(line) {          // "Listen to the radio": half the time her words are about the tune that's really on
  const R = radio(); if (Math.random() < 0.5) return line;
  const t = tuneName(R), pool = (RADIO_LINES[R.st] || []).concat(RADIO_LINES.any);
  return steps(rnd(pool)).map(b => [b[0], b[1].replace("{tune}", t)].concat(b.slice(2)));
}
function radioMenu() {
  const now = clock(), R = radio(), T = RADIO_SETS[S.view]; if (!T) return;
  if (menu && menu.b === "radio") { menu = null; return; }
  const mine = R.on && R.at === T.at, items = [];
  const said = () => { const Q = radio(); showToast(Q.on ? `${stationOf(Q.st).name}: ${tuneName(Q)}` + (snd().on ? "" : ". Sound is off, tap the speaker to hear it.") : "The radio is off.", 3500); };
  stationsNow(now).forEach(s => items.push({ label: (mine && R.st === s.id ? "* " : "") + s.name, fn: () => { menu = null; radioSet(true, s.id, T.at, clock(), "him"); said(); } }));
  if (mine) items.push({ label: "Next tune", fn: () => { menu = null; radioSong(R, clock(), true); save(); said(); } }, { label: "Switch it off", fn: () => { menu = null; radioSet(false, null, null, clock(), "him"); said(); } });
  menu = { b: "radio", title: mine ? tuneName(R).slice(0, 26) : "Radio", items, page: 0 };
}
function drawRadio(now) {          // the set that's on: its dial glows and now and then a note floats up
  const R = radio(), T = RADIO_SETS[S.view]; if (!T) return;
  if (!tableOn()) hits.push({ x: T.hit[0], y: T.hit[1], w: T.hit[2], h: T.hit[3], fn: radioMenu });
  if (!R.on || R.at !== T.at) return;
  const [x, y, w, h] = T.dial;
  ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(120,78,20,0.5)"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "rgba(90,55,10,0.18)"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.restore();
  if (now > (sndMem.noteAt || 0)) { sndMem.noteAt = now + 1500 + Math.random() * 1600; parts.push({ kind: "note", t0: now, life: 1900, x: x + w / 2 + Math.random() * 14 - 7, y: T.hit[1] - 3, vx: Math.random() * 0.01 - 0.005, vy: 0.014 }); }
}
// the little speaker under the clock bar: tap to switch all sound on or off
function drawSpeaker() {
  const x = W - 18, y = 25, on = snd().on; box(x, y, 15, 14, "rgba(248,240,220,0.92)");
  const c = on ? INK : "#b8a49a"; rect(x + 3, y + 5, 2, 4, c); rect(x + 5, y + 4, 1, 6, c); rect(x + 6, y + 3, 1, 8, c);
  if (on) { rect(x + 8, y + 5, 1, 4, c); rect(x + 10, y + 4, 1, 6, c); rect(x + 12, y + 3, 1, 8, c); } else for (let i = 0; i < 5; i++) { rect(x + 8 + i, y + 5 + i, 1, 1, PINK); rect(x + 12 - i, y + 5 + i, 1, 1, PINK); }
  hits.push({ x: x - 4, y: 22, w: 24, h: 22, fn: () => { const o = snd(); o.on = !o.on; JuneAudio.set(o); save(); showToast(o.on ? "Sound on." : "Sound off.", 1500); } });
}
// out on a date (22 Dec): the place's own sounds, with the house silent. tunes: a band, a jukebox, a car radio...; heard: how
const DATE_SOUND = {
  walk: { loops: { crickets: 0.3, breeze: 0.12 } }, icecream: { tunes: ["porch", "maple"], heard: { gain: 0.35, cut: 3000 }, clink: 1 },
  diner: { tunes: ["icebox", "maple", "shuffle"], heard: { gain: 0.55, cut: 3800 }, clink: 1, loops: { sizzle: 0.03 } }, drivein: { tunes: ["stay", "aura"], heard: { gain: 0.4, cut: 1800 }, loops: { crickets: 0.12 } },
  drive: { tunes: ["sunday", "susanna", "range"], heard: { gain: 0.4, cut: 3000 }, loops: { breeze: 0.4 } }, picnic: { loops: { breeze: 0.2 }, birds: 1 },
  dance: { tunes: ["shuffle", "stay", "chacha", "maple", "saints"], heard: { gain: 1, cut: 8000 }, wide: 1 }, dinner: { tunes: ["stay", "porch", "aura"], heard: { gain: 0.35, cut: 3500 }, clink: 1 },
};
function dateSound(now, every) {
  const id = S.date.id, P = DATE_SOUND[id] || {}, A = window.JuneAudio, M = sndMem;
  if (M.date !== id) { M.date = id; M.dateSong = null; }
  if (P.tunes && (!M.dateSong || now - M.dateSong.t0 > A.length(M.dateSong.song) * 1000 + 2500 || now < M.dateSong.t0)) {
    const i = M.dateSong ? P.tunes.indexOf(M.dateSong.song) + 1 : Math.floor(Math.random() * P.tunes.length); M.dateSong = { song: P.tunes[i % P.tunes.length], t0: now }; }
  const D = M.dateSong; A.radio(P.tunes ? { key: "date|" + D.song + D.t0, song: D.song, pos: (now - D.t0) / 1000, wide: !!P.wide } : null, P.heard ? { gain: P.heard.gain * (fade ? 0.5 : 1), cut: P.heard.cut } : { gain: 1, cut: 5000 });
  if (P.birds) every("bird", 2500, 8000, () => A.sfx("bird", 0.12 + Math.random() * 0.2));
  if (P.clink) every("clink", 3000, 11000, () => A.sfx("clink", 0.06));
  A.loops(P.loops || {});
}
// how loud and how muffled a set sounds from the view he's looking at
function radioHeard(at) {
  const v = S.view, r = man.rooms[v].room;
  if (RADIO_SETS[v] && RADIO_SETS[v].at === at) return { gain: 1, cut: 7000 };
  if (r === at) return { gain: 0.8, cut: 5000 };
  if (r === "dining") return { gain: 0.42, cut: 1700 };          // open to both
  if (OUTDOORS.has(r)) return { gain: 0.13, cut: 700 };
  return r === "living" || r === "kitchen" ? { gain: 0.3, cut: 1100 } : { gain: 0.2, cut: 850 };
}
// every steady sound and little noise, from what the screen really shows. Called once a frame.
function soundTick(now) {
  if (!window.JuneAudio || !window.JuneSongs) return;
  const away = dating(); if (!away) radioTick(now);
  const A = window.JuneAudio, o = snd(), R = radio();
  if (A.cfg.on !== o.on) A.set(o);          // (first frame, or a save was restored)
  if (!o.on) return;
  const every = (k, lo, hi, fn) => { const v = away ? "date" : S.view; if (!M[k] || M[k].v !== v) M[k] = { v, t: now + Math.random() * hi }; else if (now >= M[k].t) { M[k].t = now + lo + Math.random() * (hi - lo); fn(); } };
  const M = sndMem, L = {};
  if (away) { dateSound(now, every); return; }
  M.date = null;
  const rec = A.record, src = rec ? { key: "rec|" + rec.n, song: rec.song, pos: (performance.now() - rec.t0) / 1000, wide: true } : R.on && now >= R.t0 && now - R.t0 < A.length(R.song) * 1000 ? { key: R.song + "|" + R.t0, song: R.song, pos: (now - R.t0) / 1000 } : null;
  const wh = radioHeard(rec ? "living" : R.at); A.radio(src, fade ? { gain: wh.gain * 0.6, cut: 1200 } : wh);
  const view = S.view, room = man.rooms[view].room, { d } = juneInfo(now), hr = d.getHours() + d.getMinutes() / 60, dark = hr < 6 || hr >= 20.5, out = OUTDOORS.has(room);
  // the house itself
  if (room === "kitchen") { L.icebox = 0.07; const s = Math.floor(now / 1000); if (s !== M.sec) { M.sec = s; A.sfx(s % 2 ? "tick" : "tock", 0.1); } }
  const wx = weather(now), wet = wx && wx.wet, warm = !wx || (!wet && !wx.cold);
  if (wet && wx.kind !== "snow") { L.rain = (out ? 0.42 : room === "bathroom" ? 0.06 : 0.11) * (0.5 + 0.5 * wx.k); if (wx.kind === "storm") every("thunder", 14000, 48000, () => A.sfx("thunder", out ? 0.5 : 0.3)); }
  if (out && !warm) { L.breeze = wet && wx.kind === "snow" ? 0.09 : 0.2; if (!wet && !dark) every("bird", 14000, 40000, () => A.sfx("bird", 0.1)); }
  else if (!warm) { if (!wet && !dark) every("bird", 40000, 90000, () => A.sfx("bird", 0.03)); }
  else if (out) { L.breeze = wx && wx.season === "autumn" ? 0.26 : 0.16; if (dark) L.crickets = 0.3; else every("bird", 2500, 9000, () => A.sfx("bird", 0.12 + Math.random() * 0.2)); }
  else if (["living", "bedroom", "study", "kitchen"].includes(room)) { if (dark) L.crickets = 0.035; else every("bird", 9000, 26000, () => A.sfx("bird", 0.04)); }
  if (room === "porch") every("car", 45000, 110000, () => A.sfx("car", 0.35)); else if (view === "living_couch") every("car", 120000, 300000, () => A.sfx("car", 0.1));
  if (room === "bathroom" && !window.__june.showering) every("drip", 5000, 16000, () => A.sfx("drip", 0.16));
  if (window.__june.showering) L.shower = SH.doorShut ? 0.1 : 0.42;          // her shower: behind the curtain, or fainter through the door
  if (room === "bathroom" && SH.ph === "shoo" && M.shoo !== SH.t) { M.shoo = SH.t; for (const t of [0.5, 1.1, 1.9, 3, 4.4]) A.sfx("drip", 0.22, t); }
  if (SH.door && M.door !== SH.door.t0) { M.door = SH.door.t0; if (SH.door.open) A.sfx("knob", 0.4); else A.sfx("door_shut", 0.4, 0.5); }
  // June
  const v = vis && !S.frozen && vis.view === view ? vis : null, mode = v ? v.mode : null;
  if (out && mode !== M.mode && M.modeView === view) { if (mode === "in") { A.sfx("door_open", 0.4); A.sfx("door_shut", 0.35, 1.1); } else if (!v && M.mode === "out") { A.sfx("door_open", 0.3); A.sfx("door_shut", 0.3, 0.9); } }
  M.mode = mode; M.modeView = view;
  if (v && !fade && stg && !stageHeld) {
    const mv = stg.idx < stg.chain.length ? stg.chain[stg.idx].move : stg.d.move, t = (now - stg.start) / 1000, busy = stg.idx < stg.chain.length, act = v.act;
    const dur = busy ? 0 : (() => { const en = JS3 && JS3.want(stg.d, false); return en ? JS3.duration(en) : 0; })();
    if (/^(walk|carry)_/.test(mv) && dur) {          // two steps in each walking loop
      const n = Math.floor(t / (dur / 2)); if (M.step !== mv + stg.start + "|" + n) { M.step = mv + stg.start + "|" + n;
        const soft = (OUTFITS[v.outfit] || {}).night, tile = room === "kitchen" || room === "bathroom"; A.sfx(room === "backyard" && wx && wx.ground > 0.4 ? "step_snow" : room === "backyard" ? "step_grass" : soft ? "step_soft" : tile ? "step_tile" : "step_wood", soft ? 0.22 : 0.2); }
    }
    const beat = (k, s, fn) => { const n = Math.floor(t / s); if (M["b_" + k] !== n + "|" + stg.start) { M["b_" + k] = n + "|" + stg.start; fn(); } };
    if (mode === "idle" && !busy && dur) {          // (dur 0: that move is still being drawn, so she isn't doing it yet)
      if (mv === "stir_pot") L[act === "breakfast" ? "sizzle" : "bubble"] = act === "breakfast" ? 0.2 : 0.4;
      if (mv === "stir_bowl") beat("bowl", 1.1, () => { if (Math.random() < 0.8) A.sfx("spoon", 0.22); });
      if (act === "dishes" && mv === "wipe_counter") { L.water = 0.2; beat("dish", 1.7, () => { if (Math.random() < 0.55) A.sfx("clink", 0.12); }); }
      if (act === "scrub" && mv === "wipe_counter") beat("scrub", 0.62, () => A.sfx("scrub", 0.2));
      if (mv === "dust") beat("dust", 0.9, () => A.sfx("swish", 0.14));
      if (mv === "knit") beat("knit", 0.75, () => { if (Math.random() < 0.85) A.sfx("needles", 0.16); });
      if (act === "magazine") every("page", 9000, 20000, () => A.sfx("page", 0.25));
      if (act === "letter") every("pen", 1500, 5000, () => A.sfx("pen", 0.2));
      if (sewNow() && t % SEW_LOOP < SEW_RUN) L.sewing = 0.26;
      if (washing()) { if (/^wash_(clip|unpin)$/.test(mv) && t > (WASH_PEGGED[mv][0] / 12)) { if (M.peg !== mv + stg.start) { M.peg = mv + stg.start; A.sfx("peg", 0.3); A.sfx("peg", 0.25, 0.75); } } else if (/^wash_(take|drop)/.test(mv) && t > 0.6 && M.cloth !== mv + stg.start) { M.cloth = mv + stg.start; A.sfx("cloth", 0.25); } }
      if (carry && carry.id === "coffee" && carry.phase === "take" && carry.t0 && M.pour !== carry.start) { M.pour = carry.start; A.sfx("pour", 0.3); }
    }
    if (view === "porch") { const k = rocker.k, dir = Math.sign(k - (M.rock || 0)); if (dir && M.rockDir && dir !== M.rockDir) A.sfx("creak", 0.22); if (dir) M.rockDir = dir; M.rock = k; }
  }
  A.loops(L);
}

// ---------------------------------------------------------------- June (Enhanced): weather and seasons (22 Dec)
// weather.js works out the weather from June's date and draws it; these are the game's hooks.
function weather(now) {
  const X = window.JuneWeather; if (!X) return null;
  X.force.kind = (S && S.dev && S.dev.wx) || null; X.force.season = (S && S.season) || null;
  return X.at(juneDate(now));
}
const wxLight = (L, now) => window.JuneWeather && JuneWeather.on ? JuneWeather.light(L, weather(now)) : L;
let wxLook = null;
function wxRoom(now) {          // the yard or porch in this season, as a room piece (null = as it was painted)
  if (!window.JuneWeather || !JuneWeather.on) return null;
  const k = wxLook = JuneWeather.look(S.view, weather(now)); if (window.JuneLight) JuneLight.setLook(S.view, k ? k.mask : null);
  return k ? wxPiece(k.bg, true) : null;
}
function wxPiece(p, isRoom) { if (!p.r.wx) { p.r.wx = p.c; p.r.room = isRoom; } return p.r; }
const wxBare = b => wxLook && S.view === "porch" ? wxPiece(wxLook.bare(b[5], b[6]), false) : null;
// wash weather: nothing falling, no snow lying. What hangs on the line is settled when he looks at the yard, so it never vanishes
const washDay = now => { const w = weather(now); return !w || (!w.wet && w.ground < 0.1); };
// what she can do out there in this weather: nothing outdoors in the rain, no garden chair in the snow, no porch rocker in the cold
function wxFits(act, now) {
  const w = weather(now); if (!w) return !/^(rainsit|snow)/.test(act);
  if (act === "hangwash") return washDay(now);
  if (act === "yardsit") return !w.wet && !w.cold && w.cover < 0.6;
  if (act === "porchsit") return !w.wet && !w.cold;
  if (act === "rainsit") return w.kind === "rain" && w.wet && !w.cold;
  if (act === "snowwatch") return w.kind === "snow" && w.wet;
  if (act === "snowcatch") return w.kind === "snow" && w.wet && w.ground > 0.2;
  return true;
}
function wxPlan(act, now) { const w = weather(now); return !w || (/^(rainsit|snow)/.test(act) ? false : wxFits(act, now) || (!w.cold && !(w.wet && act !== "porchsit"))); }          // the morning plan: only rough
const wxShut = (view, spot, now) => { const w = view === "backyard" && weather(now); return !!w && ((w.wet && w.kind !== "snow") || (spot === "sit" && (w.wet || w.ground > 0.1))); };
// Her pictures in the coat are drawn ahead on winter days. If they aren't there yet when she's to go out (the first time only), she's
// still buttoning it up and comes a few seconds later: never seen out there in her dress.
const coatSpec = m => { const o = stageOutfit("wintercoat"); return { move: m, yaw: 0, outfit: o.outfit, set: o.set, hose: o.hose, tier: stageOf(S.love).tier, phys: stagePhys(), wear: undefined }; };
const coatNeeds = (p, there) => ["walk_away", "stand_B"].concat(there ? ["idle"] : [], there && STAGE_ACT[p.act] ? [STAGE_ACT[p.act]] : []);          // there: already standing out there when he looks; else she walks in, and holds still until the rest is drawn
let coatFrom = 0;
function coatWait(p, now, there) {
  if (p.outfit !== "wintercoat" || !on3D()) { coatFrom = 0; return false; }
  const left = coatNeeds(p, there).filter(m => !JS3.want(coatSpec(m), true)).length;
  if (!left) { coatFrom = 0; return false; }
  if (!coatFrom || now < coatFrom) coatFrom = now;
  return now - coatFrom < 45000;
}
function coatAhead(now) { if (on3D() && wxCoat(now)) for (const m of ["walk_away", "stand_B", "idle", "walk_toward", "look_snow"]) JS3.want(coatSpec(m), false); }
const COAT_WORDS = "camel wool coat, red knit hat, scarf and mittens, warm stockings and fleece-topped boots";
const wxCoat = now => { const w = weather(now); return !!w && w.cold; };
const wxTooCold = () => { const w = weather(clock()); return !!w && (w.cold || w.wet); };
// in words, for her chat and her thoughts
const WX_SEASON = { spring: "Spring: blossom on the trees, tulips by the fence, daisies in the grass", summer: "Summer: everything's green, flowers by the fence", autumn: "Autumn: the trees are red and gold, leaves all over the lawn, chrysanthemums on the porch", winter: "Winter: bare trees, cold; a little potted evergreen by the front door" };
function wxText(now, chat) {
  const w = weather(now); if (!w) return "nothing special.";
  const { min } = juneInfo(now), night = min < H(6) || min >= H(20, 30), n = JuneWeather.coming(juneDate(now)), h = m => `${(Math.round(m / 60) % 12) || 12} ${m >= 1430 ? "tonight" : m < 720 ? "in the morning" : m < 1020 ? "in the afternoon" : "in the evening"}`;
  const sky = w.wet ? { rain: "it's raining", storm: "there's a thunderstorm, with heavy rain", snow: "it's snowing softly" }[w.kind] : w.cover > 0.5 ? "grey and overcast, dry" : night ? "a clear night" : "clear and bright";
  const lying = w.ground > 0.7 ? ", and snow lies over everything" : w.ground > 0.1 ? ", with a dusting of snow on the ground" : w.cold ? ", no snow on the ground" : "";
  const next = n && !n.on ? ` The radio forecast says ${n.kind === "storm" ? "thunderstorms" : n.kind} from about ${h(n.from)}.` : n && n.on && n.to < 1430 ? ` The radio says it should stop around ${h(n.to)}.` : "";
  const rule = !chat ? "" : (w.wet && w.kind !== "snow" ? " You won't go out in the backyard in this (your hair, your shoes); the front porch has a roof, so that's fine. No wash on the line today: you've brought it in." : w.cold || w.wet ? ` Before you go outside you put on your ${COAT_WORDS}, and you take them off at the door when you come in. You're snug in them, and happy to stay out a little while, but your nose gets cold.${w.ground > 0.1 || w.wet ? " The wash dries indoors, and the garden chair has snow on it." : ""}` : "") + (w.cold || w.wet ? " Going outside in a private outfit is out of the question in this weather: if he asks, laugh and say you'd catch your death." : "") + " Never say the weather is anything else, and only bring it up when it fits.";
  return `${WX_SEASON[w.season]}. Right now ${sky}${lying}.${next}${rule}`;
}
// he comes to her and it's like this out: now and then the first thing she says is about the weather (once a day for each kind)
function wxHello(p) {
  const now = clock(), w = weather(now); if (!w || !window.JuneWX || !p.awake || p.busy || ["bedtime", "getready", "welcome", "playful", "sunday", "rainsit", "snowwatch", "snowcatch"].includes(p.act)) return false;
  const k = p.outfit === "wintercoat" ? "coat" : w.wet ? w.kind : w.ground > 0.7 ? "lying" : w.cover > 0.5 || w.season === "winter" ? null : w.season; if (!k) return false;
  const id = dayOf(now) + k, seen = S.wx || (S.wx = {}); if (seen.said === id || (!w.wet && k !== "coat" && Math.random() > 0.35)) return false;
  seen.said = id; sayAll(steps(pickFrom("wx_hello_" + k, JuneWX.hello[k]))); return true;
}
// which dates the weather allows (the walk goes on in the snow; what's indoors is always fine)
function wxDate(id, now) {
  const w = weather(now); if (!w || !["walk", "drive", "picnic", "drivein"].includes(id)) return null;
  if (w.wet && w.kind !== "snow") return "Not in the rain. Somewhere with a roof?";
  if (id === "drivein" && w.wet) return "Not while it's snowing: the top's down.";
  if (w.cold && id === "drive") return "Too cold with the top down. When spring comes!";
  if (w.cold && id === "picnic") return "Too cold for a picnic. When spring comes!";
  return null;
}
// the season and weather of a date are settled as they leave the house: { season, ground, snow }
function wxDateLook(now) { const w = weather(now); return w ? { season: w.season, ground: w.ground, snow: w.wet && w.kind === "snow", kind: w.wet ? w.kind : w.cover > 0.5 ? "cloudy" : "clear" } : null; }
function dateLookKey(id) {
  const w = S.date && S.date.wx; if (!w) return id;
  const k = id + "_" + (w.season === "winter" ? (w.ground > 0.3 || w.snow ? "snow" : "winter") : w.season); return dateArt && dateArt[k] && dateSheets[k] ? k : id;
}
function wxDateText() {
  const w = S.date.wx; if (!w) return "";
  const o = ["walk", "drive", "picnic"].includes(S.date.id), snowy = w.season === "winter" && (w.ground > 0.3 || w.snow);
  const look = !o ? "" : { spring: " It's spring: pink blossom on the trees.", summer: " It's a summer day.", autumn: " It's autumn: the leaves are red and gold.", winter: snowy ? " It's winter: snow on the roofs, the bare branches and the ground." : " It's winter: the trees are bare." }[w.season];
  return `.${look} Outside it's ${{ rain: "raining", storm: "storming", snow: "snowing softly", cloudy: "overcast", clear: "clear" }[w.kind]}${w.season === "winter" ? " and cold" : ""}. If anything above doesn't fit the season, go by the season`;
}
function wxDateFront(id, now, A) { const w = S.date.wx; if (w && window.JuneWeather && ["walk", "drive", "picnic"].includes(id)) JuneWeather.date(ctx, w, now, id === "walk" ? [0.86, 0.80, 0.98] : [1, 1, 1]); }
let wxWas = null;
const wxUnseen = now => !!wxWas && !wxWas.wet && now - wxWas.t < 5 * MIN;          // the first drops: wxTick hasn't seen them yet, so she's still where she was and can say something
function wxTick(now) {
  const w = weather(now); if (!w || !S || S.date) { wxWas = null; return; }
  const was = wxWas; wxWas = { wet: w.wet, kind: w.kind, t: now };
  const B = S.brain, here = herHere(), quiet = here && !dlg.cur && !dlg.queue.length && !menu && !chatOn && !fade && !sceneOn(now) && plan(now).awake;
  const began = was && !was.wet && w.wet && now - was.t < 5 * MIN, tell = (k, L) => { if (here && !dlg.cur && !dlg.queue.length && !fade && !chatOn && vis.view === S.view) sayAll(steps(pickFrom("wx_" + k, L))); };
  if (washSaving(now)) return;
  if (B && B.cur && now < B.cur.until && !wxFits(B.cur.act, now)) {          // it has started: in she goes, and she thinks of something else to do
    const wash = B.cur.act === "hangwash"; if (began) tell("dash", JuneWX.dash[w.kind === "snow" ? (wash ? "snow" : "rain") : wash ? "wash" : "rain"].filter(l => w.kind !== "snow" || wash)); if (wash && began && washing()) { washSave(now); return; }
    B.cur = null; save(); return; }
  if (B && B.pos && now < B.pos.until && wxShut(B.pos.view, B.pos.spot, now)) { if (began && w.kind !== "snow") tell("dash", JuneWX.dash.rain); B.pos = null; save(); return; }
  if (S.called && now < S.called.until && wxShut(S.called.view, "stand", now)) { if (began) tell("dash", JuneWX.dash.rain); S.called = null; save(); return; }
  if (began && quiet && JuneWX.start[w.kind] && vis.act !== "asleep") { S.wx = S.wx || {}; S.wx.said = dayOf(now) + w.kind; tell("start_" + w.kind, JuneWX.start[w.kind]); }
}
const washIn = { v: null, t: 0, in: false };
function washTakenIn(now) {
  const away = performance.now() - washIn.t > 1500 || washIn.v !== S.view; washIn.t = performance.now(); washIn.v = S.view;
  if (away) washIn.in = !washDay(now);
  return washIn.in;
}
function wxBack(now, LT) { if (window.JuneWeather && JuneWeather.on) JuneWeather.back(ctx, S.view, weather(now), LT && LT.L, now); }
function wxFront(now, LT) { if (window.JuneWeather && JuneWeather.on) JuneWeather.front(ctx, S.view, weather(now), LT && LT.L, now, juneInfo(now).min); }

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
  if (SH.ph === "meet" && !["called", "rummy", "tablegame", "bedtime", "asleep"].includes(act)) return { act: "fresh", a: { doing: "fresh from her shower", face: "beaming" }, view: SH.meet, spot: "stand" };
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


// June's own mind (own.js) reads the game through this
JuneOwn.join({ bodyNow, DAY_NAMES, HOUR, MIN, MONTHS, OUT_ASK, available, brain, budgetLeft, cleanName, clock, ctxFor, dateCost, dateWhy, datedToday, dayOf, doingOf, drawLine, dressCtx, enh, fadeBlocked, fillIn, fillTokens, fillWords, fits, fitting, fmtTime, hash32, herHere, himName, holOwn, holState, holToday, hourTxt, juneDate, juneInfo, keywords, memsArr, on3D, outfitOwned, overlap, pickFrom, plan, poolOf, radio, refreshBrain, rulesPick, save, schedNow, scheduleFor, shopWearing, showToast, stationsNow, steps, todayLog, trueThoughts, untrue, weather, wxFits, wxPlan, wxShut,
  sayBeats: bs => { turnRound(clock(), null); sayAll(bs.map(b => [b.face, b.say, ""])); }, again: m => chatSend(m, true), chatting: () => chatOn && !!document.getElementById("chatIn").value.trim(),
  calm: () => !S.frozen && !S.date && !fade && !dlg.cur && !dlg.queue.length && !menu && !chatBusy && !carry && !reactPending && !rummyOn() && !tableOn() && !held(clock()) && (!vis || vis.mode === "idle"),
  get S() { return S; }, get vis() { return vis; }, get sampleFn() { return sampleFn; }, get sampleChecked() { return sampleChecked; }, get gameNo() { return gameNo; } });

boot().catch(e => {
  console.error("boot failed", e);
  const L = document.getElementById("loading"); if (!L) return;
  L.textContent = "";
  const m = document.createElement("div"); m.textContent = "June couldn't load: " + (e && e.message || e); L.appendChild(m);
  const b = document.createElement("button"); b.textContent = "Try again"; b.onclick = () => location.reload(); L.appendChild(b);
});
if ("serviceWorker" in navigator && window.top === window.self && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
}
