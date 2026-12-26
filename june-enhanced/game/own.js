// June (Enhanced): June's own mind (24 Dec). She talks, thinks, plans and remembers without Claude.
// Two parts, both on window.JuneOwn:
//  1. link + ask(): every question the game has for Claude goes through ask(kind, prompt, options, facts). Claude answers when he can;
//     when he can't (no Claude here, his plan's limit reached, too slow, switched off), mind(kind, facts) answers instead,
//     in the SAME JSON Claude would send, so the game acts on it exactly the same way.
//  2. mind(): chat and date = understand(what he typed) -> her words + what she does; think, plan, catchup, tidy, invent.
// What she can say is in own_lines.js. own_words.json (made offline from spaCy's MIT word vectors) lets her recognise a
// thing said in other words than the examples there. It reads the game's own state (S, clock(), ctxFor()...) directly.
"use strict";
window.JuneOwn = (() => {
let G = null, DAY_NAMES, HOUR, MIN, MONTHS, OUT_ASK, available, brain, budgetLeft, cleanName, clock, ctxFor, dateCost, dateWhy, datedToday, dayOf, doingOf, drawLine, dressCtx, enh, fadeBlocked, fillIn, fillTokens, fillWords, fits, fitting, fmtTime, hash32, herHere, himName, holOwn, holState, holToday, hourTxt, juneDate, juneInfo, keywords, memsArr, on3D, outfitOwned, overlap, pickFrom, plan, poolOf, radio, refreshBrain, rulesPick, save, schedNow, scheduleFor, shopWearing, showToast, stationsNow, steps, todayLog, trueThoughts, untrue, weather, wxFits, wxPlan, wxShut;          // the game's own parts (game.js hands them over: JuneOwn.link)
const join = g => { G = g; ({ DAY_NAMES, HOUR, MIN, MONTHS, OUT_ASK, available, brain, budgetLeft, cleanName, clock, ctxFor, dateCost, dateWhy, datedToday, dayOf, doingOf, drawLine, dressCtx, enh, fadeBlocked, fillIn, fillTokens, fillWords, fits, fitting, fmtTime, hash32, herHere, himName, holOwn, holState, holToday, hourTxt, juneDate, juneInfo, keywords, memsArr, on3D, outfitOwned, overlap, pickFrom, plan, poolOf, radio, refreshBrain, rulesPick, save, schedNow, scheduleFor, shopWearing, showToast, stationsNow, steps, todayLog, trueThoughts, untrue, weather, wxFits, wxPlan, wxShut } = g); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = t => String(t).replace(/^./, m => m.toUpperCase());
const own = () => fillIn(G.S.own || (G.S.own = {}), { pend: null, asked: {}, facts: {}, said: [], rest: null, limitAt: 0, moves: 0 });

// ================================================================ 1. Claude, when he can
// link.state: "" not looked yet, "none" no Claude here (or he said no), "ok", "rest" his limit is reached for now
const link = { gone: "", okOnce: false, told: 0, slow: 0 };
const PERMANENT = ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"];
const REST_LIMIT = [30, 60, 120, 180], REST_SHORT = [2, 5, 15, 30], SAVE_MS = 12 * 3600e3;          // minutes she waits before trying him again
const choseOwn = () => !!enh().ownWords;
function resting() { const r = own().rest; return !!r && Date.now() < r.until && Date.now() > r.at - 60e3; }
// may Claude be asked right now? After a limit, what's left is kept for talking: her thoughts and reactions use her own words a while
function up(kind) {
  if (!G.sampleFn || choseOwn() || link.gone || resting()) return false;
  if (kind === "chat" || kind === "date" || kind === "invent") return true;
  if (Date.now() - own().limitAt < SAVE_MS) return false;
  return kind === "react" || budgetLeft() > 0;
}
function failed(e, kind) {
  const c = e && e.code, o = own();
  if (PERMANENT.includes(c)) { link.gone = c; status(); return; }
  if (c === "rate_limited") {
    const lim = e.reason === "usage_limit", again = o.rest && Date.now() - o.rest.until < 3600e3 ? o.rest.n + 1 : 0, t = lim ? REST_LIMIT : REST_SHORT;
    if (lim) o.limitAt = Date.now();
    o.rest = { at: Date.now(), n: again, lim, until: Date.now() + t[Math.min(again, t.length - 1)] * 60e3 };
    if ((kind === "chat" || kind === "date") && Date.now() - link.told > 3600e3) { link.told = Date.now(); showToast("Claude needs a rest, so June is using her own words.", 5000); }
    status(); return;
  }
  if (c === "timeout" || c === "upstream_error" || c === "session_expired") { if (++link.slow >= 2) { link.slow = 0; o.rest = { at: Date.now(), n: 0, lim: false, until: Date.now() + 3 * 60e3 }; status(); } }
}
// the game's (and the mini-games') way to Claude: the same function as before, except that it knows when he's resting
function wrap(f) {
  return f && ((...a) => {
    if (choseOwn() || link.gone || resting()) return Promise.reject({ code: "rate_limited", own: true });
    return f(...a).then(r => { link.okOnce = true; link.slow = 0; if (own().rest) { own().rest = null; status(); } return r; }, e => { if (!(a[1] && a[1].signal && a[1].signal.aborted)) failed(e, a[1] && a[1].kind); throw e; });
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
// never fails: { text, own } (own = her own words). prompt: a string, or a function that writes it (only run when Claude is asked)
async function readyFor(x) {
  if (!x.msg) return; const S = window.JuneSense; if (S && !S.ready) await Promise.race([sense(), wait(6000)]);
  readBook(); const all = partsOf(x.msg).map(norm); await feel([norm(x.msg), ...(all.length > 1 ? all.slice(0, 4) : [])]);
}
async function ask(kind, prompt, opts, x) {
  const game = G.gameNo, talk = kind === "chat" || kind === "date", t0 = Date.now(), over = new Promise(() => {});
  if (talk && !G.sampleChecked) for (let i = 0; i < 20 && !G.sampleChecked; i++) await wait(200);          // still finding out whether he's here
  if (up(kind)) {
    const p = typeof prompt === "function" ? prompt() : prompt, ms = talk ? (link.okOnce ? 25e3 : 60e3) : 45e3;          // (the very first time a card asks him whether Claude may answer)
    let timer; const { signal, ...rest } = opts || {}, ctl = new AbortController();
    if (signal) signal.addEventListener("abort", () => ctl.abort());
    try {
      const r = await Promise.race([G.sampleFn(p, Object.assign({ signal: ctl.signal }, rest)), new Promise((_, no) => { timer = setTimeout(() => no({ code: "timeout" }), ms); })]);
      clearTimeout(timer); if (game !== G.gameNo) return over;
      if (r && String(r.text || "").trim() && talk && x && x.msg) { heed(x.msg, clock()); if (kind === "chat") keepAnswer(x.msg, r.text); }
      if (r && String(r.text || "").trim()) return Object.assign({ prompt: p }, { text: r.text });
    } catch (e) { clearTimeout(timer); if (game !== G.gameNo) return over; if (e && e.code === "timeout") { failed(e, kind); try { ctl.abort(); } catch (q) {} } else if (e && e.code === "rate_limited" && !e.own) failed.last = e; if (talk) toldOnce(); }
  }
  if (game !== G.gameNo) return over;
  if (talk) { await words(); await readyFor(x || {}); if (game !== G.gameNo) return over; const left = 650 + Math.random() * 700 - (Date.now() - t0); if (left > 0) await wait(left); }          // she takes a moment, as people do
  if (game !== G.gameNo) return over;
  let j; try { j = mind(kind, x || {}); } catch (e) { console.warn("June's own words", kind, e); j = kind === "chat" || kind === "date" ? { beats: [{ face: "bashful", say: "I lost my thread just now. Say it again?" }] } : {}; }
  if (j.next) own().next = { msg: j.next, at: clock() };
  ask.last = { kind, j }; return { text: JSON.stringify(j), own: true };
}
function toldOnce() { if (own().rest && own().rest.lim && Date.now() - link.told > 3600e3) { link.told = Date.now(); showToast("Claude needs a rest, so June is using her own words.", 5000); } }
// Settings > June: who writes her words, and how that stands
function status() {
  const $ = id => document.getElementById(id); if (!$("chatStatus") || !G.S) return;
  if ($("ownWords")) $("ownWords").value = choseOwn() ? "own" : "claude";
  let t;
  if (choseOwn()) t = "June uses the game's own words. Nothing is asked of Claude.";
  else if (resting() && own().rest.lim) t = `Your Claude limit is used up for now, so June uses her own words. Claude is tried again at ${new Date(own().rest.until).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`;
  else if (resting()) t = "Claude is slow to answer just now, so June uses her own words for a few minutes.";
  else if (link.gone === "not_granted") t = "Claude wasn't allowed to answer, so June uses her own words. Open the game again to be asked again.";
  else if (link.gone || (!G.sampleFn && G.sampleChecked)) t = "Claude can't be reached here, so June uses her own words.";
  else if (Date.now() - own().limitAt < SAVE_MS) t = "Claude answers what you say. Her thoughts use her own words for now, to save your Claude limit.";
  else t = "When Claude can't answer, June uses her own words.";
  $("chatStatus").textContent = t;
}

// ================================================================ 2. understanding him
let W = null, wordsBusy = null;
const unb64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function words() {          // the word list, fetched once; without it she still knows every pattern and example by its words
  if (W || wordsBusy === "no") return Promise.resolve(W);
  return wordsBusy || (wordsBusy = Promise.race([fetch("own_words.json").then(r => { if (!r.ok) throw 0; return r.json(); }), wait(8000).then(() => { throw 0; })]).then(setWords).catch(() => { wordsBusy = null; return null; }));
}
function setWords(j) {
  const list = j.w.split(" "), at = new Map(list.map((w, i) => [w, i])), n = new Uint8Array(list.length);
  for (let i = 0; i < list.length; i++) n[i] = (parseInt(j.n[i >> 2], 16) >> (3 - (i & 3))) & 1;
  W = { d: j.d, list, at, sif: unb64(j.s), v: new Int8Array(unb64(j.v).buffer), n }; book = null; return W;
}
const SLANG = { u: "you", ur: "your", r: "are", im: "i'm", ive: "i've", ill: "i'll", id: "i'd", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't", havent: "haven't",
  whats: "what's", wheres: "where's", hows: "how's", whos: "who's", thats: "that's", theres: "there's", its: "it's", youre: "you're", ya: "you", youve: "you've", youll: "you'll", theyre: "they're", lets: "let's", wanna: "want to", gonna: "going to", gotta: "got to", gimme: "give me", lemme: "let me", kinda: "kind of", sorta: "sort of", dunno: "don't know",
  pls: "please", plz: "please", thx: "thanks", ty: "thanks", thnx: "thanks", bc: "because", cuz: "because", cause: "because", rn: "right now", idk: "i don't know", ily: "i love you", omg: "oh my god", gn: "good night", gm: "good morning", wyd: "what are you doing", hbu: "how about you", wbu: "how about you", hru: "how are you", tonite: "tonight", luv: "love", tv: "television", telly: "television", sofa: "couch", mom: "mother", mum: "mother", dad: "father", fav: "favorite", fave: "favorite", favourite: "favorite", colour: "color", cannot: "can't", n: "and", tho: "though", ok: "okay", k: "okay", kk: "okay", tmrw: "tomorrow", tmr: "tomorrow", bday: "birthday", nite: "night", goodnite: "goodnight", mornin: "morning", evenin: "evening", nothin: "nothing", doin: "doing", goin: "going", feelin: "feeling", lookin: "looking", thinkin: "thinking", workin: "working", somethin: "something", ma: "ma", ol: "old", em: "them", til: "until", abt: "about", ppl: "people", smth: "something", sth: "something", btw: "by the way", aint: "ain't" };
const PETS = "honey|hon|hun|sweetheart|sweetie|darling|dear|dearest|baby|babe|love|my love|doll|dollface|sugar|sweetpea|sweet pea|angel|beautiful|gorgeous|princess|kitten|june|junie|juney|june bug|junebug|wife|wifey|my dear|my darling|ma'am|mrs|missy|toots|buttercup|cutie|pumpkin|cupcake";
// her pet names, taken off before he's understood: after a comma, at the start, or (the plain ones) at the very end
const PETS_RX = [new RegExp(`,\\s*(?:my )?(?:${PETS})\\s*(?=[.!?,]|$)`, "g"), new RegExp(`^(?:my )?(?:${PETS})\\s*,\\s*(?=\\w)`)];
const PET_START = new RegExp(`^((?:(?:well )?(?:hey|hi|hello)(?: there)?|oh|yes|no|sorry|thanks|thank you|please|good morning|good evening|good night|goodnight) )(?:my )?(?:${PETS})( |$)`), PET_LEAD = /^(?:honey|hon|sweetheart|sweetie|darling|dear|june|junie|babe|baby) (?=\w+ \w)/;
const PET_END = /(\w+) (?:my )?(?:honey|hon|hun|sweetheart|sweetie|darling|dear|june|junie|babe|baby)$/, PET_KEEP = /^(the|a|an|my|is|are|like|you're|so|some|of|for|with|love|have|want|no|our|little|you|am|be|about|and|than|or|oh)$/;
const LEAD_RX = /^(?:oh|so|well|um|uh|hmm+|ah|aww*|okay|alright|anyway|hey|listen|look|say|you know|by the way|and|but|actually|honestly|also|then|now|please|just|just wondering|i was wondering|i wonder|i think|i guess|i mean|maybe) (?=\w+ \w)/;
const TYPO_SKIP = new Set("kowalski henderson peabody tuttle gibbs como".split(" "));
let known = null;          // every word she has an answer for is spelled right already
function editOne(w) {          // one slip of the thumb: the commonest known word one edit away
  if (!known) known = new Set(("riddle riddles trivia quiz charades spell capital coin dice scissors remind reminder knock guess guessing spy " + OWN_KNOW + " " + OWN_TALK + OWN_TALK4 + " " + OWN_TALK2 + OWN_TALK3 + OWN_TOPICS + OWN_LIKES.yes + " " + OWN_LIKES.no + " " + [...DO_ACTS, ...DO_ACTIVITY, ...DO_PLACE, ...DO_BODY, ...OUTFIT_WORDS, ...DATE_WORDS, ...FETCH_WORDS].map(d => d[0].source.replace(/\\b/g, " ")).join(" ")).toLowerCase().match(/[a-z]{4,}/g));
  if (!W || w.length < 4 || known.has(w) || W.at.has(w) || TYPO_SKIP.has(w) || /'/.test(w)) return w;
  const abc = "abcdefghijklmnopqrstuvwxyz", got = [], name = (enh().name || "").toLowerCase(); if (w === name) return w;
  const add = c => { const i = W.at.get(c); if (i !== undefined && i < 9000) got.push(i); };
  for (let i = 0; i <= w.length; i++) {
    const a = w.slice(0, i), b = w.slice(i);
    if (b) add(a + b.slice(1));
    if (b.length > 1) add(a + b[1] + b[0] + b.slice(2));
    for (const c of abc) { if (b) add(a + c + b.slice(1)); add(a + c + b); }
  }
  return got.length ? W.list[Math.min(...got)] : w;
}
function norm(t) {
  t = String(t).toLowerCase().trim(); for (const x of PETS_RX) t = t.replace(x, "");
  t = t.replace(/[‘’ʼ`´]/g, "'").replace(/[“”"]/g, " ").replace(/\*([^*]+)\*/g, " $1 ").replace(/[^a-z0-9' ?!:-]/g, " ").replace(/[!?:]+/g, " ").replace(/(^| )'+|'+( |$)/g, "$1 $2").replace(/-/g, " ").replace(/([a-z])\1{2,}/g, "$1$1").replace(/\s+/g, " ").trim();
  t = t.split(" ").map(w => SLANG[w] || w).map(w => w.includes(" ") ? w : editOne(w)).join(" ");
  const full = t;
  t = t.replace(PET_START, "$1").trim().replace(PET_LEAD, "").replace(PET_END, (m, w) => PET_KEEP.test(w) ? m : w);
  for (let i = 0; i < 2; i++) t = t.replace(LEAD_RX, "");
  t = t.replace(/^(?:i was |i'm |i've been )?(?:just )?thinking (?:that )?(?:maybe )?(?=(?:we|you) (?:could|should|might|can)\b)/, "").replace(/^(we|you) (might|could maybe) (?=\w)/, "$1 could ");
  t = t.replace(/ (please|then|though|too much|right now|for me please|or something|or anything)$/, (m, w) => /too much|right now/.test(w) ? m : "").trim();
  return t || full;
}
const toksOf = t => t.replace(/'(s|re|ll|ve|d|m)\b/g, " $1").split(/\s+/).filter(Boolean);
const DULL = new Set("a an the i you he she it we they me him her us them my your his our their is are was were be been am do does did have has had will would can could should shall may might must to of in on at for with from by about as and or but if so that this these those there here what who whom which when where why how not no yes s re ll ve d m t up down out off over just really very too much more some any all get got go going come let make know think say tell want like okay oh well now then than into because been being one thing things something anything lot bit little kind sort right way back again still even ever never always also only".split(" "));
const isQ = (raw, t) => /\?\s*$/.test(raw) || /^(what|who|whom|which|when|where|why|how|do|does|did|are|is|am|was|were|can|could|will|would|should|shall|have|has|may)\b/.test(t) || /^(what|who|where|how|when)'(s|re|d)\b/.test(t);
function vec(t) {
  if (!W) return null;
  const v = new Float32Array(W.d); let n = 0;
  for (const w of toksOf(t)) { const i = W.at.get(w); if (i === undefined) continue; const k = W.sif[i] / 255 + 0.02; n += k; for (let q = 0; q < W.d; q++) v[q] += k * W.v[i * W.d + q]; }
  if (!n) return null; let l = 0; for (const q of v) l += q * q; l = Math.sqrt(l) || 1; for (let q = 0; q < W.d; q++) v[q] /= l; return v;
}
const dot = (a, b) => { if (!a || !b) return 0; let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

// ---- the sense of a sentence (own_sense.js): worked out before understand() needs it, and kept. The examples' own are made beforehand (own_vecs.json)
const felt = new Map(); let exVecs = null, senseBusy = null;
const senseOf = t => (exVecs && exVecs.get(hash32(t))) || felt.get(t) || null;
function sense() {
  if (!window.JuneSense) return Promise.resolve(false);
  return senseBusy || (senseBusy = Promise.all([JuneSense.load(), exVecs ? 1 : fetch("own_vecs.json").then(r => { if (!r.ok) throw new Error("vecs " + r.status); return r.json(); }).then(j => { const v = new Int8Array(unb64(j.v).buffer), k = new Uint32Array(unb64(j.k).buffer); exVecs = new Map(); k.forEach((h, i) => exVecs.set(h, v.subarray(i * 384, i * 384 + 384))); book = null; })])
    .then(a => a[0]).catch(e => { console.warn("sense", e.message); senseBusy = null; return false; }));
}
async function feel(texts) {          // a little at a time, so the picture keeps moving
  if (!window.JuneSense || !JuneSense.ready) return;
  for (const t of texts) if (t && !felt.has(t)) { await wait(0); const v = JuneSense.vec(t); if (v) { if (felt.size > 600) felt.clear(); felt.set(t, v); } }
}
const near = (a, b) => { if (!a || !b) return 0; let s = 0, l = 0; const m = a.length; for (let i = 0; i < m; i++) { s += a[i] * b[i]; l += b[i] * b[i]; } return s / Math.sqrt(l || 1); };          // a: a felt one (length 1); b: either kind

// ---- the book: own_lines.js and own_more.js read into tables
let book = null;
const FACE = { n: "neutral", h: "happy", B: "beaming", b: "bashful", p: "pouty", a: "anxious", w: "wink", s: "surprised", k: "kiss", z: "sleepy", d: "down", "-": "note" };
// "h: Hello! // b: You." -> { beats, ask }
function lineOf(t) {
  const m = t.match(/\?>(\w+)\s*$/), beats = t.replace(/\?>\w+\s*$/, "").split(" // ").map(b => { const q = b.trim().match(/^([a-zA-Z-]): ([\s\S]*)$/); return q ? { face: FACE[q[1]] || "happy", say: q[2].trim() } : { face: "happy", say: b.trim() }; });
  return { beats, ask: m ? m[1] : null };
}
const REACT_FACE = { n: "neutral", h: "happy", B: "beaming", b: "bashful", p: "pouty", a: "anxious", w: "wink", s: "surprised", k: "kiss", z: "sleepy", d: "bashful" };
const SAID_KEEP = 400;          // how many of her own lines she remembers having said (as short numbers), so they don't come round again soon
const OWN_FOUND = ["h: There you are! // b: I hadn't lost you. I only wanted to look at you.", "b: I was just passing. // h: I wasn't. I came to see you.", "h: It got quiet over there. // b: So I brought myself to you.", "h: Here's where you've been hiding! // b: Room for one more?", "b: Don't mind me. // h: Well, mind me a little."];
// ================================================================ longer talks and her own small stories (own_talks.js)
let talks = null;
const tierFor = (l, t) => { const k = Object.keys(l).filter(q => /^\d$/.test(q)).map(Number).sort((a, b) => a - b); return k.includes(t) ? t : k.find(q => q > t) ?? k[k.length - 1]; };          // (a tier that isn't there would hide the fuller one below it: poolOf takes the two highest)
{          // the extra lines join the lists they belong to, once, as the game loads
  const T = { fall: OWN_FALL, do: OWN_DO, reflect: OWN_REFLECT, more: OWN_MORE, back: OWN_HELLO_BACK, think: OWN_THINK }; for (const k in T) for (const q in OWN_ADD[k]) (T[k][q] = T[k][q] || []).push(...OWN_ADD[k][q]);
  for (const id in OWN_REACT) { const a = ACTIONS.find(q => q.id === id); if (a && a.lines) for (const tier in OWN_REACT[id]) a.lines[tierFor(a.lines, +tier)].push(...OWN_REACT[id][tier].map(t => { const m = t.split(" // ").map(b => { const q = b.match(/^(\w): ([\s\S]*)$/); return [REACT_FACE[q[1]], q[2]]; }); return m.length > 1 ? m : m[0]; })); }
  // the big stock (own_stock.js)
  const beats = t => { const m = t.split(" // ").map(b => { const q = b.match(/^(\w): ([\s\S]*)$/); return [REACT_FACE[q[1]] || "happy", q[2]]; }); return m.length > 1 ? m : m[0]; };
  const into = (o, k, l) => { if (Array.isArray(o[k])) o[k].push(...l); else o[k] = l; };
  const plus = (o, k, l) => { o[k] = (o[k] || []).concat(l); };          // (the holidays' own lists)
  for (const part of (OWN_STOCK + OWN_HOL).split(/^# /m).slice(1)) {
    const [head, ...rows] = part.trim().split("\n"), [kind, id, tier] = head.split(" ");
    if (kind === "greet") into(GREET, id, rows.map(beats)); else if (kind === "home") into(GREET_HOME, id, rows.map(beats)); else if (kind === "think") into(OWN_THINK, id, rows); else if (kind === "diary") into(OWN_DIARY, id, rows);
    else if (kind === "back") into(OWN_HELLO_BACK, id, rows); else if (kind === "feel") into(OWN_FEEL_BACK, id, rows); else if (kind === "found") OWN_FOUND.push(...rows);
    else if (kind === "react") { const a = ACTIONS.find(q => q.id === id); if (a && a.lines) a.lines[tierFor(a.lines, +tier)].push(...rows.map(beats)); }
    else if (kind === "day") into(HOL_DAY, id, rows.map(beats)); else if (kind === "on" || kind === "near") plus(OWN_YEAR[kind], id, rows); else if (kind === "missed") HOL_MISSED.push(...rows.map(beats));
    else if (kind === "hello" || kind === "eve" || kind === "gift") { const m = rows.map(beats); if (HOLIDAYS[id]) plus(HOLIDAYS[id], kind, m); else if (kind !== "gift") XMAS_LINES[id === "christmas" && kind === "hello" ? "day" : "eve"].push(...m); }
  }
}
function talkBook() {
  if (talks) return talks;
  const by = {}, hooks = {}, arcs = {}, out = []; let c = null;
  for (const l of OWN_TALKS.split("\n")) {
    let m; if (!l.trim()) continue;
    if (l.startsWith("# ")) { const [id, love, title] = l.slice(2).split("|").map(s => s.trim()); c = by[id] = { id, love: +love || 0, title, n: {}, arc: null, cue: false }; out.push([c, []]); }
    else if (/^[~!?] /.test(l)) { c.cue = true; out[out.length - 1][1].push(l); }
    else if ((m = l.match(/^% (\w+)(?::(\w+))? > (\w+)$/))) (hooks[m[1]] = hooks[m[1]] || []).push({ id: c.id, tone: m[2] || "", n: m[3] });
    else if ((m = l.match(/^\$ (\w+) (\d+) \| (.*)$/))) { c.arc = m[1]; c.ch = +m[2]; c.recap = m[3]; (arcs[m[1]] = arcs[m[1]] || [])[c.ch - 1] = c.id; }
    else if ((m = l.match(/^(\w+)(?:\[(!?\w+)\])? ([=&>]) (.*)$/))) {
      const N = c.n[m[1]] = c.n[m[1]] || { says: [], back: [], go: [] };
      if (m[3] === "=") N.says.push({ t: m[4], f: m[2] || "" }); else if (m[3] === "&") N.back.push(m[4]);
      else { const b = m[4].match(/^(.+): (\w+)((?: \| (?:\^|\+).+)*)$/), g = { to: b[2], kinds: [], rx: null, mem: "", flag: "" }; for (const k of b[1].match(/\/(?:\\.|[^\/])+\/|[a-z*]+|\^\([^,]*/g) || []) if (k[0] === "/") g.rx = new RegExp(k.slice(1, -1)); else g.kinds.push(k);
        for (const e of b[3].split(" | ").slice(1)) if (e[0] === "^") g.mem = e.slice(1).trim(); else g.flag = e.slice(1).trim(); N.go.push(g); }
    } else throw Error("own_talks: " + l);
  }
  return talks = { by, hooks, arcs, intents: out.filter(([c, l]) => l.length).map(([c, l]) => `\n# ${c.id} | ${c.love}\n${l.join("\n")}\n= {${c.id}}`).join("") + "\n" };
}
const talksDone = () => own().talks || (own().talks = {}), fresh = (id, now, h) => !(now - (talksDone()[id] || -1e15) < h * HOUR);
// one step of a talk said; his answer to it is awaited when the step has anywhere to go
function talkSay(id, n, c, now, x) {
  const T = talkBook().by[id], N = T.n[n], F = life().f, ok = N.says.filter(l => !l.f || (l.f[0] === "!" ? !F[l.f.slice(1)] : F[l.f])), own_ = ok.filter(l => l.f), t = choose("tk_" + id + n, (own_.length ? own_ : ok).map(l => l.t), c, now);
  talksDone()[id] = now; const l = lineOf(t).beats; own().pend = N.go.length ? { id: "talk", at: now, tk: id, n, q: (l.filter(b => /\?/.test(b.say)).slice(-1)[0] || {}).say || "", off: 0 } : null;
  return l.map(b => ({ face: b.face, gesture: "none", say: fill(b.say, c, now, x), note: false }));
}
function talkStart(id, c, now, self) {          // he brings it up, or she does
  const T = talkBook().by[id]; if (T.arc) { life().told = now; if (now - life().at < 0) life().at = now; }
  if (!T.arc && !self && !/^t_(work|listen|good|rather|serial|supperplan|any|news)$/.test(id) && !fresh(id, now, 14)) return speak(choose("tk_again", OWN_TALKING.again, c, now), c, now);
  return talkSay(id, self && T.n["0"] ? "0" : "1", c, now);
}
function talkPick(now) {          // one they haven't had for longest; the tender ones wait for love
  const c = ctxFor(now), all = Object.values(talkBook().by).filter(T => !T.arc && T.n["0"] && !(T.love > 1 && c.tier < 1) && fresh(T.id, now, 72)); if (!all.length) return null;
  const last = T => talksDone()[T.id] || 0, first = Math.min(...all.map(last)), old = all.filter(T => last(T) === first); return pick(old.length ? old : all).id;
}
const YES_RX = /^(oh |well |um |hmm )*(yes|yeah|yep|yup|sure|of course|absolutely|definitely|always|i do|i did|i would|i have|i am|we would|we do|okay|ok|please|certainly|you bet|very|a little|a bit|sometimes|i think so|i guess|i suppose|probably|maybe|kind of|sort of)\b/;
const NO_RX = /^(oh |well |um |hmm |honestly )*(no|nope|nah|not|never|nothing|none|nobody|i don't|i didn't|i wouldn't|i haven't|i'm not|don't|neither|hardly)\b/;
const GO_RX = /^(oh |and |so |but |well )*(really|seriously|why( not)?|why('s| is) that|how so|how come|go on|and|then|then what|and then( what)?|what|who|like what|what (happened|next)( (then|next|after|to (him|her|them|it)))?|what (did|does|do) (he|she|they|you|it) (say|do|want|think)( (then|to that|about it))?|who (was it|is (he|she|that)|did it)|how did (it|that) (go|end|happen)|tell me( more| about it)?|do tell|i'm listening|keep going|continue|did (he|she|they|you|it)|was (he|she|it)|were they|is (he|she|it)|you did|he did|she did|no way|oh my( god| goodness)?|wow)( then| now)?$/;
function talkTurn(msg, x, P) {          // his answer to the step they're at -> her next step, or null (it was about something else)
  const T = talkBook().by[P.tk], N = T && T.n[P.n], t = norm(msg), now = clock(), c = Object.assign(ctxFor(now), x.date ? { here: true, awake: true, inBed: false, busy: false } : {}); if (!N || !c.awake || !t) return null;
  if (/\b(remind me|remember (that|to|this)|wake me|don't forget)\b/.test(t) || tooNew(msg)) return null;
  const hit = match(msg, t), id = hit && (hit.sure || hit.score > 0.9) ? hit.id : null; if (id === "crisis") return null;
  const ans = beats => ({ beats, action: "none", outfit: "none", date: "none", move: "none", activity: "none", radio: "none", body: "none", new_move: "none", love: 0, bold: false, remember: null, own: true, why: "" });
  if (YOU_RX.test(t) && !(t === "you" && !/\?/.test(msg))) { own().pend = Object.assign({}, P, { at: now }); const l = N.back.length ? N.back : OWN_MORE.you; return Object.assign(ans(speak(choose("tkb_" + P.tk + P.n, l, c, now), c, now)), { why: "talk:you" }); }
  const q = isQ(msg, t) || /\?\s*$/.test(msg), tn = tone(t), yes = YES_RX.test(t) || id === "yes" || id === "agree", no = !/^(not bad|no idea|no doubt)\b/.test(t) && (NO_RX.test(t) || id === "no"), go = GO_RX.test(t);
  let g = null;
  for (const b of N.go) if (b.rx && b.rx.test(t) && !(q && /^(can|could|will|would|do|did|are|is|what|when|where|who|how|why)\b/.test(t))) { g = b; break; }
  if (!g && /^(kiss|hug|come|sit|stand|dance|put|turn|play|wear|take|go|let's|make|give|show|bring|sing)\b/.test(t) && command(msg, t, c, now, x)) return null;
  if (!g && /^(please |can you |could you |will you )*(tell|teach|give|ask|show|read|sing|play) (me )?(a|an|some|something|another|the|your|about)\b/.test(t) && !/\b(more|rest|about (it|that|them|him|her))\b/.test(t)) return null;          // (he asked for something else)
  if (!g && id && (["insult", "bye", "goodnight", "gowork", "saucy", "changesubject", "sorry", "loveyou", "bereave", "lostjob", "hissick", "imkidding"].includes(id) && t.split(" ").length < 9)) return null;
  const pickK = k => N.go.find(b => b.kinds.includes(k));
  if (!g && go && (!q || t.split(" ").length < 6)) g = pickK("go") || pickK("yes") || pickK("*");
  if (!g && q && !/^(what|how) about\b/.test(t)) return null;
  if (!g && no) g = pickK("no"); if (!g && yes) g = pickK("yes"); if (!g && tn) g = pickK(tn === "good" ? "good" : "bad");
  if (!g) g = pickK("*"); if (!g) return null;
  const said = cut(msg.trim().replace(/^(?:(?:oh|well|um|hmm+|i think|i guess|probably|maybe|definitely|it'?s|it is|it was|it'?d be|it would be|that would be|i'?d say|i would say|i'?d (?:want|like|love|go to|wish for)(?: to)?|to|when|because|the first thing would be)[, ]+)+/i, ""), 110), a = ans(null);
  a.why = "talk:" + P.tk + ">" + g.to; a.love = P.n === "0" || P.n === "1" ? 1 : 0; if (g.flag) life().f[g.flag] = 1;
  if (g.mem && said.length > 1 && !(yes && said.split(" ").length < 3)) a.remember = { text: g.mem.replace("{q}", said), importance: 6 };
  a.beats = talkSay(P.tk, g.to, c, now, said.toLowerCase()); (own().heard = own().heard || []).push([t, now]); return a;
}
function talkBack(a, P, msg, x) {          // she answered something else in the middle of a talk: she goes back to it, once
  const O = own(), w = a.why || "", l = a.beats[a.beats.length - 1]; if (P.off || !P.q || !isQ(msg, norm(msg)) || (O.pend && O.pend.id !== "chatq") || O.play || a.action !== "none" || a.next || a.scripted || /^(do\b|crisis|insult|asleep|hesaid)/.test(w) || !l || a.beats.length > 3 || (a.beats.length < 2 && /\?$/.test(l.say)) || ["outfit", "date", "move", "activity", "radio", "body", "new_move"].some(k => a[k] !== "none")) return a;
  const now = clock(); if (/\?$/.test(l.say)) a.beats = a.beats.slice(0, -1); a.beats = a.beats.slice(0, 2).concat({ face: "happy", gesture: "none", say: pick(OWN_TALKING.back) + " " + fill(P.q.length > 85 ? P.q.split(/(?<=[.!?]) /).slice(-2).join(" ") : P.q, ctxFor(now), now), note: false }); O.pend = Object.assign({}, P, { at: now, off: 1 }); return a;
}
// ---- her own news: one small story at a time, a chapter every day or two
function life() { const O = own(), L = O.life || (O.life = { arc: null, ch: 0, at: 0, told: 0, done: [], f: {} }); L.f = L.f || {}; return L; }
function lifeNow(now) {          // the chapter it has got to
  const L = life(), A = talkBook().arcs; if (L.at > now + 5 * 24 * HOUR) L.at = now;
  if (!L.arc) { if (now < L.at) return null; let left = Object.keys(A).filter(k => !L.done.includes(k)); if (!left.length) { L.done = L.done.slice(-2); L.f = {}; left = Object.keys(A).filter(k => !L.done.includes(k)); } L.arc = pick(left); L.ch = 1; L.at = now; L.told = 0; }
  if (!A[L.arc]) { L.arc = null; L.at = now; return null; }
  if ((L.told && now - L.told > 17 * HOUR && dayOf(now) !== dayOf(L.told)) || (!L.told && now - L.at > 96 * HOUR)) {          // told, and slept on; or never told (Claude had other things to say)
    if (L.ch >= A[L.arc].length) { L.done.push(L.arc); L.arc = null; L.at = now + 30 * HOUR; return null; }
    L.ch++; L.at = now; L.told = 0;
  }
  return talkBook().by[A[L.arc][L.ch - 1]];
}
const lifeNews = now => { const T = lifeNow(now); return T && !life().told ? T : null; };          // something he hasn't heard yet
const recapOf = T => T.recap;
function lifeText(now) { const T = lifeNow(now); return T ? "News in your own life (it really happened; mention it if it fits, and don't add to it): " + lineOf(T.recap).beats.map(b => b.say).join(" ") : ""; }
const ARC_WORDS = { kow: /\b(cake pan|dent)\b|\bkowalski\b.*\b(speaking|mad|cross|angry|pan|made up)\b|\b(speaking|made up)\b.*\bkowalski\b/, let: /\b(alder|yellow curtains|mystery letter|piano (man|tuner))\b/, jin: /\b(jingle|soap (company|contest|flakes)|contest)\b/, sis: /\b(dot|dottie)\b|\byour sister\b.*\b(chicago|hair)\b/, cat: /\b(gerald|(kowalski'?s?|missing|the|that) cat|find the cat)\b/, book: /\b(your (library )?book|murder|greenhouse|whodunit)\b/, corn: /\b(betty|corner house|new neighbou?rs?)\b/, vio: /\b(violet|your (plant|leaf|cutting))\b/ };
function lifeAsk(t, now) {          // he asks after it by name
  const T = lifeNow(now), L = life(), k = Object.keys(ARC_WORDS).find(k => ARC_WORDS[k].test(t)); if (!k || !(/^(how|what|did|has|have|is|are|any|so|tell|who|where)\b/.test(t))) return null;
  if (T && L.arc === k) return T; return (L.done || []).includes(k) ? talkBook().by[talkBook().arcs[k].slice(-1)[0]] : null;
}
function readBook() {
  if (book) return book;
  const intents = [], asks = {}, openers = {}, topics = []; let c = null;
  let late4 = null;          // (the newest subjects: their own examples count there and nowhere else, and their patterns go first)
  const lines = (into, l) => { const m = l.match(/^=(<?)(\d?) ?(.*)$/); into.push({ lo: m[2] && !m[1] ? +m[2] : 0, hi: m[1] ? +m[2] : 9, t: m[3] }); };
  for (const l of (OWN_TALK + OWN_TALK2 + OWN_TALK3 + "\n@@4\n" + OWN_TALK4 + talkBook().intents).split("\n")) {
    if (l === "@@4") { late4 = new Set(); continue; }
    if (l.startsWith("# ")) { const [id, love, flags] = l.slice(2).split("|").map(s => s.trim()); c = { id, love: +love || 0, flags: flags || "", ex: [], rx: null, must: [], says: [], more: [], back: [], from: null }; intents.push(c); }
    else if (l.startsWith("~ ")) c.ex = l.slice(2).split(";").map(s => s.trim()).filter(Boolean).map(t => { const n = norm(t); return { t: n, v: vec(n), s: senseOf(n), q: isQ(t, n), k: new Set(toksOf(n)), mine: /\b(i|i'm|my|me)\b/.test(n), yours: /\b(you|your|you're|yourself)\b/.test(n) }; }), late4 && !/^[tl]_/.test(c.id) && (c.first = 0.06, c.ex.forEach(e => late4.add(e.t)));
    else if (l.startsWith("! ")) c.rx = new RegExp(l.slice(2));
    else if (l.startsWith("? ")) c.must.push(new RegExp(l.slice(2)));
    else if (l.startsWith("> ")) c.more.push(l.slice(2)); else if (l.startsWith("& ")) c.back.push(l.slice(2));
    else if (l.startsWith("@ ")) c.from = l.slice(2).trim();
    else if (l.startsWith("=")) lines(c.says, l);
  }
  for (const [text, into] of [[OWN_ASKS + OWN_ASKS2, asks], [OWN_OPENERS + OWN_OPENERS2, openers]]) for (const l of text.split("\n")) {
    if (l.startsWith("@ ")) { const [id, when] = l.slice(2).split("|").map(s => s.trim()); c = into[id] = { id, when: when || "", says: [], yes: [], no: [], other: [], back: [], mem: "" }; asks[id] = c; }
    else if (l.startsWith("=")) lines(c.says, l); else if (l.startsWith("+ ")) c.yes.push(l.slice(2)); else if (l.startsWith("- ")) c.no.push(l.slice(2)); else if (l.startsWith("* ")) c.other.push(l.slice(2)); else if (l.startsWith("& ")) c.back.push(l.slice(2)); else if (l.startsWith("^ ")) c.mem = l.slice(2);
  }
  for (const l of OWN_TOPICS.split("\n")) { const m = l.match(/^(\w+) \| (.*)$/); if (m) { c = { id: m[1], words: new Set(m[2].split(" ")), v: vec(m[2]), says: [] }; topics.push(c); } else if (l.startsWith("=")) lines(c.says, l); }
  { let it = null; const by = Object.fromEntries(intents.map(i => [i.id, i])); for (const l of OWN_SAYS.split("\n")) if (l.startsWith("# ")) { it = by[l.slice(2).trim()]; if (!it) throw Error("OWN_SAYS " + l); } else if (l.startsWith("=")) lines(it.says, l); }
  for (const it of intents) if (!it.first && it.id !== "crisis") it.ex = it.ex.filter(e => !late4.has(e.t));
  const L = OWN_LIKES;
  return book = { intents, byId: Object.fromEntries(intents.map(i => [i.id, i])), asks, openers, topics, yes: new Set(L.yes.split(" ")), no: new Set(L.no.split(" ")) };
}
// the best match for one sentence: { id, score, sure }
const SENSE_UP = 0.15;          // lifts a match by meaning onto the same scale as the old ones (0.77 and up counts)
const LATE = new Set(["goodgirl", "agree", "whatthink", "hisfine", "what", "yes", "no", "maybe", "laugh"]);          // short answers: only when they're the whole of it
function match(raw, t) {
  const B = readBook(), q = isQ(raw, t), hits = [];
  for (const it of B.intents) { const m = it.rx && t.match(it.rx); if (m) hits.push({ id: it.id, it, score: 1.2 + Math.min(0.5, m[0].length / Math.max(8, t.length) * 0.5) + (it.first || 0) + (it.id === "crisis" ? 9 : 0) - (LATE.has(it.id) && m[0].length < t.length * 0.8 ? 0.5 : 0) - (it.id === "goodnight" && /^how\b/.test(t) ? 1 : 0), sure: true }); }
  const fv = felt.get(t), v = fv ? null : vec(t), k = new Set(toksOf(t)), mine = /\b(i|i'm|my|me)\b/.test(t), yours = /\b(you|your|you're|yourself)\b/.test(t), content = [...k].filter(w => !DULL.has(w));
  if (q && (/^(when|what)('s| is) my (birthday|middle name|dog's name|cat's name|job|pet's name)\b|^how old am i\b|^what am i allergic to\b|^where am i from\b/.test(t)) && Object.keys(own().about || {}).length) return { id: "rememberq", it: B.byId.rememberq, score: 2, sure: true };
  if (q && /\bmy favou?rite\b/.test(t) && !/\b(about|of) (you|me|us)\b|\b(girl|gal|lady|wife|woman)\b/.test(t)) return { id: "rememberq", it: B.byId.rememberq, score: 2, sure: true };
  const fits_ = it => it.must.every(r => r.test(t));
  for (let i = hits.length; i--;) if (!fits_(hits[i].it)) hits.splice(i, 1);
  let top = 0;
  for (const it of B.intents) { if (!fits_(it)) continue; for (const e of it.ex) {
    if (e.t === t) { hits.push({ id: it.id, it, score: 2.1, sure: true }); break; }
    let same = 0; for (const w of k) if (e.k.has(w)) same += DULL.has(w) ? 0.35 : 1;
    let all = 0; for (const w of new Set([...k, ...e.k])) all += DULL.has(w) ? 0.35 : 1;
    let s;
    if (fv && e.s) {          // by meaning: 0.6 is "about the same thing", 0.8 "the same thing said differently"
      s = near(fv, e.s) * 0.9 + 0.1 * same / all - (q !== e.q ? 0.05 : 0) - (mine !== e.mine ? 0.05 : 0) - (yours !== e.yours ? 0.04 : 0); if (LATE.has(it.id)) s -= 0.12; if (it.id === "crisis" && s < 0.74) continue;
      if (s > top) top = s; if (s > 0.45) hits.push({ id: it.id, it, score: s + SENSE_UP, sure: false, by: s });
    } else {
      const cos = v && e.v ? dot(v, e.v) : 0; s = (v && e.v ? 0.62 * cos + 0.38 * same / all : same / all) - (q !== e.q ? 0.1 : 0);
      if (mine !== e.mine) s -= 0.05; if (yours !== e.yours) s -= 0.05; if (!content.length) s -= 0.25;
      if (LATE.has(it.id)) continue; if (s > 0.6) hits.push({ id: it.id, it, score: s, sure: false });
    }
  } }
  // a pattern that caught one word of something quite different: the meaning decides
  if (fv && top > 0.68) for (const h of hits) if (h.sure && h.score < 2 && h.id !== "crisis") { const mineTop = Math.max(0, ...h.it.ex.map(e => e.s ? near(fv, e.s) * 0.9 : 0)); if (mineTop < top - 0.17) h.score = Math.min(h.score, top + SENSE_UP - 0.01); }
  hits.sort((a, b) => b.score - a.score); const h = hits[0] || null;
  if (h && /^(hishappy|hisfine)$/.test(h.id) && /\b(not|isn't|wasn't|never|don't)\b|n't\b/.test(t) && !/\bnot bad\b|\bcan't complain\b/.test(t)) return { id: "hissad", it: B.byId.hissad, score: 1, sure: true };
  return h;
}

// ---- what he's talking about: the rarest thing-word in it
const NOT_THING = new Set("thing things way lot bit kind sort time times day today tonight tomorrow yesterday something anything everything nothing someone anyone everyone people one ones stuff guy man woman honey darling dear june god okay yeah thanks minute second moment hour week month year morning evening night afternoon part side place idea reason sense shit damn hell mr mrs one two three four five six seven eight nine ten love wife husband name question lol please".split(" "));
function thingIn(t) {
  let best = null, bs = 0; const T = toksOf(t);
  T.forEach((w, i) => {
    if (w.length < 3 || NOT_THING.has(w) || DULL.has(w)) return;
    const at = W ? W.at.get(w) : undefined; let s;
    const det = /^(the|a|an|my|your|our|his|her|some|new|old|big|little|this|that|of|about|with|to|on|in|at)$/.test(T[i - 1] || "");
    if (at === undefined) { if (!W || !/^[a-z]+$/.test(w) || !det) return; s = 0.6; } else { if (!W.n[at]) return; s = W.sif[at] / 255; }
    if (det) s += 0.35; if (i && T[i - 1] === "to" && !/^(the|my)$/.test(T[i - 1])) s -= 0.3;
    if (s > bs) { bs = s; best = w; }
  });
  if (!best) return null;
  const i = T.indexOf(best), before = T[i - 1]; if (before && W && W.at.has(before) && W.n[W.at.get(before)] && !NOT_THING.has(before) && !DULL.has(before) && before.length > 2) return before + " " + best;
  return best;
}
function topicOf(t, x) {
  const B = readBook(), T = toksOf(t); let best = null, bn = 0;
  for (const p of B.topics) { let n = 0; for (const w of T) if (p.words.has(w)) n++; if (n > bn) { bn = n; best = p; } }
  return best;
}

// ================================================================ what she can do when he asks
// [what he says, the game's own actions it may mean (first one open right now wins), what she says if none is]
const DO_ACTS = [
  [/\bkiss(es|ing)?\b.*\bcheek\b|\bpeck on\b|\bcheek\b.*\bkiss/, ["cheek"], "no_act"], [/\bkiss(es|ing)?\b.*\bhand\b/, ["kisshand", "hand"], "no_act"], [/\bkiss(es|ing)?\b.*\b(neck|collarbone)\b/, ["neck", "kiss", "cheek"], "no_kiss"],
  [/\bkiss(es|ing)?\b.*\bshoulder\b/, ["strap", "neck", "kiss", "cheek"], "no_kiss"], [/\bkiss(es|ing)?\b.*\b(nose|forehead)\b/, ["cheek", "boop"], "no_act"],
  [/\bmake out\b|\bfrench kiss\b|\bkiss(es)? you (all over|passionately|deeply|hard)\b/, ["makeout", "kiss", "cheek"], "no_kiss"], [/\bkiss(es)?\b|\bsmooch|\bpucker/, ["kisswake", "kiss", "cheek"], "no_kiss"],
  [/\b(carry|take) (you|me) to (the )?bed(room)?\b/, ["carry", "earlynight"], "fade"], [/\bon the (couch|sofa)\b(?=.*)/, ["couch"], null, /\b(take|make love|have) (you|me)?\b/], [/\bon the (kitchen )?(counter)\b/, ["countersit", "counter"], null, /\b(take|make love|have|sit) (you|me)?\b/],
  [/\bmake love\b|\bhave sex\b|\bsleep with (me|you)\b|\bget (you )?in(to)? bed with\b|\bbe intimate\b/, ["firstmove", "earlynight", "wakeup", "carry", "couch"], "fade"], [/\btake charge\b|\bget on top\b/, ["lead"], "fade"],
  [/\bsnuggle|\bcuddle|\bcozy up|\bcurl up (with|next)/, ["cuddle", "hug"], "no_touch"], [/\b(hold|hug|embrace|squeeze) (you|me)( from)? behind\b|\bfrom behind\b/, ["behind", "hug"], "no_touch"],
  [/\bhug|\bembrace\b|\bhold (you|me)( close| tight| near)?$|\bin my arms\b|\bcome here and hold\b/, ["hug"], "no_act"], [/\b(hold|take|squeeze)s? (your|my|our)? ?hands?\b|\bhold hands\b/, ["hand"], "no_act"],
  [/\bboop|\b(tap|touch|poke) (your|you on the) nose\b/, ["boop"], "no_act"], [/\bbrush(es)? (your|you) ?hair\b/, ["brush", "hair"], "no_act"], [/\btuck(s)? (your|a)? ?(hair|strand|lock)\b/, ["ear", "hair"], "no_act"], [/\b(stroke|play with|touch|run my (fingers|hand) through|pet|ruffle)s? (your )?(hair|head)\b/, ["hair", "hairsleep"], "no_act"],
  [/\btickle/, ["tickle"], "no_act"], [/\barm (around|round) (your|you)\b/, ["waist", "hug"], "no_touch"], [/\b(pick|lift|sweep) (you|me) (up|off)\b|\b(spin|twirl|swing) you (around|round)\b/, ["spin", "hug"], "no_touch"],
  [/\b(rub|massage)s? (your |you )?(feet|foot|toes)\b|\bfoot (rub|massage)\b/, ["feet"], "no_touch"], [/\b(rub|massage)s? (your )?(shoulders|back|neck)\b|\bback ?rub\b|\bmassage\b/, ["shoulders", "feet"], "no_touch"],
  [/\b(on|in|onto) my lap\b/, ["lap", "cuddle"], "no_touch"], [/\bhand on (your )?(knee|thigh|leg)\b/, ["thigh", "hand"], "no_touch"], [/\b(slap|spank|pat|smack|pinch|squeeze|grab)s? (your|you on the) (butt|bottom|ass|behind|rear|bum)\b/, ["pat"], "no_touch"],
  [/\bcaress/, ["caress", "hair"], "no_touch"], [/\bundress you\b|\btake off your (dress|clothes)\b|\b(take|slip) (it|that|your dress) off\b/, ["undress"], "fade"],
  [/\btuck you in\b/, ["tuck"], "no_act"], [/\bzip (you )?up\b|\bzip (up )?your dress\b/, ["zip"], "no_act"], [/\bturn down the bed\b/, ["turndown"], "no_act"], [/\bwake up\b|\brise and shine\b/, ["wake", "kisswake"], null],
  [/\bplay (a|some|that|the|another)? ?records?\b|\bput (a|on a|on the|some|that) records?\b/, ["playrecord"], null], [/\bdanc(e|ing) (for|to) me\b|\bshow me (your|a) danc/, ["dance"], null], [/\bdance with me\b|\blet's dance\b|\bmay i have this dance\b|\bcare to dance\b|\bwant to dance\b/, ["playrecord", "dance"], null],
  [/\bstrip (rummy|poker|cards)\b/, ["rummy"], null], [/\bcheckers\b/, ["game_checkers"], "no_game"], [/\bgo ?fish(ing)?\b(?! (with|at|on|in)\b)/, ["game_fish"], "no_game"], [/\brummy\b/, ["rummy"], null], [/\bplay (some |a game of |a hand of )?cards\b|\bdeal (me in|the cards)\b/, ["game_fish"], "no_game"], [/\b(strip ?tease|tease dance|lap ?dance)\b/, ["teasedance", "dance"], "fade"], [/\b(show off|model (for me|it|that|your)|give me a twirl in)\b/, ["model"], null],
  [/\b(help|let me help)\b.*\b(cook|supper|dinner|stove|bake|baking)\b/, ["helpcook", "settable"], null], [/\b(help|let me help)\b.*\bdishes\b|\bdry (the dishes|while you wash)\b|\bdo the dishes (with|together)\b/, ["dishes"], null], [/\bset the table\b/, ["settable"], null],
  [/\b(let's|let us|time to|ready to|can we|shall we) (eat|have (supper|dinner|breakfast|lunch))\b|\beat (your|the) (supper|dinner|food|breakfast)\b/, ["eat"], null], [/\btaste (it|that|what|the|your)|\b(have|give me|steal) a taste\b/, ["taste"], null], [/\b(slice|piece|bite) of (the |that |your )?cake\b/, ["cakeslice"], null], [/\bbake (me |us )?(a|another|some) cake\b/, ["bakecake"], null],
  [/\b(brought|bring|got|get|made|make|pour|here's) you (a |some |a glass of )?lemonade\b/, ["lemonade"], null], [/\bopen (up )?(the |our |your |my |some )?(presents?|gifts?)\b/, ["xopen", "xgift", "xshake"], null], [/\bcrossword\b/, ["crossword"], null], [/\bread (the|my) (news)?paper\b/, ["paper"], null], [/\bwatch (some |the |a )?(television|show|program)\b/, ["watchtv"], null],
  [/\blisten to (the radio|some music|music)\b/, ["radio"], null], [/\bsit (down )?(with|next to|beside|by) (me|you)\b/, ["sitwith", "vanitysit", "cuddle"], null], [/\b(mend|sew|fix) (my|this|a|the) (shirt|button|sock|pants|jacket)/, ["mend"], null], [/\bmake you (feel )?(better|smile)\b/, ["hug"], null],
];
const DO_ACTIVITY = [
  [/\b(take|have|need) (a |another |yourself a )?(little |quick |short )?nap\b/, "nap"], [/\blie down( for| and)?\b|\bget some rest\b|\bgo rest\b/, "liedown"], [/\b(do|wash|start|finish) (the|those|your) dishes\b/, "dishes"], [/\bmake (some |a |us )?(pot of )?soup\b/, "soup"], [/\bbake\b/, "baking"], [/\b(do|go|start|work on) (some |your |a little |the )?sewing\b|\bsew something\b/, "sewing"], [/\bknit\b|\bknitting\b/, "knitting"],
  [/\b(take|have|need|go) (a |your )?(quick |hot |nice )?shower\b/, "shower"], [/\bfreshen up\b/, "freshen"], [/\b(have|drink|make yourself|get yourself|grab|let's have) (a |some |a cup of |your )?coffee\b/, "coffee"], [/\bwrite (a |to |your |home)/, "letter"], [/\bread (a |your |the )?(magazine|book|serial)\b/, "magazine"], [/\b(hang|do|get) (out |up )?(the |your )?(wash|laundry|clothes)\b/, "hangwash"], [/\bdust\b(?! off)/, "dusting"], [/\btidy\b|\bclean up\b|\bstraighten up\b/, "tidying"], [/\bscrub\b|\bclean the (sink|kitchen)\b/, "scrub"],
  [/\bsit (out )?in the sun\b|\bsunbathe\b|\benjoy the sun\b/, "yardsit"], [/\brock(ing)? (on|in|chair)\b/, "porchsit"], [/\bkeepsakes?\b|\bold letters\b/, "keepsakes"], [/\bwatch (some |the |a )?(television|lucy|i love lucy|sullivan|mr sullivan|a show|western)\b|\bturn on the television\b/, "tv"], [/\brecords?\b.*\bhi ?fi\b/, "records"], [/\btry on (your |some )?(earrings|jewelry)\b/, "mirror"], [/\bdance\b/, "dance"], [/\b(decorate|trim) the (christmas )?tree\b/, "xtrim"], [/\bchristmas cookies\b/, "xcookies"], [/\b(watch|see) the snow\b/, "snowwatch"], [/\bcatch (some )?snow/, "snowcatch"], [/\b(watch|see) the fireworks\b/, "fireworks"], [/\bput your feet up\b|\brelax on the couch\b|\brest on the couch\b/, "evening"],
];
const DO_PLACE = [
  [/\b(couch)\b/, "living_couch.sit", "living_couch.stand"], [/\barmchair\b|\bchair by the radio\b/, "living_radio.sew", "living_radio.stand"], [/\bby the radio\b/, "living_radio.stand", "living_radio.stand"], [/\bliving ?room\b/, "living_couch.sit", "living_couch.stand"], [/\bdining (room|table)\b|\bat the table\b/, "dining.sit", "dining.stand"], [/\bstove\b/, "kitchen_stove.stand", "kitchen_stove.stand"], [/\bkitchen\b|\bsink\b/, "kitchen_sink.stand", "kitchen_sink.stand"], [/\bsewing (room|machine)\b|\bstudy\b/, "study.sit", "study.stand"],
  [/\bbathroom\b/, "bathroom.stand", "bathroom.stand"], [/\b(front )?porch\b/, "porch.sit", "porch.stand"], [/\b(back ?yard|garden|yard|lawn|outside)\b/, "backyard.sit", "backyard.stand"], [/\b(to|into|on|in) (the |our )?bed\b|\blie down\b/, "bedroom_bed.bed", "bedroom_bed.bed"], [/\bbedroom\b|\bdresser\b|\bupstairs\b/, "bedroom_dresser.stand", "bedroom_dresser.stand"], [/\b(christmas )?tree\b/, "living_couch.xtree", "living_couch.xtree"],
];
const DO_BODY = [
  [/\bturn (back )?(around|round)( again)?\b|\bshow me your back\b|\bturn your back\b|\blet me see (you from behind|the back)\b/, "turn_around"], [/\b(face|look at) me\b|\bturn (back )?(to|toward|towards) me\b|\bturn back\b/, "face_him"], [/\btwirl|\bspin\b|\bgive me a (twirl|spin)\b/, "twirl"], [/\bblow (me )?a kiss\b/, "blow_kiss"], [/\bwave\b/, "wave"], [/\bcurtsy|\bcurtsey|\bbow\b/, "curtsy"], [/\bnod\b/, "nod_yes"], [/\bshake your head\b/, "shake_no"], [/\bbeckon\b|\bcall me over\b/, "beckon"],
  [/\bjump\b|\bhop\b/, "jump_joy"], [/\bswish\b/, "skirt_swish"], [/\bstretch\b/, "stretch"], [/\bstrike a pose\b|\bpose\b/, "model_A"], [/\bhands? on (your )?hips?\b/, "model_B"], [/\bsway\b/, "sway_dance"], [/\bpout\b|\bcross your arms\b/, "pouty"], [/\bkneel\b|\bon your knees\b/, "kneel"], [/\bget up\b|\bstand up\b/, "get_up"], [/\bcross your legs\b/, "cross_legs"], [/\bsmooth your (skirt|dress)\b/, "smooth_skirt"], [/\blift (up )?your (skirt|dress|hem)\b(.*\b(high|higher|more)\b)?/, "lift_hem"],
  [/\bclap\b/, "own_clap_happy"], [/\bshrug\b/, "own_shrug"], [/\bwink\b/, "own_model_wink"], [/\bgiggle\b/, "own_giggle"], [/\bhand on your heart\b/, "own_touched"], [/\btuck your hair\b/, "own_hair_tuck"], [/\bfan yourself\b/, "own_flustered"], [/\bfeed me\b|\bgive me a (bite|taste)\b|\b(bite|taste) of\b/, "feed"],
];
const BODY_VERB = /\b(raise|lift|put|touch|point|bend|tilt|move|swing|shake|wiggle|clap|cover|hold|lean|look|tap|stomp|salute|flex|hands?|arms?|fingers?|chin|head|nose|cheek)\b/;
const OUTFIT_WORDS = [[/\bnightgown|\bnightie|\bnight ?dress/, "nightgown"], [/\bnight ?shirt|\bpajamas/, "nightshirt"], [/\blingerie|\bunderwear|\bbra and/, "lingerie"], [/\bchemise/, "chemise"], [/\brobe\b/, "robe"], [/\bsun ?dress|\byellow/, "sundress"], [/\bgingham|\bcherry/, "gingham"], [/\bnavy/, "sunday_navy"], [/\bturquoise|\bteal/, "sunday_turquoise"], [/\bpolka|\bred dress|\bswing dress/, "swing"], [/\bcapris?|\bpants|\bcardigan|\btrousers/, "capris"], [/\bshirtwaist|\bmint|\bgreen dress/, "shirtwaist"], [/\bblouse|\bplaid|\bskirt and/, "blouse"], [/\bvelvet|\bchristmas dress/, "christmas"], [/\bsanta/, "santa"], [/\bhouse ?dress|\bfloral|\bapron/, "housedress"], [/\bwitch/, "witch"], [/\bcat costume/, "cat"], [/\bcowgirl/, "cowgirl"], [/\bbee\b|\bbumblebee/, "bee"], [/\bprincess (costume|dress)/, "princess"], [/\bwedding dress/, "hol_anniversary"], [/\bsequin|\bgold dress/, "hol_nye"], [/\bsnowflake/, "hol_newyear"]];
const DATE_WORDS = [[/\b(go for|take|out for) (a |an )?(evening |little |nice )?walk\b|\bstroll\b/, "walk"], [/\bice ?cream( parlor)?\b|\bsundae\b/, "icecream"], [/\bdiner\b|\bburgers?\b/, "diner"], [/\bdrive ?in\b|\bmovies?\b|\bpicture show\b/, "drivein"], [/\b(go for|take) a (drive|ride)\b|\bcountry drive\b/, "drive"], [/\bpicnic\b|\bthe lake\b/, "picnic"], [/\bballroom\b|\bstarlight\b|\bgo (out )?dancing\b|\bdance hall\b/, "dance"], [/\brestaurant\b|\b(out to|out for|a fancy|a nice) (dinner|supper|eat)\b/, "dinner"]];
const FETCH_WORDS = [[/\bflowers|\broses/, "flowers"], [/\bchocolates?/, "chocolates"], [/\brecords?\b/, "record"], [/\bperfume/, "perfume"], [/\bcoffee/, "coffee"]];
const NOT_NOW_RX = /\b(remember|yesterday|used to|last (night|time|week|year)|did you|do you (like|love|enjoy|ever|know|have)|why|have you ever|when (i|we|you)|if (i|we|you)|how|what|who|who's|where|thinking about|thought about|dreamed|always|never|favorite|every (day|night|time)|was|were|loved|liked|love (kissing|holding|when)|told me|said)\b/;
const STOP_RX = /\b(don't|do not|stop|quit|no more|never|not)\b/;

function command(raw, t, c, now, x) {
  if (/\bcan't stand\b/.test(t)) return null;          // { out: fields for the answer, line: key in OWN_DO or a line, keep } or null
  if (NOT_NOW_RX.test(t) && !/^(can|could|will|would|may|shall) (you|i|we)\b|^(why don't (you|we)|how about|what (do you say|if) we|let's|come|please|i want|i'd like|do you want to|want to|would you like to|care to)\b|\bmay i\b/.test(t)) return null;
  if (/\b(i'm|i am|i was|i have to|i need to|i got to|i will|i'll|i went|i did|we went)\b/.test(t) && !/\bi('ll| will|'m going to| am going to|'m gonna) (kiss|hug|hold|tickle|carry|brush|help|rub|massage|sit|take you|tuck|pick)\b|\bi (need|want) (you|a hug|a kiss|to)\b/.test(t)) return null;
  if (/\b(i|we|you) \w+ed\b(?! to\b)/.test(t)) return null;          // (that happened already)
  const say = (k, out) => ({ line: k, out: out || {} }), want = !/^(is|are|was|were|does|did)\b/.test(t);
  if (!want) return null;
  const on = x.date, R = on ? { on: false } : radio();
  // the radio
  if (!on && /\b(radio|music|station|song|tune|channel|volume|that|it|carols?)\b/.test(t) && /\b(turn|switch|put|play|change|shut|stop|start|tune|next|another|different|some|quieter)\b/.test(t) && !/\brecord|\btelevision|\blight|\bplay (a|with)\b(?! (slow )?(song|tune))/.test(t) || (!on && /^(can we |could we |let's )?(play|put on|listen to) (me )?(something|some|a) (nice |little )*(slow|romantic|soft|fast|lively|christmas|country)/.test(t))) {
    const st = stationsNow(now).find(s => new RegExp("\\b(" + ({ moon: "slow|romantic|moonlight|soft|quiet|love songs?", party: "swing|boogie|cha cha|dance|fast|lively|party|upbeat", home: "country|hometown|old", xmas: "christmas|carols?|holiday", newyear: "new year" })[s.id] + ")\\b").test(t));
    const off = /\b(off|stop|shut|quiet|enough)\b/.test(t) && !/\bdon't\b/.test(t), radioish = /\b(radio|music|station|song|tune|channel|carols?)\b|^(can we |could we |let's )?(play|put on|listen to) /.test(t);
    if (radioish || (R.on && /\b(turn|shut|switch) (it|that) (off|down)\b/.test(t))) {
      if (off) return R.on ? say("radio_off", { radio: "off" }) : say("h: It isn't on, {pet}. // b: That's just me, humming.");
      if (/\b(next|another|change|different|something else|switch (the )?(station|channel))\b/.test(t) && R.on && !st) return say("radio_next", { radio: "next" });
      if (st) return R.on && R.st === st.id ? say("h: That's what's on now! // b: Great minds.") : say("radio_on", { radio: st.id });
      if (!R.on && /\b(down|softer|quieter|louder|station|channel|volume)\b/.test(t)) return say("n: It isn't on, {pet}. // h: Shall I put it on? Say the word.");
      if (!R.on) return say("radio_on", { radio: "on" });
      if (/\bturn (on|up)\b|\bon the radio\b|\bput (on )?some music\b/.test(t)) return say("h: It's on already, silly. // b: I'll sing louder, if that helps.");
    }
  }
  // out on a date (or: home from one)
  if (on && /\b(go(ing)? (back )?home|head (back |on )?home|time to (go|leave)|let's (go|leave)|call it a night|ready to (go|leave))\b/.test(t)) return say("date_home");
  if (!on) {
    const goOut = /\b(let's|let me|take you|taking you|want to|shall we|can we|could we|we should|how about|would you like to|do you want to|come|care|why don't we|i want to|i'd like to|get your (coat|purse|hat))\b/.test(t);
    const dw = goOut && !/\btelevision\b/.test(t) && DATE_WORDS.find(([r]) => r.test(t)), any = /\b((go|take you|taking you|you) (out|on a date)|a date( with me| tonight)?|night out|date night|paint the town)\b/.test(t) && goOut;
    if (dw || any) {
      if (!c.awake) return say("asleep");
      if (dw) return dateAsk(dw[1], now);
      const open = DATE_ORDER.filter(id => !dateWhy(id, now) && G.S.money >= dateCost(id));
      if (!open.length) return datedToday(now) ? pool("date_again", DATE_AGAIN) : say("B: A date! // n: Everything's shut at this hour, though. // h: Ask me again when the lights are on?");
      const two = open.slice().sort(() => Math.random() - 0.5).slice(0, 2).map(id => DATES[id].label.replace(/^An? /, "").toLowerCase()); own().pend = { id: "whichdate", at: now, open };
      return say(two.length > 1 ? `B: Out? With you? Oh, yes! // h: Where to? I could go for the ${two[0]}, or the ${two[1]}. You pick.` : `B: Out? With you? Oh, yes! // h: There's the ${two[0]}. Shall we?`);
    }
  }
  if (!on && /\b(play|let's have|up for|want|fancy) (a |another |some |any )?(little |quick |table |board |card )?games?\b/.test(t)) return c.awake ? say("B: A game! I warn you, I play to win. // h: Checkers or Go Fish? You pick.") : say("asleep");
  // clothes
  if (!on && !/\b(wear|put on|take) my\b/.test(t) && (/\b(wear|put on|change into|slip into|change out|get (changed|dressed)|change (your )?(clothes|dress|outfit)|get into|dress up|try on)\b|\bsee you in (your|that|the|something)\b/.test(t))) {
    const w = OUTFIT_WORDS.find(([r]) => r.test(t)), id = w && w[1], have = o => x.outs.find(q => q[0] === o);
    if (!c.awake || c.inBed) return say(c.awake ? "no_bed" : "asleep");
    const wearing = G.vis && G.vis.outfit;
    if (id) {
      if (id === wearing) return say("h: I've got it on, silly! // b: You weren't looking at the dress, were you.");
      if (have(id)) return say("outfit", { outfit: id });
      const O = OUTFITS[id]; if (O && O.night && OUTDOORS.has(c.room)) return say("no_outfit_out"); if (O && O.night && (outfitOwned(id, O) || id === "nightgown")) return say("no_outfit_day"); return say("no_outfit");
    }
    const sexy = /\b(sexy|sexier|nothing|naughty|comfortable|bed|silky|sheer|revealing|less)\b/.test(t), list = x.outs.filter(([, o]) => !!o.night === sexy);
    if (list.length) return say("outfit", { outfit: pick(list)[0] }); return say(sexy ? (OUTDOORS.has(c.room) ? "no_outfit_out" : "no_outfit_day") : "no_outfit");
  }
  const body = new Set(x.body.map(b => b[0]));
  // things she can bring him
  if (!on && /\b(get|bring|fetch|grab|show me|pour|make|find|can i have|could i have|may i have|i('d| would) (like|love)|i want|give me)\b/.test(t)) {
    const f = FETCH_WORDS.find(([r]) => r.test(t)); if (f && !/\b(you|yourself) (some|a|flowers|roses|chocolates|perfume)\b/.test(t) && !/\bbought\b|\bgot you\b/.test(t)) {
      if (!c.awake) return say("asleep"); if (body.has("fetch_" + f[1])) return say("fetch", { body: "fetch_" + f[1] });
      return say(f[1] === "coffee" ? "h: In just a minute, {pet}. // b: I'll put the pot on." : G.S.gifts[f[1]] ? "no_place" : "no_have"); }
  }
  if (!on && body.has("put_it_back") && /\b(put (it|that|them|those) (back|away|down))\b/.test(t)) return say("ok", { body: "put_it_back" });
  if (STOP_RX.test(t) && !/^(why )?don't (you|we)\b/.test(t)) return null;
  // his touches and the things they do together: the game's own actions
  if (!on) for (const [r, ids, no, also] of DO_ACTS) {
    if (/\bblow\b.*\bkiss/.test(t)) break;
    if (ids[0] === "sitwith" && !ids.some(id => x.acts.some(q => q.id === id))) continue;
    if (!r.test(t) || (also && !also.test(t))) continue;
    if (!/\b(i|you|your|me|my|we|us|let's|together|our|hands)\b/.test(t) && toksOf(t).length > 3 && !/^(?:want to |care to |how about )?(play|watch|dance|kiss|hug|cuddle|snuggle|tickle|set|listen|put|have|bake|give)\b/.test(t)) continue;
    const a = ids.map(id => x.acts.find(q => q.id === id)).find(Boolean); if (a) { const down = a.id !== ids[0] && no === "no_kiss"; return { act: a.id, out: { action: a.id }, line: down ? "no_kiss" : null, soft: down }; }
    if (!c.awake) return say("asleep");
    if (no === "fade") { const why = shopWearing() ? "dressed" : fadeBlocked(now); if (OUTDOORS.has(c.room)) return say("out_shy"); if (c.tier >= 3 && why) return why === "dressed" ? say("no_fade_dressed") : say(why === "soon" ? "no_fade_soon" : "no_fade_limit"); return { intent: "saucy", out: {} }; }
    if (no) return OUTDOORS.has(c.room) && /touch|kiss/.test(no) ? say("out_shy") : say(no);
    if (/^(let's|let us|can we|could we|shall we|want to|do you want to|would you like to|care to|help me with|come)\b/.test(t) && !DO_ACTIVITY.some(([q, a]) => q.test(t) && x.opts.includes(a))) return say("no_act"); break;
  }
  if (on && /\b(kiss|hug|hold|cuddle|snuggle|closer)\b/.test(t)) return say(pick(["k: Quick, while nobody's looking. // b: There.", "b: Right here? // k: All right. Just a little one.", "b: Come closer, then. // h: Nobody minds. And if they do, I'm holding on anyway."]), { love: 1 });
  // her body: what she can do right where she is
  for (const [r, n] of DO_BODY) {
    if (!r.test(t)) continue; let name = n;
    if (n === "get_up" && !body.has("get_up") && !on) break;
    if (n === "feed") { name = [...body].find(b => /^feed_/.test(b)); if (!name) break; return say(pick(["h: Open up!", "b: Careful. // h: Don't bite me."]), { body: name }); }
    if (n === "lift_hem" && /\b(high|higher|more)\b/.test(t) && body.has("lift_hem_high")) name = "lift_hem_high";
    if (n === "twirl" && !body.has("twirl") && body.has("turn_around")) name = "turn_around";
    if (body.has(name)) return say(/turn_around/.test(name) ? "turn" : name === "face_him" ? "face" : name === "get_up" ? "stand" : "body", { body: name });
    if (n === "face_him") return say("b: I am! // h: Look, here's my whole face.");
    if (n === "dance") break;
    if (!c.awake) return say("asleep"); if (c.inBed) return say("no_bed");
    if (n === "lift_hem" || n === "kneel") return on || OUTDOORS.has(c.room) ? say(on ? "date_cant" : "out_shy") : c.tier < 1 ? { intent: "saucy", out: {} } : say("no_sitting");
    if (c.sitting && !on) return x.stand ? say("body", { body: name, move: x.stand }) : say("no_sitting"); return say(on ? "date_cant" : "no_body");
  }
  if (on) return null;
  // places
  if (/\b(sit|stand|go|come|meet|walk|head|lie|lay|move|step|wait|let's|join|follow|get)\b/.test(t)) {
    const P = /\b(paint|repaint|clean|buy|new|fix|redo|decorate|sell|replace|do you think|surprise)\b/.test(t) ? null : DO_PLACE.find(([r]) => r.test(t)), out = /\boutside\b/.test(t);
    if (P && !/\b(go(ing)? to bed|coming to bed)\b/.test(t) || (P && /\b(let's|come|get|lie|lay)\b/.test(t))) {
      if (!c.awake) return say("asleep"); if (c.inBed && !/bed/.test(P[1])) return say("no_bed");
      let mv = /\bstand\b/.test(t) ? P[2] : P[1]; if (/\blounge|\bstretch out/.test(t) && mv === "living_couch.sit") mv = "living_couch.sit_B";
      if (!BRAIN_PLACES[mv]) return null; if (wxShut(...mv.split("."), now)) mv = BRAIN_PLACES[P[2]] && !wxShut(...P[2].split("."), now) ? P[2] : null; if (!mv) return say("no_out");
      if (mv === "bedroom_bed.bed" && !(c.night || c.tier >= 2)) return say("b: In the middle of the day? // d: You go ahead. I'd never get my hair flat again.");
      return say(/\.sit/.test(mv) ? "sit" : "go", { move: mv });
    }
    if (/\b(sit|have a seat|take a seat)\b/.test(t) && !/\bsit (up|still)\b/.test(t)) { if (!c.awake) return say("asleep"); if (c.sitting) return say("h: I am sitting! // b: You could join me."); const mv = Object.keys(BRAIN_PLACES).find(k => k.startsWith(G.S.view + ".sit") && !wxShut(...k.split("."), now)) || "living_couch.sit"; return say("sit", { move: mv }); }
    if (/\bstand\b|\bget (up|off)\b/.test(t)) { if (!c.awake) return null; if (c.inBed) return say("b: Out from under the covers? // h: Come and get in instead. I've warmed up your side."); if (!c.sitting) return say("h: I'm up, I'm up! // b: See? Both feet."); if (x.stand) return say("stand", { move: x.stand }); return say("no_anchor"); }
    if (/\b(come (here|closer|over|to me)|come and (sit|be) (here|near))\b/.test(t)) return x.acts.find(a => a.id === "hug") && c.tier >= 1 && Math.random() < 0.5 ? { act: "hug", out: { action: "hug" }, line: null } : say("b: I'm coming. // h: There. Is that close enough?", { love: 1 });
  }
  // something to do
  for (const [r, a] of DO_ACTIVITY) if (r.test(t)) {
    if (!c.awake) return say("asleep"); if (x.opts.includes(a)) return say("act", { activity: a }); if (!BRAIN_OPTS[a]) return say("no_have"); if (/yardsit|porchsit|hangwash|snow/.test(a) && !wxFits(a, now)) return say("no_out"); return say(ANCHORS.includes(schedNow(now)) ? "no_anchor" : "no_act");
  }
  // anything else on the menus whose name he just said (new things to do together find their way in here by themselves)
  const T = new Set(toksOf(t)); let best = null, bn = 0;
  for (const a of x.acts) { if (a.b === "talk" || a.menu || a.game) continue; const w = toksOf(a.label.toLowerCase().replace(/[^a-z' ]/g, "")).filter(q => !DULL.has(q) && q.length > 2 && !/^(ask|her|with|play)$/.test(q)); if (!w.length || a.fade) continue; const n = w.filter(q => T.has(q)).length; if (n === w.length && n > bn) { bn = n; best = a; } }
  if (best && /\b(let's|let me|want|can|could|shall|play|how about|would you|will you|please|we)\b|^(play|do)\b/.test(t)) return { act: best.id, out: { action: best.id }, line: null };
  // a simple gesture she'd have to make up
  if (on3D() && c.awake && !c.inBed && /^(can you |could you |will you |would you |please |now |i want you to |show me )*(raise|lift|put|touch|point|tilt|cover|clap|fold|shake|wiggle|tap|salute|flex|rub|cross|hold|make)\b/.test(t) && BODY_VERB.test(t) && !OUT_ASK.test(t) && /\b(your|yourself|hands?|arms?|both)\b/.test(t)) return say("invent", { new_move: raw.slice(0, 140) });
  return null;
}
function pool(id, arr) { const l = steps(pickFrom(id, arr)); return { beats: l.map(b => ({ face: b[0], say: b[1] })), out: {} }; }
function dateAsk(id, now) {
  const why = dateWhy(id, now), say = (k, out) => ({ line: k, out: out || {} });
  if (!why) return G.S.money < dateCost(id) ? say("b: I'd love to, but let's count our pennies first. // h: A walk's free, you know.") : say("date", { date: id });
  if (why === "again") return pool("date_again", DATE_AGAIN);
  if (/weekend/.test(why)) return say(`B: Oh, let's! // n: Not on a work night, though. // h: This weekend, or on your day off? I'll hold you to it.`);
  let m = why.match(/^Best from (.*)\./); if (m) return say(`h: I'd love that! // n: It's early for it yet. After ${m[1].replace(" PM", "").replace(" AM", " in the morning")}?`);
  if (/^Too late/.test(why)) return say("h: Oh, I'd love that. // n: It's gotten too late for it today, though. // b: Tomorrow? I'll have my purse by the door.");
  if (/closer/.test(why)) return say("b: You and me, there? // d: One of these days. Let me get a little braver first.");
  if (/isn't open/.test(why)) return say("n: I don't think they're open just now, {pet}. // h: Let's stay in. I'm good company.");
  return say("n: " + why.replace(/\s+/g, " "));
}

// ================================================================ putting an answer together
// words that change with the moment
const PET = c => pick(["{name}", "{name}", "darling", "honey", "dear"].concat(c.tier >= 1 ? ["sweetheart"] : [], c.tier >= 3 ? ["my love"] : []));
function fill(t, c, now, x) {
  if (!t.includes("{")) return t;
  const part = c.min < H(12) && c.min >= H(4) ? "morning" : c.min < H(17) && c.min >= H(4) ? "afternoon" : "evening", sup = supperToday(now), p = plan(now);
  return t.replace(/\{pet\}/g, () => PET(c)).replace(/\{part\}/g, part).replace(/\{supper\}/g, sup).replace(/\{Supper\}/g, cap(sup)).replace(/\{doing\}/g, () => mine(p.a.doing))
    .replace(/\{inroom\}/g, inRoom(c.room)).replace(/\{or1\}/g, cap(OR[0])).replace(/\{or2\}/g, cap(OR[1])).replace(/\{x\}/g, x || "that").replace(/\{X\}/g, cap(x || "that")).replace(/\{tod\}/g, TOD_WORDS[c.tod]).replace(/\{date\}/g, () => juneDate(now).toLocaleDateString("en-US", { month: "long", day: "numeric" }))
    .replace(/\{name\}/g, himName() === "Your husband" ? "darling" : himName()).replace(/([.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
}
let OR = ["The first", "The second"];
const orOf = t => { const m = t.replace(/^what's (more important|better|worse|nicer|your pick) /, "").match(/^(?:(?:do|would) you (?:like|prefer|want|rather)(?: have| be| go to)?|which (?:do you (?:like|prefer)|is) better|what(?:'?s| is) better|(?:quick )?(?:this or that|pick one))?[ ,]*(?:have |be )?([\w' ]{2,28}?),? or ([\w' ]{2,28})$/); return m && !/\b(not|what|something|whatever|so|else|no)$/.test(m[2]) && !/^(am|is|are|did|does|will|can|should|do|have|has|was|i|you)\b/.test(m[1]) ? [m[1].trim(), m[2].trim()] : null; };
const mine = t => String(t).replace(/\bher\b/g, "my");
// now and then it's what he told her he likes best (from the day after he said so, never on a feast day)
function favSupper(now) {
  const m = memsArr().filter(m => /^His favorite (food|supper|dinner|meal|dish) is /.test(m.text)).sort((a, b) => b.t - a.t)[0]; if (!m) return null;
  const day = t => Math.floor((juneDate(t).getTime() - 4 * HOUR) / (24 * HOUR)), d = day(now), v = m.text.replace(/^[\w ]+? is /, "").replace(/[.!]+$/, "").replace(/^(a|an|some|my|the|your|her) /i, "").trim();
  if (day(m.t) >= d || (d + hash32(G.S.seed + "|fav")) % 9 || v.length > 28 || !/^[a-z' -]+$/i.test(v) || /\b(you|your|anything|everything|whatever|don't|not|idk|yours|cooking|or|june)\b/i.test(v) || tooNew(v)) return null;
  return v.replace(/^[A-Z](?=[a-z])/, x => x.toLowerCase());
}
const supperToday = now => { const h = holToday(now); if (h === "thanksgiving") return "turkey"; if (h === "patrick") return "corned beef and cabbage"; const fav = !h && favSupper(now); if (fav) return fav; const d = Math.floor((juneDate(now).getTime() - 4 * HOUR) / (24 * HOUR)); return OWN_SUPPERS[hash32(G.S.seed + "|supper|" + Math.floor(d / OWN_SUPPERS.length)) % OWN_SUPPERS.length === 0 ? d % OWN_SUPPERS.length : (d * 7 + hash32(G.S.seed + "|supper")) % OWN_SUPPERS.length]; };
// what must be so for some of her own lines, beside the game's own CONTEXT_RULES (data.js)
const OWN_RULES = [[/\bin heels\b|\bmascara\b|\brouge\b|\bone earring\b|\bagreeable dress\b/i, c => c.dayDress], [/\bholding a spoon\b/i, c => c.cooking], [/\bflour on my (elbow|nose)\b/i, c => c.cooking || c.act === "baking"], [/\bthe window by the sink\b|\blet me sit down\b/i, c => !OUTDOORS.has(c.room)], [/\blet me sit down\b/i, c => !c.sitting && !c.inBed], [/\bon my toes\b/i, c => !c.inBed]];
const okLine = (t, c, now) => { const b = lineOf(t).beats, w = b.map(q => q.say).join(" "); return OWN_RULES.every(([r, ok]) => !r.test(w) || ok(c)) && fits([["n", w]], c) && !untrue(w, now); };
// one of these lines that suits her love, the moment, and hasn't been said lately (the game's own shuffled order: drawLine)
const stem = w => w.slice(0, Math.max(4, w.length - 2));
function choose(id, list, c, now, he) {
  const all = list.map((l, i) => [String(i), typeof l === "string" ? { lo: 0, hi: 9, t: l } : l]).filter(([, l]) => c.tier >= l.lo && c.tier <= l.hi);
  let ok = all.filter(([, l]) => /^\{\w+\}$/.test(l.t) || okLine(l.t, c, now)); if (!ok.length) ok = all.length ? all : [["0", typeof list[0] === "string" ? { t: list[0] } : list[0]]];
  const recent = own().said, isNew = ok.filter(([, l]) => !recent.includes(hash32(l.t))); if (isNew.length) ok = isNew;
  if (he) { const k = [...new Set(toksOf(he))].filter(w => w.length > 3 && !DULL.has(w) && !/^(your|tell|june|does|have|about|with|love|like|you're|really|today)$/.test(w)).map(stem), near = ok.filter(([, l]) => k.some(w => l.t.toLowerCase().includes(w))); if (near.length) ok = near; }          // (his very word is in it)
  const top = Math.max(...ok.map(([, l]) => l.lo || 0)), best = top >= 2 && Math.random() < 0.6 ? ok.filter(([, l]) => (l.lo || 0) >= 2) : ok;          // the lines of the love they've grown into come up more
  const l = drawLine("@own_" + id, best); recent.push(hash32(l.t)); if (recent.length > SAID_KEEP) recent.splice(0, recent.length - SAID_KEEP);
  return l.t;
}
function speak(t, c, now, x) {          // a line's text (or a {word} that writes itself) -> beats
  const me = t.match(/^\{(\w+)!\}$/); if (me) return talkStart(me[1], c, now, true);          // she starts it herself
  const m = t.match(/^\{(\w+)\}$/); let ask = null;
  if (m && m[1] === "t_any" || m && m[1] === "talk_any") { const nw = lifeNews(now), id = nw && Math.random() < 0.5 ? nw.id : talkPick(now); if (id) return talkStart(id, c, now, true); t = "{opener}"; return speak(t, c, now, x); }
  if (m && m[1] === "t_news" || m && m[1] === "life_news") { const T = lifeNow(now); if (T && !life().told) return talkStart(T.id, c, now, true); return speak(T && Math.random() < 0.7 ? T.recap : choose("gossip", DYN.gossip(c, now), c, now), c, now); }
  if (m && talkBook().by[m[1]]) return talkStart(m[1], c, now);
  if (m && DYN[m[1]]) { const r = DYN[m[1]](c, now, x); t = Array.isArray(r) ? choose("d_" + m[1], r, c, now) : r; if (/^\{\w+!?\}$/.test(t)) return speak(t, c, now, x); }
  const l = lineOf(t); ask = l.ask;
  if (ask) own().pend = { id: ask, at: now };
  return l.beats.map(b => ({ face: b.face, gesture: "none", say: fill(b.say, c, now, x), note: b.face === "note" }));
}
const lst = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const hourly = m => hourTxt(m).replace(/ [AP]M/, "").replace(/^12$/, m >= 720 && m < 780 ? "noon" : "12");
const DYN = {
  anniversary(c, now) { const [m, d] = holOwn().anniversary; return [`B: ${MONTHS[m - 1]} ${d}! // h: I'd write it on your hand, but you'd wash it.`, `b: Since ${MONTHS[m - 1]} ${d}. // h: It feels like ten minutes. And like always.`]; },
  annivwish(c, now) { const [m, d] = holOwn().anniversary; return holToday(now) === "anniversary" ? ["B: Happy anniversary, darling! // b: I'd do it all again. Even the shoes."] : [`h: Is it? // n: It's ${MONTHS[m - 1]} ${d}, by my calendar. // b: But I'll take a happy anniversary any day you've got one.`]; },
  tree(c, now) { const d = juneDate(now), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() < 7) ? ["B: I love it! // b: I get up at night just to look at it.", "h: The tin star's my favorite. // n: It's a bit crooked. So am I, when I hang things."] : ["n: The old one out front? // h: I like how it creaks. It sounds like it's thinking."]; },
  prices(c, now, x) { const t = norm(lastMsg), k = Object.keys(OWN_PRICES).find(q => t.includes(q)); return k ? [`n: ${cap(OWN_PRICES[k][0])}? ${cap(OWN_PRICES[k][1])}. // p: It's highway robbery.`, `h: ${cap(OWN_PRICES[k][1])}, last I looked. // b: I always look.`] : /\b(we have|have we got)\b/.test(t) ? [`n: We've got $${(+G.S.money).toFixed(2)}. // h: I keep it written down, on the back of the calendar.`] : ["h: Less than you'd think, and more than I'd like. // b: I got it on sale, whatever it was."]; },
  another(c, now) { return readBook().byId.joke_me.says.map(l => l.t); },
  feel(c, now) {
    const n = brain().needs, out = [], h = holToday(now);
    if (G.S.mood) return G.S.mood.kind === "pouty" ? ["p: A bit cross with you, if you must know. // b: It's wearing off, though.", "p: You were gone so long. // h: Ask me again in ten minutes. I'll have forgotten why."] : ["a: Better, now you're here. // d: I didn't like how long it was.", "b: I worried. // h: I'm all right now. Just stay where I can see you."];
    if (n.tired > 70) out.push("z: A bit tired, {pet}. // h: The good kind, though. Clean-floors tired."); if (n.sore > 75) out.push("b: My feet are telling me all about it. // h: The rest of me's just fine."); if (n.hungry > 75) out.push("b: Hungry! My stomach's been grumbling at me. // h: Otherwise I'm lovely, thank you.");
    if (n.bored > 75 && !c.busy) out.push("n: A little restless, to tell the truth. // h: But here you are, so that's fixed."); if (n.lonely > 60) out.push("b: I was a bit lonesome. // h: Not any more."); if (h) out.push(`B: How could I be anything but happy? It's ${HOLIDAYS[h].name.replace("June's", "my").replace(/^your/, "our")}!`);
    return out.length && Math.random() < 0.75 ? out : ["h: I'm just fine, {pet}. // b: Better for being asked.", "h: Happy as a clam. // n: I've never met a clam. But they do say.", "h: I'm well! // b: And you? How are you, really?", "h: Can't complain. // b: I could, but who'd listen? You would. So I won't.", "b: A little silly {tod}. // h: I think it's you."];
  },
  hungry(c, now) {
    const s = c.next === "supper" || c.act === "supper"; if (c.act === "supper") return ["h: Hold on just a bit longer! The {supper}'s nearly there. // w: You may have one taste. One.", "h: It's coming, it's coming! {Supper}. // b: Don't you dare fill up on crackers."];
    if (c.act === "dinner") return ["h: Then sit down and eat, silly! It's right in front of you."]; if (c.act === "breakfast") return ["h: Eggs are coming right up. // b: Two, or are you a three-egg man today?"]; if (c.min < H(16) && c.min >= H(5)) return ["h: There's cold chicken in the icebox, and bread. // b: I'd cut the crusts off for you, if you weren't looking.", "h: Can you hold on for supper? It's {supper} tonight. // b: There are cookies in the jar till then. You didn't hear it from me."];
    if (c.min < H(18)) return ["h: Supper isn't long! {Supper}. // b: Drink some water and think brave thoughts."]; return ["h: There's some {supper} left in the icebox. // b: I saved you the good bit.", "b: At this hour? // h: All right. Bread and jam, and we'll never speak of it."];
  },
  ideas(c, now) {
    const o = [], ok = id => available("act", c).some(a => a.id === id) || available("talk", c).some(a => a.id === id), dates = DATE_ORDER.filter(id => !dateWhy(id, now) && G.S.money >= dateCost(id));
    if (G.S.date) return ["h: We could just sit here and look at people. // b: I make up names for them.", "b: Hold my hand and tell me something I don't know about you."];
    if (dates.length) o.push(`h: You could take me out. // b: There's always the ${DATES[pick(dates)].label.replace(/^An? /, "").toLowerCase()}. I'm only mentioning it.`); if (ok("crossword")) o.push("h: Let's do the crossword! // b: I'll take the easy ones and you do the rivers."); if (ok("watchtv")) o.push("h: We could see what's on the television."); if (ok("playrecord")) o.push("B: Put a record on and dance with me!");
    if (on3D() && !radio().on) o.push("h: Let's have the radio on. // b: You could ask me to dance. I might say yes."); if (ok("bakecake")) o.push("h: I could bake a cake, and you could keep me company. // b: And lick the bowl."); if (c.act === "supper" || ok("helpcook")) o.push("h: You could help me with supper. // b: You're in charge of not touching anything.");
    const w = weather(now); if (w && !w.wet && !w.cold && c.min > H(8) && c.min < H(19)) o.push("h: It's so nice out. Let's go and sit in the backyard."); if (w && w.wet && w.kind === "snow") o.push("B: It's snowing! Let's go out on the porch and watch!");
    o.push("n: We could do nothing at all. // b: I'm very good at it, with the right person.", "h: Ask me something you've never asked me before. // b: And then I'll ask you."); return o;
  },
  doing_line(c, now) {
    if (G.S.date) return ["h: Sitting here with you, silly. // b: Best thing I've done all week.", "h: Looking at you when you aren't looking."]; const d = mine(plan(now).a.doing).replace(/, with you$| with you$/, "");
    if (/here$|^waiting|^dressed|^at the dinner/.test(d) || c.act === "moved" || c.act === "called") return c.act === "welcome" ? ["h: Watching the clock and pretending I'm not. // b: Supper's nearly ready.", "b: Waiting for supper to behave itself."] : ["h: Keeping you company. // b: It's my favorite kind of work.", "b: Nothing at all. // h: I'm doing it very well, too."];
    return [`h: Just ${d}. // b: And listening for you.`, `n: ${cap(d)}. // h: It's more fun now you're here.`, `h: Me? I'm ${d}. // b: Why, have you got a better idea?`];
  },
  day(c, now) {
    if (c.min < H(11) && c.min >= H(4)) return ["h: It's hardly started! // b: Ask me at supper. I'll try and do something worth telling.", "h: So far I've made one pot of coffee and dropped one spoon. // b: So it's going well."];
    const { min } = juneInfo(now), pl = brain().plan, did = pl && pl.day === dayOf(now) ? [...new Set(pl.blocks.filter(b => b.to <= min).map(b => b.act))].filter(a => ACTIVITIES[a]).slice(-3).map(a => mine(ACTIVITIES[a].doing)) : [], ev = todayLog(now).ev, o = [];
    if (did.length > 1) o.push(`h: Busy! There was ${lst(did)}. // b: And I thought about you in between. And during.`, `n: Oh, ${lst(did)}. // h: It doesn't sound like much. It felt like a parade.`); if (ev.gift_flowers) o.push("B: You brought me flowers! // b: That's all I remember of it. The rest is a blur.");
    const a = ACTIONS.find(q => q.id === "day"), p = a ? fitting(poolOf(a.lines, c.tier), c) : []; for (let i = 0; i < 3 && p.length; i++) o.push(asLine(pick(p)[1])); return o;
  },
  wear_line(c) { const o = OUTFITS[c.outfit] || { name: "dress" }, n = o.name.toLowerCase().replace(/^her |^just her /, ""); return o.night ? [`b: Only my ${n}. // d: You can see perfectly well what I'm wearing.`] : [`h: My ${n}! // b: Do you like it?`, `h: This old thing? It's my ${n}. // b: I hoped you'd notice.`]; },
  thinking(c, now) { const l = trueThoughts(now).slice(-1)[0], o = ["b: You. // h: And whether we've got enough butter. But mostly you.", "h: Whether fish get thirsty. // b: You did ask.", "b: Nothing I could say out loud without going pink.", "n: Our first picture show. // h: You hummed all the way home and I never told you it was the wrong tune."]; if (l && l.text.length < 110 && !/\b(he|him|his)\b/i.test(l.text) && !/\bI'd never tell\b/.test(l.text)) o.push(`n: Oh... ${l.text} // b: That's all. It's not very deep in there.`, `h: ${l.text} // b: Aren't you glad you asked?`); return o; },
  plans(c, now) { const { min } = juneInfo(now), pl = brain().plan, next = pl && pl.day === dayOf(now) ? pl.blocks.filter(b => b.from > min).slice(0, 2) : []; const nx = dressCtx(c.outfit, c.act, now).next;
    if (next.length) return [`h: ${cap(lst(next.map(b => mine(ACTIVITIES[b.act].doing) + (b === next[0] ? " at about " + hourly(b.from) : ""))))}. // b: Unless you've got something nicer in mind.`]; return min >= H(19) || min < H(4) ? ["h: Tonight? You, me, and my feet up. // b: Tomorrow can look after itself."] : [`n: There's ${(ACTIVITIES[nx] || {}).task || "supper"} to see to. // h: Otherwise, I'm all yours.`]; },
  supper_line(c, now) { const q = c.min; if (G.S.ateOut && now < G.S.ateOut) return ["h: After all we just ate? // b: I couldn't fit in a pea."]; if (q >= H(19, 45) || q < H(4)) return ["h: We've had it, silly! It was {supper}. // b: Was it that forgettable?"]; if (q < H(10)) return ["h: It's hardly breakfast! // b: But it's {supper}, since you ask. I've got it all planned."]; if (c.act === "dinner") return ["h: You're looking at it! {Supper}. // b: Eat it while it's hot."];
    return ["h: {Supper}! // b: Mother's recipe, so if it's awful, we'll blame her.", "B: {Supper} tonight. // h: We eat at about seven. Come hungry.", "h: I'm making {supper}. // b: Act surprised when I bring it in."]; },
  herhungry(c) { const h = brain().needs.hungry; return h > 60 ? ["b: Starving, a little. // h: I've been nibbling the edges of things."] : h > 30 ? ["n: I could eat a cookie. // b: I could always eat a cookie."] : ["h: No, I'm full as a tick. // b: That's Daddy's saying, not mine."]; },
  hertired(c) { const h = brain().needs.tired; return h > 65 ? ["z: A bit. I've been on my feet since the milk came. // b: Sit with me a minute?"] : c.min < H(11) && c.min > H(5) ? ["h: I slept like a log. // b: You stole the blanket at three and gave it back at four."] : ["h: Me? I could go for hours yet. // b: Don't test me."]; },
  gossip(c, now) { return ["h: Mrs. Kowalski's cat got into the Millers' kitchen and ate a whole ham. // B: The whole ham! He couldn't walk home.", "n: Mr. Tuttle says there's a new family coming to the corner house. // h: I've been practicing my hello.", "h: Mrs. Kowalski asked me in for coffee. I stayed an hour! // b: I didn't spill a thing.", "w: Mrs. Kowalski thinks the milkman's sweet on the lady at number twelve. // h: I said I couldn't possibly comment. Then I commented.", "h: The Miller boy's learned a second song on the piano. // n: It sounds a lot like the first one.", "n: Somebody's been leaving tomatoes on people's porches. // h: Nobody knows who. I hope they never stop.", "h: Mr. Tuttle's got a new bicycle bell. He rings it at every house. // b: I think he's in love with it."]; },
  time_line(c, now) { const t = hourTxt(Math.floor(juneInfo(now).min)).replace(/ [AP]M$/, ""); return c.min >= H(23) || c.min < H(4) ? [`z: It's ${t}. // b: Goodness. We're both going to be sorry tomorrow.`] : [`h: It's ${t}, {pet}. // b: Have you got somewhere to be?`, `n: ${t}, by the kitchen clock. // h: It runs two minutes fast. I like to be early.`]; },
  date_line(c, now) { const d = juneDate(now), t = `${DAY_NAMES[d.getDay()]}, the ${d.getDate()}${[, "st", "nd", "rd"][d.getDate() % 10 * (Math.floor(d.getDate() / 10) !== 1)] || "th"} of ${d.toLocaleDateString("en-US", { month: "long" })}`; return [`h: It's ${t}. 1956, all day long. // b: I've got a calendar with kittens on it.`]; },
  weather_line(c, now) { const w = weather(now); if (!w) return ["h: It's a nice enough day out there. // b: It's nicer in here."];
    if (w.wet) return { rain: ["n: It's raining. // b: I like it. It makes the house feel like a ship.", "n: Coming down like anything. // h: Good thing we've got no reason to go out."], storm: ["a: It's a proper storm. // b: Stay close? Every time it thunders I forget I'm a grown woman."], snow: ["B: It's snowing! // h: It's sticking to the porch rail and everything!", "h: Snow! // b: My nose goes red just looking at it."] }[w.kind];
    if (w.ground > 0.5) return ["h: There's snow over everything. It's like living in a cake."]; if (w.cold) return ["n: Bitter cold, but dry. // h: Wear the scarf I made you. The good side's the one without the hole.", "n: Cold as a milk bottle. // b: Come and stand by the stove with me."]; if (w.cover > 0.5) return ["n: Gray as dishwater. // h: It suits a quiet day."];
    return c.night ? ["h: Clear as a bell. You can see all the stars from the porch."] : ["h: It's lovely out! Not a cloud. // b: It seems a shame to waste it on the wash.", "h: Bright and clear. // b: I've had the curtains open since breakfast."]; },
  holiday_line(c, now, x) { const h = holToday(now), d = juneDate(now), m = d.getMonth(), day = d.getDate();
    if (h && !/\bresolution/.test(String(x || ""))) return [`B: It's ${HOLIDAYS[h].name.replace("June's", "my").replace(/^your/, "our")} today! // h: Didn't you see? I've been fussing since I got up.`]; if (m === 11 && day >= 24 && day <= 26) return day === 25 ? ["B: Merry Christmas, {pet}! // b: Our first one in our own house. I keep having to sit down."] : day === 24 ? ["B: It's Christmas Eve! // b: I've been good. I've been so good. I only shook one box."] : ["h: I hope you had a merry Christmas. // b: I don't want to take the tree down till it's bald."];
    if (m === 11) { const n = 25 - day; return n > 0 ? [`B: Only ${n} more ${n === 1 ? "day" : "days"} till Christmas! // h: I'm not counting. It's on the kitchen calendar, in red.`, "h: I love it all. The tree, the tin star, the terrible fruitcake. // b: Mostly I love that it's ours this year."] : ["h: Nearly a new year! // b: I liked this one. It had you in it."]; }
    const s = holState(now).ahead[0]; return s && HOLIDAYS[s[1]] ? [`h: It's ${HOLIDAYS[s[1]].name.replace("June's", "my").replace(/^your/, "our")} next! // b: I've got plans. Most of them involve paper streamers.`] : ["h: I like all of them. // b: Any excuse for a pie, really."]; },
  gift_line() { const g = Object.keys(G.S.gifts || {}).filter(id => G.S.gifts[id]), n = { flowers: "the flowers", chocolates: "the chocolates", ribbon: "my ribbon", record: "my records", perfume: "my perfume", bracelet: "my bracelet", note: "your notes" }; const h = g.filter(id => n[id]); return h.length ? [`h: I treasure ${n[pick(h)]}. // b: I look at it when you're out, and I feel looked after.`, "b: I love everything you've ever given me. // h: I'd run back into a fire for it. After you."] : ["b: You don't have to give me things. // h: But I'd never say no to a daisy."]; },
  birthday(c, now) { const [m, d] = holOwn().birthday; return [`h: A lady never tells! // b: Twenty-four and a bit. And my birthday's ${MONTHS[m - 1]} ${d}. Not that you'd need to write that down.`]; },
  help(c) { return ["h: You can tell me anything, {pet}. // b: About your day, or how you feel. Or ask me about mine.", "h: Ask me to dance, or sit with me, or put the radio on. // b: Or just tell me something. I'm easy to please.", "h: Well, you could kiss me, or take me out, or ask what's for supper. // b: In any order."]; },
  helpher(c) { return available("act", c).some(a => a.id === "helpcook") ? ["B: You could help me with supper! // h: Ask me nicely and I'll let you stir."] : available("act", c).some(a => a.id === "dishes") ? ["h: You dry, I'll wash? // b: You always miss the same fork. I love that fork."] : ["b: You're sweet. // h: Just sit where I can see you. It makes the work go quicker.", "h: I've got it all in hand. // b: But you could hand me things, and look handsome."]; },
  bedplan(c) { return c.night ? ["z: Soon as I've put the lights out. // b: Keep my side warm?", "b: In a minute. I like the last bit of the day too much."] : ["h: At this hour? // b: You rascal."]; },
  remember(c, now, x) { return recallLine(x, now); },
  songline() { const R = radio(), st = R.on && JuneSongs.STATIONS.find(q => q.id === R.st); return st ? [`h: That's "${st.name}". // b: I know all the words. Well, most of the words. Well, the tune.`, "h: I like this one, too. // b: It makes me want to do the dishes slowly."] : ["h: The radio isn't on, silly. // b: I could put it on, if you like."]; },
  lastsaid(c, now) { const l = (G.S.log || []).filter(e => e.r === "she").slice(-1)[0]; return l && l.x.trim().length > 1 && l.x.length < 170 ? [`h: I said, "${l.x.replace(/"/g, "'")}" // b: It sounded better the first time.`] : ["b: Oh, I was only thinking out loud."]; },
  whois() { const t = ((own().heard || []).slice(-1)[0] || [""])[0]; return (OWN_WHO.find(([r]) => r.test(t)) || OWN_WHO[0])[1]; },
  opener(c, now) { return openerText(c, now) || "h: What's the nicest thing that happened to you today? ?>goodnews"; },
  factline(c, now) { const ks = Object.keys(own().facts); const k = pick(ks); if (!k) return "h: I like having you near."; const v = own().facts[k]; return pick([`h: I was thinking about you today. Your favorite ${k} is ${v}. // b: See? I keep it all.`, `h: I saw something in the shop window that made me think of you. // b: Because of ${v}. Your favorite ${k}.`]); },
};
const FACE_OF = { neutral: "n", happy: "h", beaming: "B", bashful: "b", pouty: "p", anxious: "a", wink: "w", surprised: "s", kiss: "k", sleepy: "z", down: "d", flirty: "w", glow: "b" };
const asLine = l => steps(l).filter(b => b[3] === undefined || b[3]).map(b => `${FACE_OF[b[0]] || "h"}: ${fillWords(fillTokens(b[1]))}`).join(" // ");

// ---- what he told her
const YOURS = [[/\bhe's\b/gi, "you're"], [/\bhe (is|was|has|does)\b/gi, (m, v) => "you " + { is: "are", was: "were", has: "have", does: "do" }[v.toLowerCase()]], [/\bhe'd\b/gi, "you'd"], [/\bhe'll\b/gi, "you'll"], [/\bmy husband's\b/gi, "your"], [/\bmy husband\b/gi, "you"], [/\bhe (likes|loves|wants|hates|works|lives|says|takes|makes|gets|goes|needs|thinks|feels|keeps|comes|calls|grew|remembers|enjoys)\b/gi, (m, v) => "you " + v.replace(/^(goes)$/, "go").replace(/s$/, "")], [/\bhe\b/gi, "you"], [/\bhim\b/gi, "you"], [/\bhis\b/gi, "your"]];
const toYou = t => cap(YOURS.reduce((s, [r, w]) => s.replace(r, w), t)).replace(/([.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
function recallLine(x, now) {
  const Ab = own().about || {}, ask = String(x || "").toLowerCase(), hitAb = [["birthday", /\bbirthday\b|\bborn\b/], ["age", /\bhow old\b|\bmy age\b/], ["allergy", /\ballerg/], ["hometown", /\bfrom\b|\bhometown\b|\bgrew up\b/], ["middle name", /\bmiddle name\b/], ["pet", /\b(dog|cat|pet|bird|horse)\b/], ["plays", /\bplay\b|\binstrument\b/], ["work", /\bwork\b|\bjob\b|\bliving\b/]].find(([k, r]) => Ab[k] && r.test(ask));
  if (hitAb) { const v = Ab[hitAb[0]]; return { birthday: `h: ${v}! // b: It's on the calendar, in red.`, age: `h: ${v}. // b: And not a day over.`, allergy: `n: ${cap(v)}. // h: I check every label.`, hometown: `h: ${v}. // b: You told me. I kept it.`, "middle name": `h: ${v}. // b: I'm saving it for when I'm cross.`, pet: `h: You told me. A ${v}. // b: Give a pat from me.`, plays: `h: You play ${v}. // b: I'm still waiting for my concert.`, work: `h: You told me. ${cap(v)}. // b: I listen, you know. Even with the tap running.` }[hitAb[0]]; }
  const q = String(x || "").toLowerCase(), f = own().facts, key = Object.keys(f).find(k => q.includes(k));
  if (key) return [`h: Your favorite ${key} is ${f[key]}. // b: You thought I wasn't listening.`, `B: ${cap(f[key])}! // h: I'd know that in my sleep.`];
  const k = keywords(q.replace(/\b(remember|remembered|favorite|know|name|told|tell)\b/g, " ")), v = vec([...k].join(" ")), all = memsArr().filter(m => !/^While he was away/.test(m.text));
  let best = null, bs = 0; for (const m of all) { const s = overlap(k, keywords(m.text)) + (k.size && v ? Math.max(0, dot(v, vec(m.text.toLowerCase())) - 0.35) : 0) + m.imp / 100 + (m.by === "june" ? 0.05 : 0); if (s > bs) { bs = s; best = m; } }
  if (!k.size) { const m = all.filter(m => m.by === "june" || m.imp >= 6); best = m.length ? pick(m) : null; bs = 1; }
  if (/\bfavorite\b/.test(q) && !key) return ["b: You've never told me! // h: Tell me now, and I'll never have to ask again."];
  if (!best || bs < 0.55) return ["n: I'm not sure I do. // b: Tell me again? I like hearing you tell things.", "b: It's on the tip of my tongue. // n: No. It's gone. Remind me?"];
  const asked = best.text.match(/^He asked me to remember: "(.+)"$/); if (asked) { const y = cap(asked[1].replace(/\b(i am|i'm|i was|i|my|me|mine|myself)\b/gi, w => ({ "i am": "you are", "i'm": "you're", "i was": "you were", i: "you", my: "your", me: "you", mine: "yours", myself: "yourself" })[w.toLowerCase()])); return [`h: ${y}. // b: You asked me to remember, and I did.`, `n: Let me think. ${y}. // h: See? It's all in there.`, `b: ${y}. // h: I wouldn't forget that.`]; }
  const t = toYou(best.text.replace(/^Diary, [^:]*: /, "")).replace(/ \/\/ /g, ", ").slice(0, 150); return [`h: Of course I do. ${t} // b: I keep all of it.`, `n: Let me think. ${t} // h: See? It's all in there.`, `b: ${t} // h: I wouldn't forget that.`];
}
const PEOPLE = "brother|sister|mother|father|grandmother|grandfather|grandma|grandpa|friend|best friend|boss|uncle|aunt|cousin|neighbor|dog|cat|horse|bird|roommate|partner|coworker|son|daughter|nephew|niece|teacher|parents";
const cut = (s, n) => String(s).trim().replace(/[.!?,;\s]+$/, "").slice(0, n);
function factIn(raw, t, now) {          // { mem, imp, line, x, fact, name } when he tells her something about himself
  const r = raw.trim().replace(/[.!?]+$/, "").replace(/[‘’]/g, "'"); let m;
  if ((m = r.match(/\b(?:call me|my name is|my name's|the name is|the name's) ([A-Za-z][A-Za-z'-]{1,18})(?: (?:please|instead|now|from now on))?$/i)) && !/^(later|back|when|tonight|tomorrow|crazy|old|if|a|the|what|whatever|yours|not|an|stupid|silly|lucky|sometime|soon|dear|honey|darling)$/i.test(m[1])) return { name: cleanName(cap(m[1])) };
  if ((m = r.match(/\bmy (?:favou?rite|fav|fave) ([a-z ]{2,24}?) (?:is|are|was|has always been|would be|has to be|'s) (.{2,60})$/i))) { const k = m[1].toLowerCase().replace("colour", "color"), v = cut(m[2], 60).replace(/^(probably|definitely|always|also) /i, ""); return { fact: [k, v], mem: `His favorite ${k} is ${v}.`, imp: 6, line: ["h: {X}? // b: I'll remember that. I'm collecting things about you.", "B: {X}! // h: That goes straight in the front of my head, where I keep the good things."], x: v }; }
  if ((m = r.match(/^(?:please |and |oh |so )*(?:remember|don'?t forget|make sure you remember|i want you to remember)(?: that| this:?)? (.{4,140})$/i)) && !/^(when|the time|our|how|me)\b/i.test(m[1]) && !/\?$/.test(raw)) return { mem: `He asked me to remember: "${cut(m[1], 140)}"`, imp: 8, line: ["h: I won't forget. // b: I'll tie a string round my finger, too.", "n: I've got it. // h: Right next to your collar size."] };
  if (/\?\s*$/.test(raw) || isQ(raw, t)) return null;
  if ((m = r.match(new RegExp(`\\bmy (${PEOPLE})(?:'s name is|'s called| is called| is named|, named) ([A-Za-z' ]{2,24})$`, "i")))) return { mem: `His ${m[1].toLowerCase()}'s name is ${cut(m[2], 24)}.`, imp: 7, line: ["h: {X}. // b: I'll remember. I like knowing your people's names."], x: cut(m[2], 24) };
  const ab = (k, v, mem, line, x) => { (own().about || (own().about = {}))[k] = cut(v, 60); return { mem, imp: 7, line, x: x || cut(v, 60) }; };
  if ((m = r.match(/\bmy birthday(?:'s| is|, it's) (?:on )?(?:the )?([a-z]+ \d{1,2}(?:st|nd|rd|th)?|\d{1,2}(?:st|nd|rd|th)?(?: of)? [a-z]+|\d{1,2}\/\d{1,2})/i))) return ab("birthday", cap(m[1]), `His birthday is ${cap(m[1])}.`, ["B: {X}! // h: I'm writing it on the calendar, in red. There'll be a cake.", "h: {X}. // b: I won't forget. Mother says wives have a drawer in their heads for it."]);
  if ((m = r.match(/^(?:i'm|i am|i'll be|i turned|i just turned|i'm turning) (\d{2})(?: years old)?$/i)) && +m[1] > 17) return ab("age", m[1], `He is ${m[1]} years old.`, ["h: {X}! // b: It looks well on you.", "b: {X}. // h: That's a good, sturdy number."]);
  if ((m = r.match(/^i(?:'m| am) allergic to (.{3,40})$/i))) return ab("allergy", m[1].toLowerCase(), `He is allergic to ${cut(m[1], 40)}.`, ["a: Allergic! // h: {X}? Not through my door. I'll stand guard with the broom."]);
  if ((m = r.match(/^(?:my hometown is|i(?:'m| am| come| was born)(?: originally)? (?:from|in)|i grew up in) ([A-Za-z][A-Za-z ,.'-]{2,40})$/i)) && !/^(work|bed|the (shower|kitchen|bedroom|living|yard|mood|middle|office)|a |love|trouble|pain|here|there|my|your|town|charge|heaven|it)\b/i.test(m[1])) return ab("hometown", m[1], `He told me he's from ${cut(m[1], 40)}.`, ["h: {X}. // b: I like the way you say it.", "b: {X}! // h: Does it look like you'd think?"]);
  if ((m = r.match(/^my middle name(?:'s| is) ([A-Za-z'-]{2,20})$/i))) return ab("middle name", cap(m[1]), `His middle name is ${cap(m[1])}.`, ["h: {X}! // b: Now I know what to shout when you leave your shoes on the stairs."]);
  if ((m = r.match(/^(?:we|i)(?: have|'ve got| got| just got| own) (?:a|an|two|three) (dog|cat|bird|horse|puppy|kitten|parrot|rabbit|hamster|turtle|goldfish|fish)s?(?:,? (?:named|called|and (?:his|her|its) name(?:'s| is)) ([A-Za-z' ]{2,24}))?$/i))) return ab("pet", m[2] ? `${m[1].toLowerCase()} called ${cap(m[2])}` : m[1].toLowerCase(), m[2] ? `He has a ${m[1].toLowerCase()} called ${cap(m[2])}.` : `He has a ${m[1].toLowerCase()}.`, m[2] ? ["B: {X}! // h: That's a very good name. I'd salute."] : ["B: You do? // n: What's the name? // b: A person ought to be introduced."], m[2] ? cap(m[2]) : m[1].toLowerCase());
  if ((m = r.match(/^i play (?:the )?(guitar|piano|drums|violin|trumpet|banjo|harmonica|bass|chess|golf|tennis|baseball|basketball|football|soccer|poker)$/i))) return ab("plays", m[1].toLowerCase(), `He plays ${m[1].toLowerCase()}.`, ["B: You do? // h: How did I marry you, and not know that?", "h: The {x}? // b: Show me sometime. I'll clap in the wrong places."]);
  if ((m = r.match(/^(?:i work (?:as|for|at) (?:an? )?|my (?:real )?job is |i'm (?:really )?an? )((?:[a-z-]+ ){0,2}(?:teacher|nurse|doctor|engineer|mechanic|driver|cook|chef|carpenter|plumber|electrician|farmer|lawyer|writer|artist|programmer|developer|designer|manager|accountant|salesman|soldier|pilot|firefighter|fireman|policeman|cop|welder|student|musician|librarian|janitor|cashier|clerk|scientist|painter|builder|contractor|warehouse|factory|hospital|school|bank|restaurant|store|garage))$/i))) return ab("work", m[1].toLowerCase(), `He told me about his work: ${m[1].toLowerCase()}.`, ["h: You tell it so nicely. // b: I'd ask you everything, but supper would burn."]);
  if (/^(i'm|i am|i was|i've|i|my|we|when i was|as a (kid|boy|child)|back when|growing up)\b/i.test(r)) {
    if (/\b(born in|grew up|raised|from [A-Z]|when i was (a|little|young|\w+teen|\d+)|as a (kid|boy|child)|growing up|(?<!get )used to (?!this|it|that|you)|in the army|in korea)\b/.test(r)) return { mem: `He told me: "${cut(r, 170)}"`, imp: 6, line: ["h: I didn't know that! // b: Tell me more sometime. I like the bits from before me.", "b: I can just picture you. // h: I wish I'd known you then."], soft: true };
    if (/\b(tomorrow|next (week|month|year)|this (weekend|saturday|sunday)|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i.test(r)) return { mem: `On ${juneDate(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} he told me: "${cut(r, 150)}"`, imp: 6, line: !/\b(interview|exam|test|speech|meeting|presentation|audition|match|race|review|appointment|surgery|start)\b/i.test(r) ? ["n: I'll put it on the calendar. // b: I like having things written on it that are yours.", "h: Is that so? // n: I'll remember. Remind me the night before, all the same."] : ["n: I'll remember. // h: I'll cross my fingers for you, and my toes. I can do both at the sink.", "h: You'll be wonderful. // b: Come and tell me how it went."], soft: true };
    if (new RegExp(`\\bmy (${PEOPLE})\\b`, "i").test(r) && r.split(" ").length > 3) return { mem: `He told me: "${cut(r, 170)}"`, imp: 5, soft: true };
  }
  if ((m = r.match(/^(?:and |but |oh |well |so )*i (?:really |just |absolutely |do |also )*(love|like|enjoy|adore|hate|can't stand|cannot stand|don'?t like|dislike|despise) (.{3,50})$/i)) && !/^(my|you|it|that|this|when|how|your|him|her|them|us|to|being|the way|talking|spending|our)\b/i.test(m[2])) {
    const bad = /hate|stand|don|dis|desp/i.test(m[1]), v = cut(m[2], 50).toLowerCase().replace(/\bmy\b/g, "your"); return { mem: `He ${bad ? "can't stand" : "likes"} ${v.replace(/\byour\b/g, "his")}.`, imp: 5, line: bad ? OWN_FALL.hates : OWN_FALL.likes, x: v, soft: true }; }
  if ((m = r.match(/\bi promise(?: that| you)?,? (.{4,120})$/i))) return { mem: `He promised me: "${cut(m[1], 120)}"`, imp: 8, line: ["b: A promise. // h: I'm putting that one in my box.", "h: I'll hold you to it. // b: Gently."] };
  return null;
}

// ---- small movements that go with what she says
const BODY_FOR = { hello: ["wave", "own_sway_wave"], bye: ["wave", "blow_kiss"], goodnight: ["blow_kiss"], gowork: ["blow_kiss"], thanks: ["curtsy"], compliment_pretty: ["shy_sway", "own_hair_tuck", "twirl", "curtsy"], compliment_kind: ["own_touched", "shy_sway"], loveyou: ["blow_kiss", "own_touched"], promotion: ["jump_joy", "own_hooray", "own_clap_happy"], hishappy: ["own_clap_happy", "jump_joy"], laugh: ["own_giggle"], joke_me: ["own_giggle"], yes: ["nod_yes"], insult: ["pouty"], teasing: ["pouty"], flirt: ["own_flustered", "shy_sway"], saucy: ["own_flustered"], thinking: ["own_thinking"], whatthink: ["own_thinking"], ownbirthday: ["own_clap_happy"], proud: ["own_touched"] };
const FROM_ACT = { compliment_pretty: "pretty", flirt: "flirt", loveyou: "love" };          // the game's own Talk options say these too, with their own scenes
const HOMEY = new Set("coldinhere mykitchen comfycouch houseasks setalarm slippers bringdrink wherestuff housebroke likedroom livinghere lovehouse howclean whatbaked tryone packlunch leftlunch lookcomfy raceyou coldfeet mycardigan dishthoughts goodcoffee drychicken ismore plans4us fivemore offerdrink cookrequest inviteover myletters likegarden ghosts wherewant howlongtake dontwaitup letmecarry whatsthis didchore tvtonight childpics funbaking cleanhouse shopping busy_her cook_for rest_her quiethere misplaced telephone compliment_cook supper hishungry songon stayin sleepplans bedword movefurn yourthings jarhelp dinnerthanks coffeeq histhirsty hiscold weather whatwear badcook recipes areyouhungry".split(" "));          // talk of the house: out on a date she looks about her instead
const CONTENTLESS = new Set(["yes", "no", "maybe", "laugh", "what"]);
const STRONG = new Set(["loveyou", "compliment_pretty", "compliment_kind", "compliment_cook", "sorry", "bye", "insult", "goodnight", "saucy", "flirt", "bereave", "promotion", "lostjob", "crisis", "gowork", "missyou", "help", "lastsaid", "supper", "doing", "time", "hissick", "histired", "hisstress", "hiscold", "hishungry", "histhirsty", "thanks"]);

// ================================================================ keeping up with a conversation
let lastMsg = "";
const WHY_RX = /^(but |and |so )?(why|how come|why('s| is) that|why not|what for|for what|why do you (say|think) (that|so)|what makes you (say|think) (that|so)|how so|because)$/, MORE_RX = /^(but |and |so |then |please |oh )*(go on|tell me more|more|and|and then|then what|and then what|then|what happened( next| then| after( that)?)?|like what|such as|what else|anything else|who|keep going|continue|i want to hear more|say more|tell me( about it)?|what('?s| is) (it|that) about|what was it|which one|what kind|what about it|do tell|i'm listening|i want to know more|elaborate|explain)$/;
const REALLY_RX = /^(oh )?(really|is that (so|right|true)|for real|are you sure|seriously|you did|you do|do you|did you|were you|you are|you were|you have|have you|no way|honestly)$/, YOU_RX = /^(and |but |so |what |how )*(about )?(you|yourself|yours)( then| too)?$|\b(what|how) about (you|yourself|yours)$|^(and )?(you )?what (do|would|did|are) you( (think|say|pick|like|choose))?$/;
function hookTalk(id, t, c, now, date) {          // an old subject opens a longer talk, when they haven't had it lately
  const nw = !date && lifeNews(now); if (nw && (["whatsnew", "neighbors"].includes(id) || (["herday", "howareyou"].includes(id) && c.tod !== "morning" && Math.random() < 0.5))) return talkStart(nw.id, c, now, true);
  if (id === "family") id = /\b(mother|mom|mama)\b/.test(t) ? "hermother" : /\b(father|dad|daddy)\b/.test(t) ? "herfather" : /\bsisters?\b/.test(t) ? "hersisters" : id;
  const all = talkBook().hooks[id]; if (!all) return null; const tn = tone(t), h = all.find(q => q.tone && q.tone === tn) || all.find(q => !q.tone); if (!h || h.id === "t_news") return null;
  if (!fresh(h.id, now, id === "workday" || /^his/.test(id) ? 5 : 48) || (!/^(workday|his|promotion)/.test(id) && Math.random() < 0.25)) return null;
  return talkSay(h.id, h.n, c, now);
}
function followUp(t, c, now, P) {
  const O = own(), L = O.last && now - O.last.at < 12 * MIN && now >= O.last.at ? O.last : null, B = readBook(), it = L && B.byId[L.id];
  if (YOU_RX.test(t)) {
    const A = P && B.asks[P.id], l = A && A.back.length ? A.back : !A && it && it.back.length ? it.back : A ? OWN_MORE.you : null; if (!l) return null;
    if (A && A.mem) O.pend = P; return { beats: speak(choose("back_" + (A ? P.id : L.id), l, c, now), c, now), why: "you" };          // (her question to him still stands)
  }
  const kind = WHY_RX.test(t) ? "why" : MORE_RX.test(t) ? "more" : REALLY_RX.test(t) ? "really" : null; if (!kind || !L) return null;
  if (P && P.id !== "chatq" && kind !== "why" && /^(yes|go on)/.test(t)) return null;
  if (it && it.more.length && kind !== "really") { const left = it.more.filter(l => !(L.told || []).includes(l)); if (left.length) { const l = pick(left); O.last = { id: L.id, at: now, told: (L.told || []).concat(l) }; return { beats: speak(l, c, now), why: "more:" + L.id }; } }
  if (kind === "more" && it && it.says.length > 2 && /fact/.test(it.flags) && !L.again) { O.last = { id: L.id, at: now, told: L.told, again: 1 }; return { beats: speak(choose(it.id, it.says, c, now), c, now), why: "more:" + L.id }; }
  return { beats: speak(choose("m_" + kind, OWN_MORE[kind], c, now), c, now), why: kind };
}
// his sentence turned round to him: "I painted the fence" -> "You painted the fence"
const TURN = { i: "you", "i'm": "you're", "i've": "you've", "i'd": "you'd", "i'll": "you'll", my: "your", me: "you", mine: "yours", myself: "yourself", am: "are" };
function reflect(raw) {
  let t = raw.trim().replace(/[‘’]/g, "'").replace(/[.!…]+$/, "").replace(new RegExp(`,? (?:${PETS})$`, "i"), "").replace(/^(?:(?:well|so|oh|and|but|hey|honey|today|yesterday|anyway|guess what|listen|actually|also|um)[,! ]+)+/i, "").replace(/ (today|just now)$/i, "").replace(/\b(im|ive)\b/gi, m => m.toLowerCase() === "im" ? "I'm" : "I've");
  if (/\?$/.test(t) || !/^(i|i'm|i've|my|we|we've)\b/i.test(t) || /\b(you|your|you're|u|lol|fuck|shit)\b/i.test(t)) return null;
  const W_ = t.split(/\s+/); if (W_.length < 3 || W_.length > 11 || /^i (think|guess|mean|suppose|wonder|know|hope|wish|want|need|feel|don't|can't|love|like|hate|just)\b/i.test(t)) return null;
  const verb = (W_[1] || "").toLowerCase(); if (/^i$/i.test(W_[0]) && !(/(ed|t|ght|ew|id|ot|ade|old|ent|ame|ave|oke|ook|an|aw|ell|elt|ore|ose|un|ang|ank|as|ad|ove|ound|it)$/.test(verb) || /^(was|had|have|got|go|work|play|live|finally|almost|nearly|just|also)$/.test(verb))) return null; if (/^(have|had|got|go)$/.test(verb) && /^to$/i.test(W_[2] || "")) return null;
  let out = W_.map(w => { const k = w.toLowerCase().replace(/[,;]$/, ""), m = TURN[k]; return m ? m + (/[,;]$/.test(w) ? "," : "") : w; }).join(" ").replace(/\byou was\b/g, "you were").replace(/\b(and|or) you\b(?= \w+$)/g, "$1 you");
  return out.length < 75 && !/[{}|]/.test(out) ? cap(out) : null;
}
// ---- what she knows: sums, spelling, capitals, days, and the odd fact
const NUMS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "), TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const digits = t => t.replace(new RegExp(`\\b(${TENS.join("|")})(?:[ -](${NUMS.slice(1, 10).join("|")}))?\\b`, "g"), (m, a, b) => (TENS.indexOf(a) + 2) * 10 + (b ? NUMS.indexOf(b) : 0)).replace(new RegExp(`\\b(${NUMS.join("|")})\\b`, "g"), m => NUMS.indexOf(m)).replace(/\b(\d+) hundred(?: and)?(?: (\d+))?\b/g, (m, a, b) => +a * 100 + (+b || 0)).replace(/\ba (dozen|hundred|thousand)\b/g, (m, a) => ({ dozen: 12, hundred: 100, thousand: 1000 })[a]);
const nice = n => (Math.round(n * 100) / 100).toLocaleString("en-US");
// it's 1956 in this house: what came later, she's never heard of (OWN_LATER in own_more.js: kind | pattern, then her lines)
function tooNew(msg) { const s = String(msg).toLowerCase().replace(/[‘’]/g, "'"); for (const [k, r, says] of OWN_LATER) if (r.test(s)) return [k, says]; return null; }
// herself and what's around her: answered from what is really so (and really drawn), never from a guess
const OWN_ROOM = {      // room: what stands in it, by daylight or not
  kitchen: ["the stove, the icebox, the sink under the window with my blue curtains, and the telephone on the wall", "The floor's all checkers. I hop it when nobody's looking."],
  dining: ["our table with the good cloth on, the china cabinet, and the blue curtains", "Those are the wedding plates. I count them."],
  living: ["the green couch, your yellow armchair, the big radio, the bookshelf and the fern", "It's my favorite room to do nothing in."],
  bedroom: ["our bed, the wardrobe, and the pink curtains", "I picked the blue for the walls. It's like waking up outdoors."],
  bathroom: ["the tub, the sink and the mirror, and all that green tile", "It echoes. I sound like Patti Page in here."],
  study: ["my sewing machine, the dress form, my old typewriter, and the shelf with my keepsake box", "The dress form's the only one who holds still for a fitting."],
  backyard: ["the clothesline, my lawn chair, the white fence, and the trees behind", "It's not big, but it's all ours."],
  porch: ["the red front door, the mailbox, and my rocking chair", "I can see the whole street from here. Not that I look."],
};
const OWN_WHERE = [[/\b(tele)?phone\b/, "kitchen", "On the kitchen wall"], [/\bcalendar\b/, "kitchen", "On the kitchen wall, under the telephone"], [/\b(ice ?box|fridge|refrigerator)\b/, "kitchen", "In the kitchen, by the sink"], [/\b(stove|oven)\b/, "kitchen", "In the kitchen"], [/\btypewriter\b/, "study", "On the desk in the sewing room"], [/\bsewing machine\b/, "study", "In the sewing room"], [/\bkeepsake box\b/, "study", "On the shelf in the sewing room"],
  [/\b(china|good plates|china cabinet)\b/, "dining", "In the cabinet in the dining room"], [/\bcouch|sofa\b/, "living", "In the living room"], [/\bradio\b/, "living", "The big one's in the living room, and the little one's on the kitchen counter"], [/\b(books|bookshelf|bookcase)\b/, "living", "On the shelf in the living room"], [/\b(wardrobe|closet)\b/, "bedroom", "In the bedroom"], [/\b(bathtub|tub|shower)\b/, "bathroom", "In the bathroom"], [/\b(clothes ?line|lawn chair)\b/, "backyard", "Out in the backyard"], [/\b(rocking chair|mailbox)\b/, "porch", "Out on the front porch"]];
function aware(full, c, now) {
  const say = (why, t) => ({ why, beats: speak(t, c, now) }), R = OWN_ROOM[c.room], q = full.replace(/[?!.]+$/g, "").trim();
  if (/^(so |and )?(what('?s| is| do you have| have you got| can you see| do you see)) (all )?(around (you|here|us)|(you )?in (here|this room|the room|there with you)|(can )?you see( (around you|in here|from there|right now))?|see)$|^what do you see( (around you|in here|from there|right now))?$|^(describe|tell me about) (the|this|your) (room|surroundings)( .*)?$|^look around( .*)?$/.test(q) && R) {
    const more = c.room === "living" && c.home && c.home.tv ? " And the television!" : ""; return say("around", `h: Well, there's ${R[0]}.${more} // b: ${R[1]}`); }
  if (/^(what did|what have) i (just )?(say|said|tell you|told you|ask|asked)( you)?( just now| a (second|minute|moment) ago)?$/.test(q) && (/just|ago/.test(q) || /say$/.test(q))) {
    const l = (G.S.log || []).filter(e => e.r === "he" && e.x && String(e.x).toLowerCase().replace(/[?!.]+$/g, "").trim() !== q).slice(-1)[0];
    return say("hesaid", l && l.x.length < 140 ? `h: You said, "${l.x.replace(/"/g, "'").replace(/\/\//g, " ")}" // b: I do listen, you know.` : "n: Not a thing, till now. // h: I was enjoying the quiet, but this is better."); }
  const w = q.match(/^(?:where(?:'s| is| are| do we keep) |do you know where )(?:the |our |my |your )?(.+?)(?: is| are)?$/); if (w) { const e = OWN_WHERE.find(([r]) => r.test(w[1])); if (e) return say("wherething", e[1] === c.room ? `h: Right here in the room with us, silly. // b: Are you teasing me?` : `h: ${e[2]}. // b: Same as yesterday. I haven't moved a thing.`); }
  if (/^(are you|you'?re|you are) (sitting|standing|lying|laying|kneeling)( (down|up|in bed))?( (right )?now)?$/.test(q)) {
    const b = G.bodyNow ? G.bodyNow(c, now) : "", is = c.inBed ? "lying" : /kneel/.test(b) ? "kneeling" : /sitting/.test(b) ? "sitting" : /standing|walking/.test(b) ? "standing" : c.sitting ? "sitting" : "standing", a = /lying|laying/.test(q) ? "lying" : q.match(/sitting|standing|kneeling/)[0], what = { lying: "in bed", sitting: "sitting down", standing: "on my feet", kneeling: "down on my knees" }[is];
    return say("posture", a === is ? `h: I am! I'm ${what}, ${"{inroom}"}.` : `h: No, I'm ${what}, {inroom}. // b: You can see me perfectly well.`); }
  if (/^what colou?r (is|are) your (hair|eyes)$|^what colou?r (hair|eyes) do you have$|^(describe yourself|what do you look like)$/.test(q)) return say("looks", /hair/.test(q) ? "h: Dark brown, like my mother's. // b: The curl isn't hers, though. That's setting lotion." : /eyes/.test(q) ? "b: Blue, with some gray in. // h: Come closer and check." : "b: Oh, goodness. Dark brown curls, blue-gray eyes, and too much blushing. // h: And whatever you like best. I've got that, too.");
  if (/^(who are you|what('?s| is) your name|what are you called)$/.test(q)) return say("whoiam", "h: I'm June, silly. Your wife! // b: I've got the ring and everything.");
  return null;
}
function know(msg, t, c, now) {
  lastMsg = msg; let m; const low = msg.toLowerCase().replace(/[‘’]/g, "'"), d = digits(low.replace(/(\d),(\d{3})/g, "$1$2"));
  if ((m = d.match(/(-?\d+(?:\.\d+)?)\s*(\+|plus|and|-|minus|take away|less|\*|x|×|times|multiplied by|\/|÷|divided by|over)\s*(-?\d+(?:\.\d+)?)/)) && (/[+*×÷\/=]|\b(plus|minus|times|multiplied|divided|what'?s|what is|how much is|equals?|add|sum)\b/.test(d)) && !(m[2] === "and" && !/\b(add|sum|plus)\b/.test(d)) && !/\b(between|o'clock|\d+\/\d+\/\d+)\b/.test(d)) {
    const a = +m[1], b = +m[3], o = m[2], v = /^(\+|plus|and)$/.test(o) ? a + b : /^(-|minus|take away|less)$/.test(o) ? a - b : /^(\*|x|×|times|multiplied by)$/.test(o) ? a * b : b ? a / b : null;
    if (v === null) return { why: "sum", t: "n: You can't divide by nothing! // h: Miss Tully said the chalk would explode." };
    const big = Math.abs(v) > 144 || v % 1; return { why: "sum", x: nice(v), t: pick(big ? ["n: Wait. I need the back of an envelope. // h: {X}!", "n: Carry the one... // h: {X}. // b: Check it for me? I got a B in arithmetic."] : ["h: {X}! // b: I did it on my fingers. You didn't see.", "h: {X}. // w: Ask me a hard one."]) };
  }
  if ((m = d.match(/\bhalf of (\d+)/))) return { why: "sum", x: nice(+m[1] / 2), t: "h: {X}. // b: I halve recipes all day long." };
  if ((m = d.match(/\b(\d+)(?:%| ?percent) of (\d+)/))) return { why: "sum", x: nice(+m[1] * +m[2] / 100), t: "n: Percents! // h: {X}, I make it. // b: The sales are good practice." };
  if ((m = low.match(/\b(?:how do you|how to|can you|how do i|how would you) spell (?:the word )?["']?([a-z'-]{2,20})/)) || (m = low.match(/^spell (?:the word )?["']?([a-z'-]{2,20})/))) {
    const w = m[1].replace(/[^a-z]/g, ""); if (!W || W.at.has(w)) return { why: "spell", x: w.toUpperCase().split("").join("-"), t: pick(["h: {X}. // b: I won a ribbon for spelling. Third place.", "n: {X}. // h: I'd never send a letter with it wrong. Mother sends them back."]) }; return { why: "spell", t: "n: Goodness, I've never typed that one. // h: Look it up, and then tell me." };
  }
  if (/\bcapital\b/.test(low) && (m = low.match(/\bcapital (?:city )?of (?:the )?([a-z .]+?)\??$/))) { const k = m[1].replace(/^the /, "").trim(), hit = OWN_CAPITALS.split(";").map(q => q.match(/^(?:the )?([a-z ]+?) ([A-Z].*)$/)).find(q => q && q[1] === k); return hit ? { why: "capital", x: hit[2], t: pick(["h: {X}! // b: We had to sing them in school. I still know the tune.", "h: {X}. // w: You thought you'd catch me out."]) } : { why: "capital", t: "n: That's not in the song. // h: I got as far as F in the encyclopedia." }; }
  if ((m = low.match(/\bhow (?:many days|long) (?:until|till|til|to|before|is it (?:until|till|to)) (.+?)\??$/))) {
    const k = m[1], y = juneDate(now), own_ = holOwn(), day = /christmas eve/.test(k) ? [12, 24] : /christmas/.test(k) ? [12, 25] : /new year/.test(k) ? [1, 1] : /valentine/.test(k) ? [2, 14] : /halloween/.test(k) ? [10, 31] : /fourth|4th|independence/.test(k) ? [7, 4] : /your birthday/.test(k) ? own_.birthday : /anniversary/.test(k) ? own_.anniversary : null;
    if (day) { const a = new Date(y.getFullYear(), y.getMonth(), y.getDate()); let b = new Date(y.getFullYear(), day[0] - 1, day[1]); if (b < a) b = new Date(y.getFullYear() + 1, day[0] - 1, day[1]); const n = Math.round((b - a) / 864e5); return { why: "daysto", x: String(n), t: n === 0 ? "B: It's today, silly!" : n === 1 ? "B: One more sleep! // b: I won't get a wink." : pick(["h: {X} days. // b: I've got it marked on the calendar with the kittens.", "n: {X} more days. // h: It sounds long, but you blink, and you're looking for the tape."]) }; }
  }
  if (/\bflip (a|the) coin\b|\bheads or tails\b|\btoss a coin\b/.test(low)) return { why: "coin", t: `n: Up it goes... // h: ${pick(["Heads", "Tails"])}! // b: ${pick(["I nearly lost it down my dress.", "It rolled under the couch, but I saw.", "No going back on it, now."])}` };
  if (/\b(roll|throw) (a|the|some|two)? ?(die|dice)\b/.test(low)) { const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6); return { why: "dice", t: /dice/.test(low) ? `h: ${cap(NUMS[a])} and ${NUMS[b]}! // b: I blew on them first. They do it in the pictures.` : `h: ${cap(NUMS[a])}!` }; }
  if ((m = d.match(/\b(?:pick|choose|think of|give me|say) (?:a |any )?number\b(?:.*?(\d+)\D+(\d+))?/)) && !/\bguess\b/.test(low)) { const a = +m[1] || 1, b = +m[2] || 10; return { why: "number", x: String(a + Math.floor(Math.random() * (Math.max(b - a, 0) + 1))), t: pick(["h: {X}! // b: Did I win something?", "n: Hmm... // h: {X}. // b: It just looked friendly."]) }; }
  if ((m = low.match(/\b(rock|paper|scissors)\b/)) && /^(i (choose|pick|say) )?(rock|paper|scissors)[.! ]*$/.test(low)) { const h = pick(["rock", "paper", "scissors"]), w = { rock: "scissors", paper: "rock", scissors: "paper" }; return { why: "rps", t: h === m[1] ? `s: ${cap(h)}! // h: We're the same! Go again.` : w[h] === m[1] ? `B: ${cap(h)}! I win! // b: Don't sulk. Best of three?` : `n: ${cap(h)}. // p: You win. // h: Again! I wasn't ready.` }; }
  if (/\brock,? paper,? (and )?scissors\b/.test(low)) return { why: "rps", t: "B: Yes! // n: One, two, three... // h: You say yours first. I promise I won't look." };
  if (/\b(fun|random|interesting) fact\b|\bteach me something\b|\btell me something (interesting|i don't know|new)$|\bdid you know anything\b/.test(t)) return { why: "funfact", t: (f => /\/\//.test(f) ? "h: " + f : "h: " + f)(choose("funfact", OWN_FACTS, c, now)) };
  if (isQ(msg, t) || /^(tell me about|do you know|what do you think)/.test(t) || t.split(" ").length < 4) for (const l of OWN_KNOW.trim().split("\n")) { const at = l.lastIndexOf(" | "), q = l.slice(0, at); if (new RegExp(q).test(t)) return { why: "know", t: l.slice(at + 3) }; }
  return null;
}
// ---- little games that take a few turns: O.play = { k, i, n, at }
function playTurn(msg, t, c, now, P) {
  const O = own(), out = (l, x, why) => ({ beats: speak(l, c, now, x), why: why || "play", love: 1 }); let p = O.play && now - O.play.at < 15 * MIN && now >= O.play.at ? O.play : null; O.play = null;
  const quit = /\b(stop|quit|give up|i don't know|no idea|tell me|what is it|don't want to|skip|pass|no clue|dunno|never mind|what)\b/.test(t), next = o => { O.play = Object.assign(p || {}, o, { at: now }); };
  const fresh = (k, list) => { const u = (O.used || (O.used = {}))[k] || (O.used[k] = []); if (u.length >= list.length) u.length = 0; const f = list.map((_, i) => i).filter(i => !u.includes(i)), i = pick(f); u.push(i); return i; };
  // his knock-knock joke
  if (p && p.k === "knock") {
    if (p.n === 1) { next({ n: 2, who: cut(msg, 30) }); return out("h: {X} who?", cap(cut(msg, 30)), "knock"); }
    return out(pick(["n: ... // B: Oh! OH! That's awful! Ha!", "B: Ha! // b: I snorted. Did you hear me snort?", "p: Oh, that's terrible. // h: Do another one."]), "", "knock");
  }
  if (/^knock,? ?knock$/.test(t)) { p = null; next({ k: "knock", n: 1 }); return out("h: Who's there?", "", "knock"); }
  if (p && (p.k === "riddle" || p.k === "trivia")) {
    const [q, a, say] = (p.k === "riddle" ? OWN_RIDDLES : OWN_TRIVIA)[p.i] || [], hit = a && new RegExp(`\\b(${a})s?\\b`).test(t) || (a && new RegExp(`\\b(${a})\\b`).test(digits(t))), again = /\b(another|again|one more|next)\b/.test(t);
    if (hit) { O.lastPlay = { k: p.k, at: now }; return out(pick([`B: ${say} You got it! // b: You didn't even have to think.`, `B: Yes! ${say} // p: I wanted it to take you longer.`]), "", p.k); }
    if (quit) { O.lastPlay = { k: p.k, at: now }; return out(`h: ${say} // ${pick(["b: Don't feel bad. It took me all through the dishes.", "w: Do you want another? Say \"another.\""])}`, "", p.k); }
    if (t.split(" ").length < 8 && !again && !command(msg, t, c, now, { acts: [], outs: [], opts: [], body: [] })) { if ((p.n || 0) >= 2) return out(`n: No... // h: ${say} // b: You were ever so close. Well. You were in the room.`, "", p.k); next({ n: (p.n || 0) + 1 }); return out(pick(["h: No! // b: Try again. Or say you give up.", "w: Not that. // h: Shall I tell you, or do you want another go?", "n: Ooh, good guess. // h: But no."]), "", p.k); }
  }
  if (p && p.k === "ispy") {
    const [a, say, clue] = OWN_ISPY[p.i]; if (new RegExp(`\\b(${a})\\b`).test(t)) return out(`B: Yes! It's ${say}! // h: You're too good at this. ${p.n < 2 ? "I'd got more clues!" : ""}`.trim(), "", "ispy");
    if (/\b(give up|stop|quit|tell me)\b/.test(t)) return out(`h: It's ${say}! // b: You'll see it everywhere, now.`, "", "ispy");
    if (t.split(" ").length < 9) { if (p.n >= 3) return out(`n: No... // h: It's ${say}! // b: My turn to be smug.`, "", "ispy"); const l = clue[p.n]; next({ n: p.n + 1 }); return out(`${pick(["n: No.", "h: Not that!", "b: Nope."])} // h: ${l}`, "", "ispy"); }
  }
  if (p && p.k === "guess") {
    const m = digits(t).match(/\b(\d+)\b/); if (m) { const v = +m[1], n = p.n + 1; if (v === p.i) return out(`B: ${v}! That's it! // h: ${n < 4 ? "Were you reading my mind? What else is in there?" : "It only took you " + (NUMS[n] || n) + " tries."}`, "", "guess"); next({ n }); return out(v < p.i ? pick(["h: Higher!", "n: More than that.", "b: Up a bit."]) : pick(["h: Lower!", "n: Less than that.", "b: Down a bit."]), "", "guess"); }
    if (quit) return out(`h: It was ${p.i}! // b: I'd have held out for longer, but you've got that face.`, "", "guess");
  }
  // starting one
  const L = O.lastPlay && now - O.lastPlay.at < 10 * MIN ? O.lastPlay.k : null, more = /^(tell me |give me |ask me |do )?(another( one)?|one more|again|next( one)?)( please)?$/.test(t);
  if (/\b(riddles?|brain ?teaser)\b/.test(t) && !/\b(i have|i've got|i know|do you like)\b/.test(t) || (more && L === "riddle")) { p = null; const i = fresh("riddle", OWN_RIDDLES); next({ k: "riddle", i, n: 0 }); return out(`${pick(["h: All right!", "n: Let me think.", "h: I've got one."])} // n: ${OWN_RIDDLES[i][0]}`, "", "riddle"); }
  if (/\b(trivia|quiz)\b|\bask me (a )?(hard )?questions? about\b|\btest me\b/.test(t) || (more && L === "trivia")) { p = null; const i = fresh("trivia", OWN_TRIVIA); next({ k: "trivia", i, n: 0 }); return out(`h: Pencils ready? // n: ${OWN_TRIVIA[i][0]}`, "", "trivia"); }
  if (/\b(i spy|(20|twenty) questions|guessing game)\b/.test(t)) { p = null; const i = fresh("ispy", OWN_ISPY); next({ k: "ispy", i, n: 1 }); return out(`B: Oh, good! I'm thinking of something in the house. // h: ${OWN_ISPY[i][2][0]}`, "", "ispy"); }
  if (/\bguess (a|the|my|your|what) number\b|\bnumber game\b|\bthink of a number\b/.test(t)) { p = null; next({ k: "guess", i: 1 + Math.floor(Math.random() * 20), n: 0 }); return out("h: I've got one! Between one and twenty. // b: Go on, guess.", "", "guess"); }
  if (/\btruth or dare\b/.test(t)) return out("b: Truth! // h: Dares make me itch. Go on, ask me anything.", "", "truth");
  return null;
}
// ---- things to remember for him: "remind me to...", and how it went afterwards
const DAYS = "sunday monday tuesday wednesday thursday friday saturday".split(" ");
function whenIs(t, now, wake) {          // -> { at, told } | null; at in the game's clock
  const d = juneDate(now), T = digits(t); let m, day = null, min = null; const cur = d.getHours() * 60 + d.getMinutes();
  if ((m = T.match(/\bin (?:about )?(\d+|an?|half an|a few|a couple of) (minute|min|hour|hr|day)s?\b/))) { const n = /half/.test(m[1]) ? 0.5 : /few/.test(m[1]) ? 3 : /couple/.test(m[1]) ? 2 : /^an?$/.test(m[1]) ? 1 : +m[1]; return { at: now + n * (/^min/.test(m[2]) ? MIN : /^h/.test(m[2]) ? HOUR : 24 * HOUR) }; }
  if (/\btomorrow\b/.test(T)) day = 1; else if (/\b(today|tonight)\b/.test(T)) day = 0; else if ((m = T.match(new RegExp(`\\b(${DAYS.join("|")})\\b`)))) day = (DAYS.indexOf(m[1]) - d.getDay() + 7) % 7 || 7; else if (/\bnext week\b/.test(T)) day = 7;
  if ((m = T.match(/\b(?:at|by|around|before) (?:about )?(\d{1,2})(?:[: ](\d{2}))?\s*(am|pm|a m|p m|o'clock)?\b/)) || (m = T.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|o'clock)\b/))) {
    let h = +m[1] % 12; const mm = +m[2] || 0, ap = (m[3] || "").replace(" ", ""); if (ap === "pm" || (/\b(tonight|evening|afternoon)\b/.test(T) && ap !== "am")) h += 12; else if (ap !== "am" && !/\bmorning\b/.test(T) && !wake) { if (day === null || day === 0) { if (h * 60 + mm <= cur) h += 12; } else if (h < 7) h += 12; } min = h * 60 + mm;
  } else if (/\bnoon\b/.test(T)) min = 720; else if (/\bmorning\b/.test(T)) { min = 480; if (day === null) day = 1; } else if (/\bafternoon\b/.test(T)) min = 840; else if (/\b(evening|tonight)\b/.test(T)) min = 1140;
  if (day === null && min === null) return null; if (min === null) min = day === 0 ? Math.min(cur + 120, 1300) : 540;
  let add = (day || 0) * 1440 + min - cur; if (add <= 0) add += 1440; return { at: now + add * MIN };
}
function heed(msg, now) {          // -> { why, line, x } when he asks her to remind him, else null (quietly notes what's ahead for him, too)
  const O = own(), raw = msg.replace(/[‘’]/g, "'").replace(/[.!?]+$/, ""), t = raw.toLowerCase(); let m;
  if (/\b(what|any) reminders?\b|\bwhat (did i|was i|do i need to|am i supposed to).{0,20}\bremind(ed)?\b|\bwhat'?s on the pad\b/.test(t)) { const l = (O.rem || []).filter(q => q.what && q.at > now); return { why: "remind", line: l.length ? `n: Let me look at the pad. // h: ${cap(lst(l.slice(0, 3).map(q => q.what)))}.` : "h: The pad's empty. // b: Except for a drawing of a cat." }; }
  if ((m = raw.match(/\b(?:remind me|don'?t let me forget)(?: (?:again )?(?:later )?)?(?: ?(?:to|about|that|i have to|i need to))? ?(.*)$/i)) && !/\bremind(s)? me of\b/i.test(raw)) {
    const w = whenIs(t, now), what = cut(m[1].replace(/^(to|about|that) /i, "").replace(/\b(tomorrow( morning| night| evening| afternoon)?|today|tonight|later( today)?|next week|this (morning|evening|afternoon)|on (sun|mon|tues|wednes|thurs|fri|satur)day|in (about )?[\w ]{1,12} (minutes?|mins?|hours?|days?)|(at|by|around) [\w: ]{1,12}?(am|pm|o'clock|noon|\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)))\b/gi, " ").replace(/\s+/g, " ").replace(/^\s*(to|that|about) /i, ""), 90).replace(/\bmy\b/gi, "your").replace(/\bi'm\b/gi, "you're").replace(/\bi\b/gi, "you").replace(/\bme\b/gi, "you");
    if (what.length < 2) return { why: "remind", line: "h: Of course. // n: Remind you of what, though?" };
    const at = w ? w.at : now + 2 * HOUR; O.rem = (O.rem || []).concat({ at, what }).slice(-12);
    const d = juneDate(at), same = dayOf(at) === dayOf(now), clk = hourTxt(d.getHours() * 60 + d.getMinutes()).replace(/ [AP]M/, ""), near_ = at - now < 90 * MIN, day = same ? "" : at - now < 36 * HOUR ? " tomorrow" : " on " + DAY_NAMES[d.getDay()];
    return { why: "remind", x: what, line: near_ && w ? pick(["h: I'll keep an eye on the clock. // b: And on you.", "h: I'll tell you when it's time."]) : pick([`h: "${cap(what)}." I've got it. // n: I'll say so${day ? day : w ? " at " + clk : " in a while"}, if you're about.`, `n: ${cap(what)}${day || (w ? ", at " + clk : "")}. // h: It's on the pad by the telephone. You can forget it now.`]) };
  }
  if ((m = t.match(/\bwake me( up)?\b/)) && !/\b(don't|you|did|when)\b.*\bwake me\b/.test(t)) { const w = whenIs(t, now, true); if (w) { O.rem = (O.rem || []).concat({ at: w.at, what: "", wake: 1 }).slice(-12); const d = juneDate(w.at); return { why: "wake", line: `h: ${hourTxt(d.getHours() * 60 + d.getMinutes())}. // b: I'll open the curtains, and hum till you can't stand it.` }; } return { why: "wake", line: "h: I will! // n: What time? // b: Say \"wake me at seven,\" or whatever it is." }; }
  if (!/\?\s*$/.test(msg)) {
    const E = t.match(/\b(?:my|an?|the|our) ((?:big |job |new |first |final |important |doctor'?s |dentist'?s? |math |driving )*(?:interview|exam|test|meeting|presentation|appointment|surgery|operation|trip|flight|party|wedding|funeral|game|match|race|date|speech|audition|recital|deadline|review|checkup))\b/), w = E && whenIs(t, now);
    if (E && w && w.at - now < 15 * 24 * HOUR) { const what = E[1].replace(/^(big|new|important) /, ""); O.ahead = (O.ahead || []).filter(q => q.what !== what).concat({ what, at: w.at }).slice(-6); }
    if (/\b(i'm|i am|i feel|i've been|i've got|i have) .{0,14}\b(sick|ill|a cold|a fever|the flu|a headache|a migraine|unwell|in pain)\b|\bdon't feel (well|good)\b/.test(t)) O.care = { k: "sick", at: now };
    else if (/\b(i'm|i am|i feel|i've been) .{0,14}\b(sad|depressed|down|heartbroken|miserable|lonely|stressed|overwhelmed|hopeless)\b|\b(worst|awful|terrible|horrible|bad) day\b/.test(t)) O.care = { k: "sad", at: now };
  }
  return null;
}
// something to do, but not now: "bake cookies tomorrow", "let's go dancing on Saturday". She keeps it in O.plan and brings it up (or gets up and does it) when it comes round
const LATER_RX = /\b(tomorrow( (morning|afternoon|evening|night))?|tonight|later( on)?( today)?|this (evening|afternoon|weekend)|next week|in (about )?(an?|half an|\d+|a few|a couple of|two|three|ten|twenty|thirty) (minutes?|hours?|days?)|after (supper|dinner|lunch|breakfast)|(at|around) (noon|(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)( ?(am|pm|o'clock|thirty))?)|(on |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)( (morning|afternoon|evening|night))?)\b/;
function promise(raw, t, c, now) {
  const w = t.match(LATER_RX); if (!w || NOT_NOW_RX.test(t.replace(LATER_RX, "")) && !/^(let's|can|could|will|would|how about|please|why don't|do you want|i want|i'd like)\b/.test(t) || STOP_RX.test(t) || /\b(remind|wake|what|when|where|who|for me to)\b/.test(t)) return null;
  if (!/^(let's|can|could|will|would|shall|we should|we could|how about|maybe we|please|why don't|do you want|want to|i want|i'd like|i'll take you|i'm taking you|let me take you|make|bake|do|have|go|put|take|play|sit|dance|watch|listen|read|write|knit|sew|wear)\b/.test(t)) return null;
  const plain = t.replace(LATER_RX, " ").replace(/\s+/g, " ").trim(), dt = DATE_WORDS.find(([r]) => r.test(plain)) && /\b(go|take|taking|out|see|have)\b/.test(plain) ? DATE_WORDS.find(([r]) => r.test(plain))[1] : null;
  const act = !dt && (DO_ACTIVITY.find(([r, a]) => r.test(plain) && BRAIN_OPTS[a]) || [])[1], joint = !dt && !act && (/\b(music|the radio|a record)\b/.test(plain) || DO_ACTS.find(([r, ids, no]) => r.test(plain) && no !== "fade" && ids.some(id => /game_|bakecake|crossword|watchtv|playrecord|radio|sitwith|helpcook|dishes|xtrim/.test(id))));
  if (!dt && !act && !joint) return null;
  const d = juneDate(now), cur = d.getHours() * 60 + d.getMinutes(); let at;
  if (/^(tonight|this evening)$/.test(w[0]) && cur >= 1080) return null;
  if (/^after/.test(w[0])) { const h = { supper: 1200, dinner: 1200, lunch: 800, breakfast: 540 }[w[0].split(" ")[1]]; at = now + ((h - cur + 1440) % 1440 || 1440) * MIN; }
  else if (/weekend/.test(w[0])) at = now + (((6 - d.getDay() + 7) % 7 || 7) * 1440 + 600 - cur) * MIN; else if (/^later/.test(w[0])) at = now + 2 * HOUR; else { const q = whenIs(w[0], now); if (!q) return null; at = q.at; }
  if (at - now > 9 * 24 * HOUR) return null;
  const what = cut(plain.replace(/^(let's|we (should|could)|(can|could|will|would|shall) (you|we)( like to)?( please)?|how about (we )?|maybe we (could|should)|please|why don't (you|we)|do you want to|want to|i want (you )?to|i'd like (you )?to|i'll|i'm|let me)\s+/, ""), 60);
  const O = own(); O.plan = (O.plan || []).filter(p => p.what !== what).concat({ at, what, ask: dt ? "" : plain, dt: dt || "" }).slice(-6);
  const same = dayOf(at) === dayOf(now), day = same ? (/^after|later/.test(w[0]) ? w[0].replace(/ (on|today)$/, "") : /^in /.test(w[0]) ? "in a little while" : juneDate(at).getHours() >= 17 ? "tonight" : "later") : at - now < 36 * HOUR ? "tomorrow" : DAY_NAMES[juneDate(at).getDay()];
  return { beats: speak(choose(dt ? "plan_date" : "plan_do", dt ? OWN_PLAN.date : OWN_PLAN.say, c, now), c, now, day), why: "plan" };
}
const goodToTalk = () => G.calm() && herHere() && ctxFor(clock()).awake;
// something of his that's come round: a line to say, or null
function dueLine(now) {
  const O = own(), i = (O.rem || []).findIndex(q => now >= q.at); if (i >= 0) { const q = O.rem.splice(i, 1)[0], late = now - q.at > 40 * MIN; if (q.wake) return late ? (now - q.at < 3 * HOUR ? "h: You asked me to wake you, and you're already up! // b: I had the curtain in my hand and everything." : null) : "h: Good morning, sleepyhead! // b: You asked me to wake you. Up, up, up."; return `${late ? "n: Oh! Before I forget. I nearly did forget." : "h: Oh! It's time."} // n: You wanted to remember this: "${cap(q.what)}."`; }
  return null;
}
function askAfter(now) {          // how it went; whether he's better
  const O = own(), e = (O.ahead || []).find(q => now > q.at + 2 * HOUR); if (e) { O.ahead = O.ahead.filter(q => q !== e); if (now - e.at < 6 * 24 * HOUR) return `n: I've been wondering. How did your ${e.what} go? ?>howwent`; }
  if (O.care && now - O.care.at > 10 * HOUR) { const k = O.care, h = now - k.at; O.care = null; if (h < 60 * HOUR) return k.k === "sick" ? "n: How are you feeling now? You weren't well. // b: Let me see your face. ?>better" : "n: You had a hard time of it, last we talked. // b: Is it any lighter today? ?>better"; }
  return null;
}
// what he told her some days ago comes round again: each thing once, one a day at most
const swapYou = t => t.replace(/\b(i am|i'm|i was|i've|i'd|i'll|i|my|me|mine|myself)\b/gi, w => ({ "i am": "you are", "i'm": "you're", "i was": "you were", "i've": "you've", "i'd": "you'd", "i'll": "you'll", i: "you", my: "your", me: "you", mine: "yours", myself: "yourself" })[w.toLowerCase()]).replace(/\b(his|her) (?=mother|father|brother|sister|own)/gi, "your ");
function remembered(now) {
  const O = own(), R = O.told || (O.told = { at: 0, ids: [] }); if (now < R.at) R.at = 0; if (now - R.at < 20 * HOUR) return null;
  const open = []; for (const m of memsArr()) {
    const age = now - m.t; if (m.layer === "core" || age < 30 * HOUR || age > 75 * 24 * HOUR || R.ids.includes(hash32(m.text)) || /\b(cancer|hospital|funeral|died|divorce|suicid)/i.test(m.text) || tooNew(m.text)) continue;
    const r = OWN_RECALL.find(([rx]) => rx.test(m.text)); if (r) open.push([m, r]);
  }
  if (!open.length) return null; const [m, r] = pick(open), g = m.text.match(r[0]), v = swapYou(g[1] || "").replace(/^(a|an) /i, "").trim(), lower = v.replace(/^(The|My|Your|A|In|On|At|To|When|We|You)\b/, x => x.toLowerCase());
  R.at = now; R.ids = R.ids.concat(hash32(m.text)).slice(-150);
  const isThing = /^His favorite|^He likes/.test(m.text), own2 = swapYou(g[2] || "");
  return pick(r[1]).replace(/\{v\}/g, isThing && !/^His favorite (?:song|music)/.test(m.text) && /^[A-Z][a-z]+( [a-z]|$)/.test(lower) && !/^(Chinese|Italian|French|Irish|German|Mexican|Christmas|Sunday)/.test(lower) ? lower.replace(/^./, x => x.toLowerCase()) : lower).replace(/\{V\}/g, cap(v)).replace(/\{B\}/g, cap(own2)).replace(/\{1\}/g, g[1] || "").replace(/\{2\}/g, g[2] || "");
}
// the time of year: her thoughts and small talk, when the day and the weather out there bear them out
function yearNow(now) {
  const d = juneDate(now - 4 * HOUR), m = d.getMonth() + 1, day = d.getDate(), odd = G.S.season && window.JuneWeather && JuneWeather.seasonOf(d) !== G.S.season;          // (he set another season by hand: the month keeps quiet)
  const st = holState(now), id = m === 12 && day === 25 ? "christmas" : m === 12 && day === 24 ? "xmaseve" : st.id, ahead = st.ahead.filter(q => q[0] <= 5).map(q => typeof q[1] === "string" ? q[1] : q[1].id);
  if (m === 12 && day >= 15 && day < 24) ahead.unshift("christmas"); return { m, day, odd, id, near: ahead[0] || null };
}
const yearOk = (t, c, now) => { const w = weather(now); return OWN_YEAR.when.every(([r, ok]) => !r.test(t) || ok(w, c)); };
function yearThought(c, now) {
  const y = yearNow(now), near = (OWN_YEAR.near[y.near] || []).filter(t => !/^\w: /.test(t)); let l = y.id && OWN_YEAR.on[y.id] && Math.random() < 0.8 ? OWN_YEAR.on[y.id] : near.length && Math.random() < 0.5 ? near : y.odd || (y.m === 1 && y.day === 1) ? [] : y.m === 12 && y.day >= 25 ? OWN_YEAR.after.think : OWN_YEAR.think[y.m];
  l = l.filter(t => yearOk(t, c, now) && !untrue(t, now) && fits([["n", t]], c)); const said = own().said, n = l.filter(t => !said.includes(hash32(t))); if (!n.length) return null; const t = pick(n); said.push(hash32(t)); return t;
}
function yearLine(c, now) {          // something to say about it, each once a year
  const y = yearNow(now), O = own(), A = O.year || (O.year = {}), l = (OWN_YEAR.near[y.near] || []).filter(t => /^\w: /.test(t)).concat(y.odd || y.id ? [] : y.m === 12 && y.day > 25 ? OWN_YEAR.after.say : OWN_YEAR.say[y.m]).filter(t => !(now - (A[hash32(t)] || -1e15) < 200 * 24 * HOUR) && yearOk(t, c, now) && okLine(t, c, now));
  if (!l.length) return null; const t = l[0].startsWith("b") || Math.random() < 0.5 ? l[0] : pick(l); A[hash32(t)] = now; for (const k in A) if (now - A[k] > 300 * 24 * HOUR) delete A[k]; return t;
}
function favLine(c, now) { const f = favSupper(now), O = own(), k = juneDate(now - 4 * HOUR).toDateString(); if (!f || holToday(now) || supperToday(now) !== f || O.favDay === k || !(c.min > H(13) && c.min < H(18, 30))) return null; O.favDay = k; return `h: It's ${f} tonight. // b: I didn't forget it's your favorite. I only pretended to be thinking about it.`; }
let tickAt = 0;
function tick() {
  if (!G || !G.S || !G.S.own || document.hidden) return; const now = clock(), O = own();
  if (O.next) { if (now - O.next.at > 90e3 || now < O.next.at - 10e3) O.next = null; else if (now - O.next.at > 1500 && goodToTalk()) { const m = O.next.msg; O.next = null; G.again(m); return; } }
  if (Date.now() - tickAt < 14e3 || !goodToTalk() || G.chatting() || now - (((own().heard || []).slice(-1)[0] || [])[1] || 0) < 12e3) return; tickAt = Date.now();
  const O2 = own(), k = (O2.plan || []).findIndex(p => now >= p.at); if (k >= 0) {
    const p = O2.plan.splice(k, 1)[0], late = now - p.at; if (late < (p.dt ? 5 : 3) * HOUR && ctxFor(now).awake) {
      G.sayBeats(speak(choose(p.dt ? "plan_datedue" : "plan_due", p.dt ? OWN_PLAN.dateDue : OWN_PLAN.due, ctxFor(now), now), ctxFor(now), now, DATES[p.dt] ? DATES[p.dt].label.replace(/^An? /, "").toLowerCase() : p.what));
      if (p.ask) O2.next = { msg: p.ask, at: now + 5000 }; save(); return;
    }
  }
  const l = dueLine(now); if (l) { G.sayBeats(speak(l, ctxFor(now), now)); save(); }
}
// ---- Claude's good answers, kept for the days he can't come: the same thing said again gets one of them back
const PASSING = /\b(today|tonight|now|yesterday|tomorrow|morning|afternoon|evening|night|earlier|just|again|last|first|supper|dinner|breakfast|lunch|christmas|new year|snow|rain|sun|cold|hot|dress|gown|apron|wearing|couch|kitchen|bed|porch|chair|table|stove|sit|stand|here|there|that|this|those|it's|clock|minute|hour|week|day|radio|\d+)\b/i;
function keepAnswer(msg, text) {
  try {
    const j = JSON.parse(String(text).match(/\{[\s\S]*\}/)[0]), t = norm(msg), any = k => j[k] && j[k] !== "none"; if (t.split(" ").length < 3 || t.length > 90 || PASSING.test(t) || ["action", "outfit", "date", "move", "activity", "radio", "body", "new_move"].some(any)) return;
    const b = (j.beats || []).slice(0, 3).map(q => [String(q.face || "happy"), String(q.say || "").trim()]), all = b.map(q => q[1]).join(" "); if (!all || all.length > 260 || PASSING.test(all) || /[*{}<>]/.test(all)) return;
    const K = own().kept || (own().kept = []), i = K.findIndex(q => q.q === t); if (i >= 0) K.splice(i, 1); K.push({ q: t, b, at: 0 }); if (K.length > 120) K.shift();
  } catch (e) {}
}
function kept(t, now) { const K = own().kept || [], a = felt.get(t); let best = null, bs = 0.93; for (const q of K) { const s = q.q === t ? 1.1 : a && felt.get(q.q) ? near(a, felt.get(q.q)) : 0; if (s > bs && now - (q.at || 0) > 48 * HOUR) { bs = s; best = q; } } if (!best) return null; best.at = now; return best.b.map(([face, say]) => ({ face, gesture: "none", say })); }

// his message in pieces: sentences, "but", and "and" when a second thing to do comes after it
const ASKS_FOR = "(?:please |can you |could you |will you )?(?:turn (?:on|off|up|down)|switch (?:on|off)|kiss|hug|hold|come|sit|stand|dance|give|tell|put on|play|sing|show|bring|get me|fetch|wear|change|make|go|let's|twirl|spin|smile|wave|take off|lie|call|close|open|help|cuddle|snuggle|tickle)\\b";
const SPLIT = new RegExp(`(?<=[.!?])\\s+|\\n+|;\\s*|,?\\s+(?:but|and then|then)\\s+(?=(?:i|you|we|can|could|do|are|what|let|${ASKS_FOR})\\b)|,?\\s+and\\s+(?=${ASKS_FOR})`, "i");
const partsOf = msg => msg.replace(/\b(mrs?|dr|st)\./gi, "$1").split(SPLIT).filter(Boolean).map(s => s.trim()).filter(s => /[a-z0-9]/i.test(s)).slice(0, 6);
function understand(msg, x) {
  const O = own(), now = clock(), P = O.pend && O.pend.id === "talk" && now >= O.pend.at && now - O.pend.at < 45 * MIN ? O.pend : null;
  if (P) { const a = talkTurn(msg, x, P); if (a) { a.beats = a.beats.slice(0, 4); return a; } O.pend = null; return talkBack(understandOne(msg, x), P, msg, x); }
  const T = !x.date && ctxFor(now).awake && lifeAsk(norm(msg), now); if (T) { const c = ctxFor(now), fresh_ = T.arc === life().arc && !life().told; return { beats: fresh_ ? talkStart(T.id, c, now, true) : speak(T.recap, c, now).concat(speak(choose("tk_recap", OWN_TALKING.recap, c, now), c, now)).slice(0, 4), action: "none", outfit: "none", date: "none", move: "none", activity: "none", radio: "none", body: "none", new_move: "none", love: 1, bold: false, remember: null, own: true, why: "life:" + T.id }; }
  return understandOne(msg, x);
}
function understandOne(msg, x) {
  const now = clock(), c = Object.assign(ctxFor(now), x.date ? { here: true, awake: true, inBed: false, busy: false } : {}), O = own(), date = !!x.date;
  const ans = { beats: [], action: "none", outfit: "none", date: "none", move: "none", activity: "none", radio: "none", body: "none", new_move: "none", love: 0, bold: false, remember: null, own: true, why: "" };
  const parts = partsOf(msg);
  const full = norm(msg), done = [];          // { why, beats, pr }
  const lineFor = (key, xx) => speak(OWN_DO[key] ? choose("do_" + key, OWN_DO[key], c, now) : key, c, now, xx);
  const fold = o => { for (const k in o) if (k !== "love") ans[k] = o[k]; if (o.love) ans.love = Math.max(ans.love, o.love); };
  const B = readBook();
  const whole = match(msg, full); if (whole && whole.id === "crisis") { ans.beats = speak(whole.it.says[0].t, c, now); ans.why = "crisis"; O.pend = null; return ans; }
  // she had asked him something
  const P = O.pend && now - O.pend.at < 20 * MIN && now >= O.pend.at ? O.pend : null; O.pend = null;
  if (P && P.id === "whichdate") {
    const w = DATE_WORDS.find(([r]) => r.test(full)) || DATE_ORDER.filter(id => P.open.includes(id)).map(id => [null, id]).find(([, id]) => toksOf(DATES[id].label.toLowerCase()).some(q => q.length > 4 && full.includes(q)));
    const id = w ? w[1] : /^(yes|okay|sure|you (pick|choose|decide)|either|any|whatever|wherever|surprise)/.test(full) ? pick(P.open) : null;
    if (id) { const r = dateAsk(id, now); fold(r.out); ans.beats = r.beats || lineFor(r.line); ans.why = "whichdate"; return ans; }
  }
  const A = P && B.asks[P.id];
  const hd = heed(msg, now); if (hd) { ans.beats = speak(hd.line, c, now, hd.x); ans.why = hd.why; ans.love = 1; O.pend = null; return ans; }
  const nw = tooNew(msg); if (nw && c.awake) { ans.beats = speak(choose("toonew_" + nw[0], nw[1], c, now), c, now); ans.why = "toonew"; return ans; }
  const aw = date || !c.awake ? null : aware(full, c, now); if (aw) return Object.assign(ans, aw);
  const pl = date || !c.awake ? null : promise(msg, full, c, now); if (pl) return Object.assign(ans, pl, { love: 1 });
  const play = date ? null : playTurn(msg, full, c, now, P); if (play) return Object.assign(ans, play);
  const again = followUp(full, c, now, P); if (again) return Object.assign(ans, again);
  const seen = O.heard = (O.heard || []).filter(h => now - h[1] < 30 * MIN); if (full.length > 8 && seen.filter(h => h[0] === full).length >= 2 && whole && !/do|love|sorry|thanks/.test(whole.id)) { seen.push([full, now]); ans.beats = speak(choose("m_thrice", OWN_MORE.thrice, c, now), c, now); ans.why = "thrice"; return ans; } seen.push([full, now]); if (seen.length > 12) seen.shift();
  const kn = know(msg, full, c, now); if (kn) { ans.beats = speak(kn.t, c, now, kn.x); ans.why = kn.why; return ans; }
  const or = !A && !(whole && whole.sure && whole.id !== "thisorthat") && orOf(full); if (or) { OR = or; ans.beats = speak(choose("thisorthat", B.byId.thisorthat.says, c, now), c, now); ans.why = "thisorthat"; O.last = { id: "thisorthat", at: now }; return ans; }
  if (!A && !date) { const k = kept(full, now); if (k) { ans.beats = k; ans.why = "kept"; return ans; } }
  if (A && !/\bmy fav/.test(full) && !(P.id === "chatq" && (whole || full.length > 60 || command(msg, full, c, now, x)) && !["yes", "no"].includes(whole && whole.id))) {
    const cmd = x.date ? null : command(msg, full, c, now, x), id = whole && whole.sure ? whole.id : null, q = isQ(parts[parts.length - 1] || msg, norm(parts[parts.length - 1] || msg));
    if (!cmd && !(id && STRONG.has(id)) && !(q && !/^(what|how) about\b/.test(full) && !CONTENTLESS.has(id))) {
      const tn = P.id === "howwent" || P.id === "better" ? tone(full) : null;
      const yes = tn === "good" || id === "yes" || (id === "agree" && full.length < 20), no = tn === "bad" || id === "no" || /^(nothing|nobody|no one|none|never|no\b.{0,14}$)/.test(full), other = !(yes && A.yes.length) && !(no && A.no.length);
      const l = yes && A.yes.length ? A.yes : no && A.no.length ? A.no : A.other; if (l.length) {
        ans.why = "answer:" + P.id;
        if (yes && P.id === "tellmore" || P.id === "goodnews" && yes || P.id === "hisjoke" && yes) O.pend = { id: P.id, at: now };
        const said = cut(msg.replace(/^(i think|probably|well|hmm+|oh|um|maybe|definitely|it's|its|it is|it was|it'd be|it would be|that would be|i'd say|i would say|my favou?rite( \w+)? is|i (?:really )?(?:like|love|wanted to be|want to be)|i'd (?:take you|go|call him|love)(?: to)?|to|when)[, ]+/i, "").replace(/^(i think|probably|it's|my favou?rite( \w+)? is|i (?:like|love)) /i, ""), 90);
        ans.beats = speak(choose("ask_" + P.id + (yes ? "y" : no ? "n" : ""), l, c, now), c, now, said.toLowerCase());
        if (other && A.mem && !CONTENTLESS.has(id) && said.length > 1) { ans.remember = { text: A.mem.replace("{q}", said).replace("{date}", juneDate(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })), importance: 6 }; const k = (A.mem.match(/^His favorite (\w+) is/) || [])[1]; if (k) O.facts[k === "supper" ? "food" : k] = said; }
        else if (P.id === "tellmore" && other && msg.length > 25) ans.remember = { text: `He told me: "${cut(msg, 170)}"`, importance: 6 };
        ans.love = other ? 1 : 0; return ans;
      }
    }
  }
  if (!date && !c.awake && !/\b(wake|kiss|get up|morning)\b/.test(full)) { ans.beats = lineFor("asleep"); ans.why = "asleep"; return ans; }
  for (const raw of parts.length ? parts : [msg]) {
    const t = parts.length === 1 ? full : norm(raw); if (!t) continue;
    const hit = parts.length === 1 ? whole : match(raw, t);
    if (hit && hit.id === "crisis") { ans.beats = speak(hit.it.says[0].t, c, now); ans.why = "crisis"; return ans; }
    // 1. something to do
    const busy = ans.action !== "none" || ans.why === "do";
    if (busy && !date) { const two = command(raw, t, c, now, x); if (two && (two.act || Object.keys(two.out).some(k => k !== "love"))) { if (!ans.next) ans.next = raw; continue; } }
    const cmd = !busy && !(hit && hit.sure && ["insult", "cook_for", "askme", "hehelps", "bfordinner", "herebeauty"].includes(hit.id)) ? command(raw, t, c, now, x) : null;
    if (cmd && cmd.intent) { const it = B.byId[cmd.intent]; done.push({ why: cmd.intent, it, pr: 5, x: null }); continue; }
    if (cmd) { fold(cmd.out); if (cmd.act) ans.scripted = !cmd.soft; done.push({ why: "do:" + (cmd.act || JSON.stringify(cmd.out)), beats: cmd.beats || (cmd.line ? lineFor(cmd.line) : []), pr: 6 }); if (Object.keys(cmd.out).length) ans.why = "do"; continue; }
    // 2. something about himself
    const f = factIn(raw, t, now);
    if (f && f.name) { enh().name = f.name; const el = document.getElementById("nameIn"); if (el) el.value = f.name; done.push({ why: "newname", it: B.byId.newname, pr: 5 }); continue; }
    if (f && f.mem && !(hit && hit.sure && ["compliment_kind", "missyou", "ilikeyou", "loveyou", "cleanhouse", "compliment_cook"].includes(hit.id))) {
      ans.remember = { text: f.mem, importance: f.imp }; if (f.fact) O.facts[f.fact[0]] = f.fact[1];
      if (f.line && !(f.soft && hit && hit.sure && !["family", "workday", "tomorrow", "hometown"].includes(hit.id))) { done.push({ why: "fact", list: f.line, x: f.x, pr: 4 }); ans.love = Math.max(ans.love, 1); continue; }
    }
    // 3. something she knows how to answer
    const need = date ? 0.8 : 0.77;
    if (hit && (hit.sure || hit.score >= need)) { done.push({ why: hit.id + (hit.sure ? "" : "~" + hit.score.toFixed(2)), it: hit.it, t, pr: /greet|short/.test(hit.it.flags) ? 1 : 3 + (STRONG.has(hit.id) ? 1 : 0), x: hit.id === "rememberq" ? t : thingIn(t) }); continue; }
    // 4. the thing he's talking about, or the kind of sentence it is
    done.push(Object.assign({ pr: 2 }, loose(raw, t, c)));
  }
  // at most two answers, the weightiest, in his order; a greeting only when there's nothing else to say
  let keep = done.slice(); if (keep.length > 1) { const real = keep.filter(d => d.pr > 1); if (real.length) keep = real; }
  if (keep.length > 2) { const top = keep.slice().sort((a, b) => b.pr - a.pr).slice(0, 2); keep = keep.filter(d => top.includes(d)); }
  if (keep.length === 2 && keep[0].why === keep[1].why) keep.pop();
  if (keep.some(d => d.pr >= 3)) keep = keep.filter(d => d.pr !== 2 || keep.length === 1);
  for (const d of keep) {
    let bs = d.beats;
    if (!bs && d.it) {
      const act = FROM_ACT[d.it.id], a = act && !date && ans.action === "none" && keep.length === 1 && x.acts.find(q => q.id === act);
      ans.love = Math.max(ans.love, d.it.love) || Math.min(ans.love, d.it.love);
      if (a && !(G.S.uses[act] || []).some(t => now - t < 4 * HOUR)) { ans.action = act; ans.scripted = true; bs = []; }
      else if (d.it.id === "saucy" && (date || OUTDOORS.has(c.room))) bs = lineFor("out_shy");
      else if (date && HOMEY.has(d.it.id)) bs = speak(asLine(pickFrom("date_" + x.date + "_chat", DATES[x.date].chat)), c, now);
      else if (d.it.id === "goodnight" && !date && x.acts.some(q => q.id === "goodnight")) { ans.action = "goodnight"; ans.scripted = true; bs = []; }
      else if ((bs = keep.length === 1 && hookTalk(d.it.id, full, c, now, date))) {} else { bs = speak(choose(d.it.id, d.it.says, c, now, d.t), c, now, d.x); O.last = { id: d.it.id, at: now }; }
      const mv = BODY_FOR[d.it.id]; if (mv && ans.body === "none" && ans.action === "none" && Math.random() < 0.55) { const has = mv.filter(n => x.body.some(b => b[0] === n) && !(n === "twirl" && c.tier < 1)); if (has.length) ans.body = pick(has); }
    } else if (!bs) bs = speak(choose("w_" + (d.key || d.why), d.list, c, now), c, now, d.x);
    ans.beats.push(...bs);
  }
  if (ans.scripted && !ans.next && parts.length > 1) { const r = parts.find(q => /^(tell|sing|ask|say|give me a|what|how|why|when|where|who|do you|did you|are you|is|let's|play|remind)\b/.test(norm(q)) && !command(q, norm(q), c, now, x)); if (r) ans.next = r; }          // a game's own scene speaks its own words: the rest waits till it's over
  ans.why = done.map(d => d.why).join(" + "); if (ans.next) ans.why += " + next";
  { const l = ans.beats[ans.beats.length - 1]; if (l && /\?$/.test(l.say) && !O.pend && !O.play && !/^(do you think so|shall we)/i.test(l.say)) O.pend = { id: "chatq", at: now }; }
  const notes = ans.beats.filter(b => b.note); ans.beats = ans.beats.slice(0, notes.length ? 4 : 3);
  if (!ans.beats.length && ans.action === "none") ans.beats = lineFor("h: Mm-hm.");
  return ans;
}
// does it sound like good news or bad?
let toneOf = null;
function tone(t) {
  if (!toneOf) toneOf = { bad: new Set(OWN_TONE.bad.split(" ")), good: new Set(OWN_TONE.good.split(" ")) };
  let b = 0, g = 0; const T = toksOf(t); T.forEach((w, i) => { const no = /^(not|n't|never|no)$/.test(T[i - 1] || "") || /n't$/.test(T[i - 1] || ""); if (toneOf.bad.has(w)) no ? g++ : b++; if (toneOf.good.has(w)) no ? b++ : g++; });
  return b > g ? "bad" : g > b ? "good" : null;
}
function loose(raw, t, c) {
  const or = orOf(t); if (or) { OR = or; return { why: "thisorthat", key: "thisorthat", list: readBook().byId.thisorthat.says }; }
  const q = isQ(raw, t), x = thingIn(t), tp = topicOf(t, x), n = toksOf(t).length, B = readBook(), F = OWN_FALL; let m;
  if ((m = t.match(/^(?:do|would|don't|wouldn't) you (?:really |ever |also )*(?:like|love|enjoy|want)(?: to| some| a| an| the)? (.+)$/))) {
    const w = toksOf(m[1]), y = w.some(k => B.yes.has(k) || B.yes.has(k + "s")), no = w.some(k => B.no.has(k) || B.no.has(k + "s")), xx = cut(m[1], 40).replace(/ (too|sometimes|a lot|much)$/, "");
    return { why: "like", key: no ? "likeno" : y ? "likeyes" : "like", list: no ? OWN_LIKES.noSay : y ? OWN_LIKES.yesSay : F.like, x: xx };
  }
  if (tp && !q && !(reflect(raw) && Math.random() < 0.5)) return { why: "topic:" + tp.id, key: "t_" + tp.id, list: tp.says.filter(l => !q || !/^h: Bring it/.test(l.t)), x };
  if (q) {
    if (/^why\b/.test(t)) return { why: "why", list: F.why }; if (/^(can|could|will|would) (you|we)\b/.test(t)) return { why: "can", list: F.can };
    if (/^(do|does|did|are|is|am|was|were|have|has|should|shall|may|can|will|would|could)\b/.test(t)) return /^(can|may|could|should|shall|do|am) i\b/.test(t) ? { why: "may", list: F.may } : { why: "yn", list: F.yn }; return /\b(you|your|you're|we|us|me)\b/.test(t) ? { why: "whyou", list: F.whyou } : { why: "wh", list: F.wh };
  }
  if (/^let's\b|^we should\b|^how about we\b/.test(t)) return { why: "lets", list: F.lets }; if (/^i (want|wish|need|hope|would like|'d like)\b|^i'd (like|love)\b/.test(t)) return { why: "want", list: /\byou\b/.test(t) ? F.tellyou : F.want };
  if (/!\s*$/.test(raw) && n < 5) return { why: "excl", list: F.excl }; if (n < 3 && !tone(t)) return x ? { why: "tellx", list: F.tellx, x } : { why: "short", list: F.short };
  const tn = tone(t), rf = reflect(raw); if (rf && !(G.S.date && Math.random() < 0.3)) return { why: "reflect", key: "r_" + (tn || "plain"), list: OWN_REFLECT[tn || "plain"].map(l => l.replace(/\{r\}/g, rf)) };
  if (tn) return { why: "tell" + tn, list: F["tell" + tn] };
  if (!/\b(i|we|i'm|i've|i'll|my|we're)\b/.test(t)) return /\b(you|your|you're|you've)\b/.test(t) ? { why: "tell", key: "tellyou", list: F.tellyou } : { why: "tell", key: "telltheir", list: F.telltheir };
  if (G.S.date && Math.random() < 0.5) return { why: "place", beats: speak(asLine(pickFrom("date_" + G.S.date.id + "_chat", DATES[G.S.date.id].chat)), c, clock()) };
  return x && Math.random() < 0.5 ? { why: "tellx", list: F.tellx, x } : { why: "tell", list: F.tell };
}

// ================================================================ what she does by herself
const WHEN = { once: () => true, tier1: c => c.tier >= 1, tier2: c => c.tier >= 2, tier3: c => c.tier >= 3, home: (c, now) => c.min > H(17), evening: c => c.min > H(18), night: c => c.night, day: c => c.dayDress && !c.busy, outside: (c, now) => OUTDOORS.has(c.room) && !(weather(now) || {}).wet && !c.night, radio: () => radio().on, rain: (c, now) => { const w = weather(now); return !!w && w.wet && w.kind !== "snow"; }, snow: (c, now) => { const w = weather(now); return !!w && w.wet && w.kind === "snow"; }, cold: (c, now) => { const w = weather(now); return !!w && w.cold; }, clear: (c, now) => { const w = weather(now); return !!w && !w.wet && w.cover < 0.4 && !c.night; }, beforesupper: c => c.min > H(13) && c.min < H(18, 30), aftersupper: c => c.min > H(19, 45) && c.min < H(22), fact: () => Object.keys(own().facts).length > 0 };
const LIVED = /^(s_radio|s_leaf|s_ear)$/;
function openerText(c, now) {          // a conversation she starts; questions about him only once each
  const fav = favLine(c, now); if (fav) return fav; const nw = lifeNews(now); if (nw) return `{${nw.id}!}`;
  if (Math.random() < 0.4) { const r = remembered(now); if (r) return r; } if (Math.random() < 0.2) { const y = yearLine(c, now); if (y) return y; }
  if (Math.random() < 0.4) { const id = talkPick(now); if (id) return `{${id}!}`; }
  const B = readBook(), O = own(), all = Object.values(B.openers).filter(o => (!WHEN[o.when] || WHEN[o.when](c, now)) && !(o.when === "once" && O.asked[o.id]) && okLine(o.says[0].t, c, now) && !(O.lastOpen || []).includes(o.id));
  if (!all.length) return null; const qs = all.filter(o => o.when === "once"), o = qs.length && Math.random() < 0.4 ? pick(qs) : pick(all);
  O.asked[o.id] = now; O.lastOpen = (O.lastOpen || []).concat(o.id).slice(-25);
  if (o.other.length || o.yes.length) O.pend = { id: o.id, at: now };
  return o.says[0].t;
}
function thought(keys, c, now, rest) {          // rest: with nothing new left on this, she thinks about something else (null)
  const list = [].concat(...keys.map(k => OWN_THINK[k] || [])).filter(t => !untrue(t, now) && fits([["n", t]], c)); if (!list.length) return null;
  const said = own().said; if (rest && list.every(t => said.includes(hash32(t)))) return null;
  return unsaid(list);
}
function unsaid(list) {          // one she hasn't said lately; when she has said them all, one of those from longest ago
  const said = own().said, l = list.map(t => [t, said.lastIndexOf(hash32(t))]).sort((a, b) => a[1] - b[1]), n = l.filter(q => q[1] < 0).length, t = pick(n ? l.slice(0, n) : l.slice(0, Math.max(1, Math.floor(l.length / 3))))[0], h = hash32(t);
  const at = said.indexOf(h); if (at >= 0) said.splice(at, 1); said.push(h); if (said.length > SAID_KEEP) said.splice(0, said.length - SAID_KEEP); return t;
}
function mood(c, now) {          // something the hour, the weather or her heart puts in her head
  const w = weather(now), k = [{ morning: "morning", midday: "afternoon", afternoon: "afternoon", evening: "evening_", night: "night" }[c.tod], "love" + c.tier, "love" + c.tier];
  if (w) k.push(w.wet ? (w.kind === "snow" ? "snow" : "rain") : w.cold ? "cold" : w.cover < 0.4 && !c.night ? "clear" : "love" + c.tier); return pick(k);
}
const EVENT = { he_entered: 1, found_him: 1, he_left: 1, quiet: 1 };
function think(x) {
  const now = clock(), c = ctxFor(now), r = x.reason, ids = x.ids || []; let act = "stay", t = null, say = [];
  if (ids.length && (r === "activity_done" || (/^need_/.test(r) && !(brain().cur && now - brain().cur.from < 15 * MIN)))) act = rulesPick(now, ids) || "stay";
  if (act !== "stay") t = Math.random() < 0.8 && thought([act], c, now, true) || thought([mood(c, now)], c, now);
  else if (r === "activity_done") t = thought(["stay"], c, now, true) || thought([mood(c, now)], c, now); else if (EVENT[r] || /^need_/.test(r)) t = Math.random() < 0.7 && thought([r], c, now, true) || thought([mood(c, now)], c, now);
  if (Math.random() < 0.18) t = yearThought(c, now) || t;
  if (!t) t = act !== "stay" ? `I think it's time for ${(ACTIVITIES[act] || {}).task || mine(doingOf(act))}.` : thought([mood(c, now)], c, now);
  if (herHere() && c.awake) {
    const after = askAfter(now); if (after && r !== "he_left") say = speak(after, c, now);
    else if (r === "quiet" && Math.random() < 0.75) { const o = openerText(c, now); if (o) say = speak(o, c, now); }
    else if (r === "found_him") say = speak(choose("found", OWN_FOUND, c, now), c, now);
  }
  return { thought: t || "", do: act, minutes: 0, say, remember: null, own: true };
}
function planDay() {
  const now = clock(), { dow } = juneInfo(now), rows = scheduleFor(dow), free = [], Y = yearNow(now), Yp = Y.odd ? { like: [], note: [] } : OWN_YEAR.plan[Y.m], D = Object.assign({}, OWN_DAYS[dow], { note: OWN_YEAR.planOn[Y.id] || (Math.random() < 0.45 && Yp.note.length ? Yp.note : OWN_DAYS[dow].note) }), blocks = [], used = {};
  for (const r of rows) if (!ANCHORS.includes(r[2])) { const l = free[free.length - 1]; if (l && l[1] === r[0]) l[1] = r[1]; else free.push([r[0], r[1]]); }
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`, ids = Object.keys(BRAIN_OPTS).filter(id => id !== "find_him" && wxPlan(id, now)), yest = (brain().lastActs || []);
  let nFirst = 0;
  for (const [a, b] of free) for (let t = a; t < b - 15 && blocks.length < 8;) {
    const open = ids.filter(id => BRAIN_OPTS[id].win.some(w => t >= w[0] && t + 10 < w[1]) && !(used[id] >= 1)); if (!open.length) { t += 30; continue; }
    const first = D.first.find(id => open.includes(id)), score = id => (id === first && nFirst < 3 ? 8 : 0) + (D.like.includes(id) ? 3 : 0) + (Yp.like.includes(id) ? 2.5 : 0) + (yest.includes(id) ? -2 : 0) + (id === "dishes" && ((t < H(9)) || t >= H(19)) ? 5 : 0) + (t >= H(16) && id === "freshen" ? 4 : 0) + Math.random() * 6;
    const id = open.reduce((m, q) => { const s = score(q); return s > m[1] ? [q, s] : m; }, [null, -9])[0]; if (id === first) nFirst++;
    const o = BRAIN_OPTS[id], len = Math.round((o.mins[0] + Math.random() * (o.mins[1] - o.mins[0])) * 1.3 / 15) * 15 || 15, end = Math.min(b, t + Math.max(15, len)); blocks.push({ from: hm(t), to: hm(end), do: id }); used[id] = 1; t = end + (Math.random() < 0.4 ? 30 : 0);
  }
  return { blocks, note: pick(D.note) };
}
function catchUp(x) {
  const now = clock(), from = x.from, h = (now - from) / HOUR, c = ctxFor(now), diary = [], seen = {}; const step = Math.max(1, Math.min(h, 24) / 7) * HOUR;
  for (let t = Math.max(from, now - 24 * HOUR) + 10 * MIN; t < now - 5 * MIN && diary.length < 7; t += step * (0.8 + Math.random() * 0.5)) {
    let a = schedNow(t); if (a === "asleep") continue; const blk = ACTIVITIES[a]; if (!ANCHORS.includes(a) && Math.random() < 0.6) { const m = juneInfo(t).min, o = Object.keys(BRAIN_OPTS).filter(id => OWN_DIARY[id] && BRAIN_OPTS[id].win.some(w => m >= w[0] && m < w[1]) && wxFits(id, t)); if (o.length) a = pick(o); }
    if (seen[a]) continue; seen[a] = 1; const said = own().said, l = (OWN_DIARY[a] || OWN_DIARY.other).filter(q => !said.includes(hash32(q))); if (!l.length) continue; const q = pick(l); said.push(hash32(q)); diary.push({ time: fmtTime(juneDate(t)).replace(/^\w+ /, ""), text: q });
  }
  const long = h > 30 ? "long" : h > 7 ? "day" : "short", hello = choose("back_" + long, OWN_HELLO_BACK[long].map(t => "h: " + t), c, now), ids = x.ids;
  const best = diary.length ? diary[Math.floor(diary.length / 2)].text : "", tail = best && best.length < 85 && !/\b(he|his|him)\b/i.test(best) && Math.random() < 0.6 ? pick([" Do you know what happened? ", " I've got news. "]) + best : "";
  return { diary, feeling: unsaid(OWN_FEEL_BACK[h > 7 ? "long" : "short"]), now: ids.length ? rulesPick(now, ids) || "stay" : "stay", greeting: (fill(hello.slice(3), c, now) + tail).slice(0, 250), remember: x.missed ? [{ text: "He wasn't home at the usual time, and I kept his plate warm.", importance: 4 }] : [] };
}
function tidy(x) {          // the day in two or three of its own sentences, the ones that mattered most
  const it = x.items.slice().sort((a, b) => b.imp - a.imp || b.t - a.t).slice(0, 3).sort((a, b) => a.t - b.t), first = t => (t.replace(/^While he was away( \([^)]*\))?:? ?(\d+:\d+ [AP]M )?/, "").match(/^[\s\S]*?[.!?]["']?(?= |$)/) || [t])[0].trim();
  const out = []; let n = 0; for (const m of it) { const s = first(m.text); if (n + s.length > 175) continue; out.push(s); n += s.length; } if (!out.length) out.push(it[it.length - 1].text.slice(0, 170));
  return { diary: out.join(" "), importance: Math.min(6, Math.max(...x.items.map(m => m.imp), 3)) };
}
// a new little movement made from the approved pieces (compose.js), from the words he used
const GEST = [[/\bwave/, "wave_small", 1], [/\bhands? on (your |both |each )?hips?/, "hands_on_hips", 2], [/\b(touch|tuck|fix|pat|play with).*\bhair/, "touch_hair", 1], [/\bcheek/, "hand_to_cheek", 1], [/\bgiggle|\bcover your mouth|\bmouth/, "giggle", 1], [/\bpoint/, "point_at_you", 1], [/\bthink|\bchin/, "think", 1], [/\bfan\b/, "fan_self", 1], [/\bclap|\bapplaud/, "clap", 2], [/\bheart|\bchest\b|\bpledge/, "hand_on_heart", 1], [/\bshrug/, "shrug", 2], [/\b(raise|lift|put|throw|hold).*\b(arms?|hands?)\b.*\b(up|air|over|above)\b|\b(raise|lift) (up )?(your )?(both )?(arms?|hands?)|\bhooray|\bstretch your arms/, "arms_up", 2], [/\bkiss/, "kiss_hand", 1], [/\btilt/, "head_tilt", 0], [/\bwink/, "wink", 0], [/\blook away|\blook (down|aside)/, "look_away", 0], [/\bnod/, "nod_small", 0], [/\bsway|\brock\b/, "sway", 0]];
const STEP = [[/\bspin|\btwirl|\bturn\b/, "twirl"], [/\bbow|\bcurts/, "curtsy"], [/\bjump|\bhop|\bbounce/, "jump_joy"], [/\bdance|\bgroove/, "sway_dance"], [/\bpose|\bmodel/, "model_A"], [/\bshake.*head/, "shake_no"], [/\bblow.*kiss/, "blow_kiss"]];
function invent(x) {
  const t = norm(x.desc), G = GEST.filter(([r]) => r.test(t)).slice(0, 3), st = x.sitting ? [{ move: "sit_idle", seconds: 4 }] : STEP.filter(([r]) => r.test(t)).slice(0, 2).map(([, m]) => ({ move: m })); let at = 0.3;
  if (!G.length && !st.length) return { existing: x.sitting ? "own_seated_wave" : "own_shrug" };
  const loop = !x.sitting && !st.length; if (loop) st.push({ move: "idle", seconds: 2 + G.length * 2 });
  const gestures = G.filter(([, g]) => !(x.sitting && g === "hands_on_hips")).map(([, g, h]) => { const o = { g, at: +at.toFixed(1) }; if (h === 1) o.hand = /\bleft\b/.test(t) ? "left" : "right"; if (/^(wave_small|clap|giggle|nod_small|sway|fan_self)$/.test(g)) o.repeat = 3; at += 2; return o; });
  const words = toksOf(t).filter(w => !DULL.has(w)).slice(0, 4).join("_") || "little_move"; return { name: words.slice(0, 28), label: cap(words.replace(/_/g, " ")).slice(0, 28), says: cut(x.desc, 90).replace(/\byour\b/gi, "her"), face: "happy", speed: 1, steps: st, gestures: loop || x.sitting ? gestures : [] };
}

function mind(kind, x) {
  if (kind === "chat" || kind === "date") return understand(x.msg, x);
  return { think, plan: planDay, catchup: catchUp, tidy, invent }[kind](x);
}
// what he sees to in Settings, and the words fetched quietly once the game is up
function setup() {
  const el = document.getElementById("ownWords"); if (el) el.onchange = () => { enh().ownWords = el.value === "own" ? 1 : 0; save(); status(); refreshBrain(); };
  setTimeout(() => { words().then(() => (up("chat") ? 0 : sense())); status(); }, 6000); setInterval(() => { try { tick(); } catch (e) { console.warn("own tick", e); } }, 5000); setInterval(status, 30e3);
}
return { join, ask, mind, wrap, up, link, status, setup, words, setWords, supperToday, favSupper, remembered, yearThought, yearLine, yearNow, planDay, understand, match, norm, openerText, own, thingIn, readBook, talkBook, news: now => { const t = lifeText(now); return t ? `- ${t}\n` : ""; }, life, lifeNow, talkSay, resting, sense, feel, readyFor, tick, hash: t => hash32(t) };
})();
