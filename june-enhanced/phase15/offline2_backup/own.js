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
      if (r && String(r.text || "").trim()) return Object.assign({ prompt: p }, { text: r.text });
    } catch (e) { clearTimeout(timer); if (game !== G.gameNo) return over; if (e && e.code === "timeout") { failed(e, kind); try { ctl.abort(); } catch (q) {} } else if (e && e.code === "rate_limited" && !e.own) failed.last = e; if (talk) toldOnce(); }
  }
  if (game !== G.gameNo) return over;
  if (talk) { await words(); const left = 650 + Math.random() * 700 - (Date.now() - t0); if (left > 0) await wait(left); }          // she takes a moment, as people do
  if (game !== G.gameNo) return over;
  let j; try { j = mind(kind, x || {}); } catch (e) { console.warn("June's own words", kind, e); j = kind === "chat" || kind === "date" ? { beats: [{ face: "bashful", say: "I lost my thread just now. Say it again?" }] } : {}; }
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
  if (!known) known = new Set((OWN_TALK + OWN_TALK2 + OWN_TOPICS + OWN_LIKES.yes + " " + OWN_LIKES.no + " " + [...DO_ACTS, ...DO_ACTIVITY, ...DO_PLACE, ...DO_BODY, ...OUTFIT_WORDS, ...DATE_WORDS, ...FETCH_WORDS].map(d => d[0].source.replace(/\\b/g, " ")).join(" ")).toLowerCase().match(/[a-z]{4,}/g));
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

// ---- the book: own_lines.js read into tables
let book = null;
const FACE = { n: "neutral", h: "happy", B: "beaming", b: "bashful", p: "pouty", a: "anxious", w: "wink", s: "surprised", k: "kiss", z: "sleepy", d: "down", "-": "note" };
// "h: Hello! // b: You." -> { beats, ask }
function lineOf(t) {
  const m = t.match(/\?>(\w+)\s*$/), beats = t.replace(/\?>\w+\s*$/, "").split(" // ").map(b => { const q = b.trim().match(/^([a-zA-Z-]): ([\s\S]*)$/); return q ? { face: FACE[q[1]] || "happy", say: q[2].trim() } : { face: "happy", say: b.trim() }; });
  return { beats, ask: m ? m[1] : null };
}
function readBook() {
  if (book) return book;
  const intents = [], asks = {}, openers = {}, topics = []; let c = null;
  const lines = (into, l) => { const m = l.match(/^=(<?)(\d?) ?(.*)$/); into.push({ lo: m[2] && !m[1] ? +m[2] : 0, hi: m[1] ? +m[2] : 9, t: m[3] }); };
  for (const l of (OWN_TALK + OWN_TALK2).split("\n")) {
    if (l.startsWith("# ")) { const [id, love, flags] = l.slice(2).split("|").map(s => s.trim()); c = { id, love: +love || 0, flags: flags || "", ex: [], rx: null, says: [], from: null }; intents.push(c); }
    else if (l.startsWith("~ ")) c.ex = l.slice(2).split(";").map(s => s.trim()).filter(Boolean).map(t => { const n = norm(t); return { t: n, v: vec(n), q: isQ(t, n), k: new Set(toksOf(n)) }; });
    else if (l.startsWith("! ")) c.rx = new RegExp(l.slice(2));
    else if (l.startsWith("@ ")) c.from = l.slice(2).trim();
    else if (l.startsWith("=")) lines(c.says, l);
  }
  for (const [text, into] of [[OWN_ASKS, asks], [OWN_OPENERS, openers]]) for (const l of text.split("\n")) {
    if (l.startsWith("@ ")) { const [id, when] = l.slice(2).split("|").map(s => s.trim()); c = into[id] = { id, when: when || "", says: [], yes: [], no: [], other: [], mem: "" }; asks[id] = c; }
    else if (l.startsWith("=")) lines(c.says, l); else if (l.startsWith("+ ")) c.yes.push(l.slice(2)); else if (l.startsWith("- ")) c.no.push(l.slice(2)); else if (l.startsWith("* ")) c.other.push(l.slice(2)); else if (l.startsWith("^ ")) c.mem = l.slice(2);
  }
  for (const l of OWN_TOPICS.split("\n")) { const m = l.match(/^(\w+) \| (.*)$/); if (m) { c = { id: m[1], words: new Set(m[2].split(" ")), v: vec(m[2]), says: [] }; topics.push(c); } else if (l.startsWith("=")) lines(c.says, l); }
  const L = OWN_LIKES;
  return book = { intents, byId: Object.fromEntries(intents.map(i => [i.id, i])), asks, openers, topics, yes: new Set(L.yes.split(" ")), no: new Set(L.no.split(" ")) };
}
// the best match for one sentence: { id, score, sure }
const LATE = new Set(["goodgirl", "agree", "whatthink", "hisfine", "what", "yes", "no", "maybe", "laugh"]);          // short answers: only when they're the whole of it
function match(raw, t) {
  const B = readBook(), q = isQ(raw, t), hits = [];
  for (const it of B.intents) { const m = it.rx && t.match(it.rx); if (m) hits.push({ id: it.id, it, score: 1.2 + Math.min(0.5, m[0].length / Math.max(8, t.length) * 0.5) + (it.id === "crisis" ? 9 : 0) - (LATE.has(it.id) && m[0].length < t.length * 0.8 ? 0.5 : 0) - (it.id === "goodnight" && /^how\b/.test(t) ? 1 : 0), sure: true }); }
  const v = vec(t), k = new Set(toksOf(t)), mine = /\b(i|i'm|my|me)\b/.test(t), yours = /\b(you|your|you're|yourself)\b/.test(t), content = [...k].filter(w => !DULL.has(w));
  if (q && /\bmy favou?rite\b/.test(t)) return { id: "rememberq", it: B.byId.rememberq, score: 2, sure: true };
  for (const it of B.intents) for (const e of it.ex) {
    if (e.t === t) { hits.push({ id: it.id, it, score: 2, sure: true }); break; }
    let same = 0; for (const w of k) if (e.k.has(w)) same += DULL.has(w) ? 0.35 : 1;
    let all = 0; for (const w of new Set([...k, ...e.k])) all += DULL.has(w) ? 0.35 : 1;
    const cos = v && e.v ? dot(v, e.v) : 0; let s = (v && e.v ? 0.62 * cos + 0.38 * same / all : same / all) - (q !== e.q ? 0.1 : 0);
    if (mine !== /\b(i|i'm|my|me)\b/.test(e.t)) s -= 0.05; if (yours !== /\b(you|your|you're|yourself)\b/.test(e.t)) s -= 0.05;
    if (!content.length) s -= 0.25;
    if (LATE.has(it.id)) continue;
    if (s > 0.6) hits.push({ id: it.id, it, score: s, sure: false });
  }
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
  [/\b(brought|bring|got|get|made|make|pour|here's) you (a |some |a glass of )?lemonade\b/, ["lemonade"], null], [/\bcrossword\b/, ["crossword"], null], [/\bread (the|my) (news)?paper\b/, ["paper"], null], [/\bwatch (some |the |a )?(television|show|program)\b/, ["watchtv"], null],
  [/\blisten to (the radio|some music|music)\b/, ["radio"], null], [/\bsit (down )?(with|next to|beside|by) (me|you)\b/, ["sitwith", "vanitysit", "cuddle"], null], [/\b(mend|sew|fix) (my|this|a|the) (shirt|button|sock|pants|jacket)/, ["mend"], null], [/\bmake you (feel )?(better|smile)\b/, ["hug"], null],
];
const DO_ACTIVITY = [
  [/\b(take|have|need) (a |another |yourself a )?(little |quick |short )?nap\b/, "nap"], [/\blie down( for| and)?\b|\bget some rest\b|\bgo rest\b/, "liedown"], [/\b(do|wash|start|finish) (the|those|your) dishes\b/, "dishes"], [/\bmake (some |a |us )?(pot of )?soup\b/, "soup"], [/\bbake\b/, "baking"], [/\b(do|go|start|work on) (some |your |a little |the )?sewing\b|\bsew something\b/, "sewing"], [/\bknit\b|\bknitting\b/, "knitting"],
  [/\b(take|have|need|go) (a |your )?(quick |hot |nice )?shower\b/, "shower"], [/\bfreshen up\b/, "freshen"], [/\b(have|drink|make yourself|get yourself|grab|let's have) (a |some |a cup of |your )?coffee\b/, "coffee"], [/\bwrite (a |to |your |home)/, "letter"], [/\bread (a |your |the )?(magazine|book|serial)\b/, "magazine"], [/\b(hang|do|get) (out |up )?(the |your )?(wash|laundry|clothes)\b/, "hangwash"], [/\bdust\b(?! off)/, "dusting"], [/\btidy\b|\bclean up\b|\bstraighten up\b/, "tidying"], [/\bscrub\b|\bclean the (sink|kitchen)\b/, "scrub"],
  [/\bsit (out )?in the sun\b|\bsunbathe\b|\benjoy the sun\b/, "yardsit"], [/\brock(ing)? (on|in|chair)\b/, "porchsit"], [/\bkeepsakes?\b|\bold letters\b/, "keepsakes"], [/\bwatch (some |the )?television\b|\bturn on the television\b/, "tv"], [/\brecords?\b.*\bhi ?fi\b/, "records"], [/\btry on (your |some )?(earrings|jewelry)\b/, "mirror"], [/\bdance\b/, "dance"], [/\b(decorate|trim) the (christmas )?tree\b/, "xtrim"], [/\bchristmas cookies\b/, "xcookies"], [/\b(watch|see) the snow\b/, "snowwatch"], [/\bcatch (some )?snow/, "snowcatch"], [/\b(watch|see) the fireworks\b/, "fireworks"], [/\bput your feet up\b|\brelax on the couch\b|\brest on the couch\b/, "evening"],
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
    const P = DO_PLACE.find(([r]) => r.test(t)), out = /\boutside\b/.test(t);
    if (P && !/\b(go(ing)? to bed|coming to bed)\b/.test(t) || (P && /\b(let's|come|get|lie|lay)\b/.test(t))) {
      if (!c.awake) return say("asleep"); if (c.inBed && !/bed/.test(P[1])) return say("no_bed");
      let mv = /\bstand\b/.test(t) ? P[2] : P[1]; if (/\blounge|\bstretch out/.test(t) && mv === "living_couch.sit") mv = "living_couch.sit_B";
      if (!BRAIN_PLACES[mv]) return null; if (wxShut(...mv.split("."), now)) mv = BRAIN_PLACES[P[2]] && !wxShut(...P[2].split("."), now) ? P[2] : null; if (!mv) return say("no_out");
      if (mv === "bedroom_bed.bed" && !(c.night || c.tier >= 2)) return say("b: In the middle of the day? // d: You go ahead. I'd never get my hair flat again.");
      return say(/\.sit/.test(mv) ? "sit" : "go", { move: mv });
    }
    if (/\b(sit|have a seat|take a seat)\b/.test(t) && !/\bsit (up|still)\b/.test(t)) { if (!c.awake) return say("asleep"); if (c.sitting) return say("h: I am sitting! // b: You could join me."); const mv = Object.keys(BRAIN_PLACES).find(k => k.startsWith(G.S.view + ".sit") && !wxShut(...k.split("."), now)) || "living_couch.sit"; return say("sit", { move: mv }); }
    if (/\bstand\b|\bget (up|off)\b/.test(t)) { if (!c.awake) return null; if (!c.sitting) return say("h: I'm up, I'm up! // b: See? Both feet."); if (x.stand) return say("stand", { move: x.stand }); return say("no_anchor"); }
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
    .replace(/\{inroom\}/g, inRoom(c.room)).replace(/\{x\}/g, x || "that").replace(/\{X\}/g, cap(x || "that")).replace(/\{tod\}/g, TOD_WORDS[c.tod]).replace(/\{date\}/g, () => juneDate(now).toLocaleDateString("en-US", { month: "long", day: "numeric" }))
    .replace(/\{name\}/g, himName() === "Your husband" ? "darling" : himName()).replace(/([.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
}
const mine = t => String(t).replace(/\bher\b/g, "my");
const supperToday = now => { const h = holToday(now); if (h === "thanksgiving") return "turkey"; if (h === "patrick") return "corned beef and cabbage"; const d = Math.floor((juneDate(now).getTime() - 4 * HOUR) / (24 * HOUR)); return OWN_SUPPERS[hash32(G.S.seed + "|supper|" + Math.floor(d / OWN_SUPPERS.length)) % OWN_SUPPERS.length === 0 ? d % OWN_SUPPERS.length : (d * 7 + hash32(G.S.seed + "|supper")) % OWN_SUPPERS.length]; };
const okLine = (t, c, now) => { const b = lineOf(t).beats, w = b.map(q => q.say).join(" "); return fits([["n", w]], c) && !untrue(w, now); };
// one of these lines that suits her love, the moment, and hasn't been said lately (the game's own shuffled order: drawLine)
const stem = w => w.slice(0, Math.max(4, w.length - 2));
function choose(id, list, c, now, he) {
  const all = list.map((l, i) => [String(i), typeof l === "string" ? { lo: 0, hi: 9, t: l } : l]).filter(([, l]) => c.tier >= l.lo && c.tier <= l.hi);
  let ok = all.filter(([, l]) => /^\{\w+\}$/.test(l.t) || okLine(l.t, c, now)); if (!ok.length) ok = all.length ? all : [["0", typeof list[0] === "string" ? { t: list[0] } : list[0]]];
  const recent = own().said, isNew = ok.filter(([, l]) => !recent.includes(hash32(l.t))); if (isNew.length) ok = isNew;
  if (he) { const k = [...new Set(toksOf(he))].filter(w => w.length > 3 && !DULL.has(w) && !/^(your|tell|june|does|have|about|with|love|like|you're|really|today)$/.test(w)).map(stem), near = ok.filter(([, l]) => k.some(w => l.t.toLowerCase().includes(w))); if (near.length) ok = near; }          // (his very word is in it)
  const top = Math.max(...ok.map(([, l]) => l.lo || 0)), best = top >= 2 && Math.random() < 0.6 ? ok.filter(([, l]) => (l.lo || 0) >= 2) : ok;          // the lines of the love they've grown into come up more
  const l = drawLine("@own_" + id, best); recent.push(hash32(l.t)); if (recent.length > 60) recent.splice(0, recent.length - 60);
  return l.t;
}
function speak(t, c, now, x) {          // a line's text (or a {word} that writes itself) -> beats
  const m = t.match(/^\{(\w+)\}$/); let ask = null;
  if (m && DYN[m[1]]) { const r = DYN[m[1]](c, now, x); t = Array.isArray(r) ? choose("d_" + m[1], r, c, now) : r; }
  const l = lineOf(t); ask = l.ask;
  if (ask) own().pend = { id: ask, at: now };
  return l.beats.map(b => ({ face: b.face, gesture: "none", say: fill(b.say, c, now, x), note: b.face === "note" }));
}
const lst = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const hourly = m => hourTxt(m).replace(/ [AP]M/, "").replace(/^12$/, m >= 720 && m < 780 ? "noon" : "12");
const DYN = {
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
  lastsaid(c, now) { const l = (G.S.log || []).filter(e => e.r === "she").slice(-1)[0]; return l && l.x.length < 170 ? [`h: I said, "${l.x.replace(/"/g, "'")}" // b: It sounded better the first time.`] : ["b: Oh, I was only thinking out loud."]; },
  opener(c, now) { return openerText(c, now) || "h: What's the nicest thing that happened to you today? ?>goodnews"; },
  factline(c, now) { const ks = Object.keys(own().facts); const k = pick(ks); if (!k) return "h: I like having you near."; const v = own().facts[k]; return pick([`h: I was thinking about you today. Your favorite ${k} is ${v}. // b: See? I keep it all.`, `h: I saw something in the shop window that made me think of you. // b: Because of ${v}. Your favorite ${k}.`]); },
};
const FACE_OF = { neutral: "n", happy: "h", beaming: "B", bashful: "b", pouty: "p", anxious: "a", wink: "w", surprised: "s", kiss: "k", sleepy: "z", down: "d", flirty: "w", glow: "b" };
const asLine = l => steps(l).filter(b => b[3] === undefined || b[3]).map(b => `${FACE_OF[b[0]] || "h"}: ${fillWords(fillTokens(b[1]))}`).join(" // ");

// ---- what he told her
const YOURS = [[/\bhe's\b/gi, "you're"], [/\bhe (is|was|has|does)\b/gi, (m, v) => "you " + { is: "are", was: "were", has: "have", does: "do" }[v.toLowerCase()]], [/\bhe'd\b/gi, "you'd"], [/\bhe'll\b/gi, "you'll"], [/\bmy husband's\b/gi, "your"], [/\bmy husband\b/gi, "you"], [/\bhe (likes|loves|wants|hates|works|lives|says|takes|makes|gets|goes|needs|thinks|feels|keeps|comes|calls|grew|remembers|enjoys)\b/gi, (m, v) => "you " + v.replace(/^(goes)$/, "go").replace(/s$/, "")], [/\bhe\b/gi, "you"], [/\bhim\b/gi, "you"], [/\bhis\b/gi, "your"]];
const toYou = t => cap(YOURS.reduce((s, [r, w]) => s.replace(r, w), t)).replace(/([.!?] )([a-z])/g, (m, a, b) => a + b.toUpperCase());
function recallLine(x, now) {
  const q = String(x || "").toLowerCase(), f = own().facts, key = Object.keys(f).find(k => q.includes(k));
  if (key) return [`h: Your favorite ${key} is ${f[key]}. // b: You thought I wasn't listening.`, `B: ${cap(f[key])}! // h: I'd know that in my sleep.`];
  const k = keywords(q.replace(/\b(remember|remembered|favorite|know|name|told|tell)\b/g, " ")), v = vec([...k].join(" ")), all = memsArr().filter(m => !/^While he was away/.test(m.text));
  let best = null, bs = 0; for (const m of all) { const s = overlap(k, keywords(m.text)) + (k.size && v ? Math.max(0, dot(v, vec(m.text.toLowerCase())) - 0.35) : 0) + m.imp / 100 + (m.by === "june" ? 0.05 : 0); if (s > bs) { bs = s; best = m; } }
  if (!k.size) { const m = all.filter(m => m.by === "june" || m.imp >= 6); best = m.length ? pick(m) : null; bs = 1; }
  if (/\bfavorite\b/.test(q) && !key) return ["b: You've never told me! // h: Tell me now, and I'll never have to ask again."];
  if (!best || bs < 0.55) return ["n: I'm not sure I do. // b: Tell me again? I like hearing you tell things.", "b: It's on the tip of my tongue. // n: No. It's gone. Remind me?"];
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
  if (/^(i'm|i am|i was|i've|i|my|we|when i was|as a (kid|boy|child)|back when|growing up)\b/i.test(r)) {
    if (/\b(born in|grew up|raised|from [A-Z]|when i was (a|little|young|\w+teen|\d+)|as a (kid|boy|child)|growing up|(?<!get )used to (?!this|it|that|you)|in the army|in korea)\b/.test(r)) return { mem: `He told me: "${cut(r, 170)}"`, imp: 6, line: ["h: I didn't know that! // b: Tell me more sometime. I like the bits from before me.", "b: I can just picture you. // h: I wish I'd known you then."], soft: true };
    if (/\b(tomorrow|next (week|month|year)|this (weekend|saturday|sunday)|on (monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i.test(r)) return { mem: `On ${juneDate(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} he told me: "${cut(r, 150)}"`, imp: 6, line: ["n: I'll remember. // h: I'll cross my fingers for you, and my toes. I can do both at the sink.", "h: You'll be wonderful. // b: Come and tell me how it went."], soft: true };
    if (new RegExp(`\\bmy (${PEOPLE})\\b`, "i").test(r) && r.split(" ").length > 3) return { mem: `He told me: "${cut(r, 170)}"`, imp: 5, soft: true };
  }
  if ((m = r.match(/^(?:and |but |oh |well |so )*i (?:really |just |absolutely |do |also )*(love|like|enjoy|adore|hate|can't stand|cannot stand|don'?t like|dislike|despise) (.{3,50})$/i)) && !/^(you|it|that|this|when|how|your|him|her|them|us|to|being|the way|talking|spending|our)\b/i.test(m[2])) {
    const bad = /hate|stand|don|dis|desp/i.test(m[1]), v = cut(m[2], 50).toLowerCase().replace(/\bmy\b/g, "your"); return { mem: `He ${bad ? "can't stand" : "likes"} ${v.replace(/\byour\b/g, "his")}.`, imp: 5, line: bad ? OWN_FALL.hates : OWN_FALL.likes, x: v, soft: true }; }
  if ((m = r.match(/\bi promise(?: that| you)?,? (.{4,120})$/i))) return { mem: `He promised me: "${cut(m[1], 120)}"`, imp: 8, line: ["b: A promise. // h: I'm putting that one in my box.", "h: I'll hold you to it. // b: Gently."] };
  return null;
}

// ---- small movements that go with what she says
const BODY_FOR = { hello: ["wave", "own_sway_wave"], bye: ["wave", "blow_kiss"], goodnight: ["blow_kiss"], gowork: ["blow_kiss"], thanks: ["curtsy"], compliment_pretty: ["shy_sway", "own_hair_tuck", "twirl", "curtsy"], compliment_kind: ["own_touched", "shy_sway"], loveyou: ["blow_kiss", "own_touched"], promotion: ["jump_joy", "own_hooray", "own_clap_happy"], hishappy: ["own_clap_happy", "jump_joy"], laugh: ["own_giggle"], joke_me: ["own_giggle"], yes: ["nod_yes"], insult: ["pouty"], teasing: ["pouty"], flirt: ["own_flustered", "shy_sway"], saucy: ["own_flustered"], thinking: ["own_thinking"], whatthink: ["own_thinking"], ownbirthday: ["own_clap_happy"], proud: ["own_touched"] };
const FROM_ACT = { compliment_pretty: "pretty", flirt: "flirt", loveyou: "love" };          // the game's own Talk options say these too, with their own scenes
const HOMEY = new Set("cleanhouse shopping busy_her cook_for rest_her quiethere misplaced telephone compliment_cook supper hishungry songon stayin sleepplans bedword movefurn yourthings jarhelp dinnerthanks coffeeq histhirsty hiscold weather whatwear badcook recipes areyouhungry".split(" "));          // talk of the house: out on a date she looks about her instead
const CONTENTLESS = new Set(["yes", "no", "maybe", "laugh", "what"]);
const STRONG = new Set(["loveyou", "compliment_pretty", "compliment_kind", "compliment_cook", "sorry", "bye", "insult", "goodnight", "saucy", "flirt", "bereave", "promotion", "lostjob", "crisis", "gowork", "missyou", "help", "lastsaid", "supper", "doing", "time", "hissick", "histired", "hisstress", "hiscold", "hishungry", "histhirsty", "thanks"]);

function understand(msg, x) {
  const now = clock(), c = Object.assign(ctxFor(now), x.date ? { here: true, awake: true, inBed: false, busy: false } : {}), O = own(), date = !!x.date;
  const ans = { beats: [], action: "none", outfit: "none", date: "none", move: "none", activity: "none", radio: "none", body: "none", new_move: "none", love: 0, bold: false, remember: null, own: true, why: "" };
  const parts = msg.replace(/\b(mrs?|dr|st)\./gi, "$1").split(/(?<=[.!?])\s+|\n+|;\s*|,?\s+(?:but|and then)\s+(?=(?:i|you|we|can|could|do|are|what|let)\b)/i).map(s => s.trim()).filter(s => /[a-z0-9]/i.test(s)).slice(0, 6);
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
  if (A && !/\bmy fav/.test(full)) {
    const cmd = x.date ? null : command(msg, full, c, now, x), id = whole && whole.sure ? whole.id : null, q = isQ(parts[parts.length - 1] || msg, norm(parts[parts.length - 1] || msg));
    if (!cmd && !(id && STRONG.has(id)) && !(q && !/^(what|how) about\b/.test(full) && !CONTENTLESS.has(id))) {
      const yes = id === "yes" || (id === "agree" && full.length < 20), no = id === "no" || /^(nothing|nobody|no one|none|never|no\b.{0,14}$)/.test(full), other = !(yes && A.yes.length) && !(no && A.no.length);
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
    const cmd = ans.action === "none" && ans.why !== "do" && !(hit && hit.sure && ["insult", "cook_for", "askme"].includes(hit.id)) ? command(raw, t, c, now, x) : null;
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
      else bs = speak(choose(d.it.id, d.it.says, c, now, d.t), c, now, d.x);
      const mv = BODY_FOR[d.it.id]; if (mv && ans.body === "none" && ans.action === "none" && Math.random() < 0.55) { const has = mv.filter(n => x.body.some(b => b[0] === n) && !(n === "twirl" && c.tier < 1)); if (has.length) ans.body = pick(has); }
    } else if (!bs) bs = speak(choose("w_" + (d.key || d.why), d.list, c, now), c, now, d.x);
    ans.beats.push(...bs);
  }
  ans.why = done.map(d => d.why).join(" + ");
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
  const q = isQ(raw, t), x = thingIn(t), tp = topicOf(t, x), n = toksOf(t).length, B = readBook(), F = OWN_FALL; let m;
  if ((m = t.match(/^(?:do|would|don't|wouldn't) you (?:really |ever |also )*(?:like|love|enjoy|want)(?: to| some| a| an| the)? (.+)$/))) {
    const w = toksOf(m[1]), y = w.some(k => B.yes.has(k) || B.yes.has(k + "s")), no = w.some(k => B.no.has(k) || B.no.has(k + "s")), xx = cut(m[1], 40).replace(/ (too|sometimes|a lot|much)$/, "");
    return { why: "like", key: no ? "likeno" : y ? "likeyes" : "like", list: no ? OWN_LIKES.noSay : y ? OWN_LIKES.yesSay : F.like, x: xx };
  }
  if (tp && !q) return { why: "topic:" + tp.id, key: "t_" + tp.id, list: tp.says.filter(l => !q || !/^h: Bring it/.test(l.t)), x };
  if (q) {
    if (/^why\b/.test(t)) return { why: "why", list: F.why }; if (/^(can|could|will|would) (you|we)\b/.test(t)) return { why: "can", list: F.can };
    if (/^(do|does|did|are|is|am|was|were|have|has|should|shall|may|can|will|would|could)\b/.test(t)) return /^(can|may|could|should|shall|do|am) i\b/.test(t) ? { why: "may", list: F.may } : { why: "yn", list: F.yn }; return /\b(you|your|you're|we|us|me)\b/.test(t) ? { why: "whyou", list: F.whyou } : { why: "wh", list: F.wh };
  }
  if (/^let's\b|^we should\b|^how about we\b/.test(t)) return { why: "lets", list: F.lets }; if (/^i (want|wish|need|hope|would like|'d like)\b|^i'd (like|love)\b/.test(t)) return { why: "want", list: /\byou\b/.test(t) ? F.tellyou : F.want };
  if (/!\s*$/.test(raw) && n < 5) return { why: "excl", list: F.excl }; if (n < 3 && !tone(t)) return x ? { why: "tellx", list: F.tellx, x } : { why: "short", list: F.short };
  const tn = tone(t); if (tn) return { why: "tell" + tn, list: F["tell" + tn] };
  if (!/\b(i|we|i'm|i've|i'll|my|we're)\b/.test(t)) return /\b(you|your|you're|you've)\b/.test(t) ? { why: "tell", key: "tellyou", list: F.tellyou } : { why: "tell", key: "telltheir", list: F.telltheir };
  if (G.S.date && Math.random() < 0.5) return { why: "place", beats: speak(asLine(pickFrom("date_" + G.S.date.id + "_chat", DATES[G.S.date.id].chat)), c, clock()) };
  return x && Math.random() < 0.5 ? { why: "tellx", list: F.tellx, x } : { why: "tell", list: F.tell };
}

// ================================================================ what she does by herself
const WHEN = { once: () => true, tier1: c => c.tier >= 1, tier2: c => c.tier >= 2, tier3: c => c.tier >= 3, home: (c, now) => c.min > H(17), evening: c => c.min > H(18), night: c => c.night, day: c => c.dayDress && !c.busy, outside: (c, now) => OUTDOORS.has(c.room) && !(weather(now) || {}).wet && !c.night, radio: () => radio().on, rain: (c, now) => { const w = weather(now); return !!w && w.wet && w.kind !== "snow"; }, snow: (c, now) => { const w = weather(now); return !!w && w.wet && w.kind === "snow"; }, cold: (c, now) => { const w = weather(now); return !!w && w.cold; }, clear: (c, now) => { const w = weather(now); return !!w && !w.wet && w.cover < 0.4 && !c.night; }, beforesupper: c => c.min > H(13) && c.min < H(18, 30), aftersupper: c => c.min > H(19, 45) && c.min < H(22), fact: () => Object.keys(own().facts).length > 0 };
const LIVED = /^(s_radio|s_leaf|s_ear)$/;
function openerText(c, now) {          // a conversation she starts; questions about him only once each
  const B = readBook(), O = own(), all = Object.values(B.openers).filter(o => (!WHEN[o.when] || WHEN[o.when](c, now)) && !(o.when === "once" && O.asked[o.id]) && okLine(o.says[0].t, c, now) && !(O.lastOpen || []).includes(o.id));
  if (!all.length) return null; const qs = all.filter(o => o.when === "once"), o = qs.length && Math.random() < 0.4 ? pick(qs) : pick(all);
  O.asked[o.id] = now; O.lastOpen = (O.lastOpen || []).concat(o.id).slice(-25);
  if (o.other.length || o.yes.length) O.pend = { id: o.id, at: now };
  return o.says[0].t;
}
function thought(keys, c, now) {
  const list = [].concat(...keys.map(k => OWN_THINK[k] || [])).filter(t => !untrue(t, now) && fits([["n", t]], c)); if (!list.length) return null;
  const said = own().said, isNew = list.filter(t => !said.includes(hash32(t))), t = pick(isNew.length ? isNew : list); said.push(hash32(t)); return t;
}
function mood(c, now) {          // something the hour, the weather or her heart puts in her head
  const w = weather(now), k = [{ morning: "morning", midday: "afternoon", afternoon: "afternoon", evening: "evening_", night: "night" }[c.tod], "love" + c.tier, "love" + c.tier];
  if (w) k.push(w.wet ? (w.kind === "snow" ? "snow" : "rain") : w.cold ? "cold" : w.cover < 0.4 && !c.night ? "clear" : "love" + c.tier); return pick(k);
}
const EVENT = { he_entered: 1, found_him: 1, he_left: 1, quiet: 1 };
function think(x) {
  const now = clock(), c = ctxFor(now), r = x.reason, ids = x.ids || []; let act = "stay", t = null, say = [];
  if (ids.length && (r === "activity_done" || (/^need_/.test(r) && !(brain().cur && now - brain().cur.from < 15 * MIN)))) act = rulesPick(now, ids) || "stay";
  if (act !== "stay") t = Math.random() < 0.8 ? thought([act], c, now) : thought([mood(c, now)], c, now);
  else if (r === "activity_done") t = thought(["stay"], c, now); else if (EVENT[r] || /^need_/.test(r)) t = Math.random() < 0.7 ? thought([r], c, now) : thought([mood(c, now)], c, now);
  if (!t) t = act !== "stay" ? `I think it's time for ${(ACTIVITIES[act] || {}).task || mine(doingOf(act))}.` : thought([mood(c, now)], c, now);
  if (herHere() && c.awake) {
    if (r === "quiet" && Math.random() < 0.75) { const o = openerText(c, now); if (o) say = speak(o, c, now); }
    else if (r === "found_him") say = speak(choose("found", ["h: There you are! // b: I hadn't lost you. I only wanted to look at you.", "b: I was just passing. // h: I wasn't. I came to see you.", "h: It got quiet over there. // b: So I brought myself to you.", "h: Here's where you've been hiding! // b: Room for one more?", "b: Don't mind me. // h: Well, mind me a little."], c, now), c, now);
  }
  return { thought: t || "", do: act, minutes: 0, say, remember: null };
}
function planDay() {
  const now = clock(), { dow } = juneInfo(now), rows = scheduleFor(dow), free = [], D = OWN_DAYS[dow], blocks = [], used = {};
  for (const r of rows) if (!ANCHORS.includes(r[2])) { const l = free[free.length - 1]; if (l && l[1] === r[0]) l[1] = r[1]; else free.push([r[0], r[1]]); }
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m) % 60).padStart(2, "0")}`, ids = Object.keys(BRAIN_OPTS).filter(id => id !== "find_him" && wxPlan(id, now)), yest = (brain().lastActs || []);
  let nFirst = 0;
  for (const [a, b] of free) for (let t = a; t < b - 15 && blocks.length < 8;) {
    const open = ids.filter(id => BRAIN_OPTS[id].win.some(w => t >= w[0] && t + 10 < w[1]) && !(used[id] >= 1)); if (!open.length) { t += 30; continue; }
    const first = D.first.find(id => open.includes(id)), score = id => (id === first && nFirst < 3 ? 8 : 0) + (D.like.includes(id) ? 3 : 0) + (yest.includes(id) ? -2 : 0) + (id === "dishes" && ((t < H(9)) || t >= H(19)) ? 5 : 0) + (t >= H(16) && id === "freshen" ? 4 : 0) + Math.random() * 6;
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
  return { diary, feeling: pick(OWN_FEEL_BACK[h > 7 ? "long" : "short"]), now: ids.length ? rulesPick(now, ids) || "stay" : "stay", greeting: (fill(hello.slice(3), c, now) + tail).slice(0, 250), remember: x.missed ? [{ text: "He wasn't home at the usual time, and I kept his plate warm.", importance: 4 }] : [] };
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
  setTimeout(() => { words(); status(); }, 6000); setInterval(status, 30e3);
}
return { join, ask, mind, wrap, up, link, status, setup, words, setWords, supperToday, understand, match, norm, openerText, own, thingIn, readBook, resting };
})();
