// ---------------------------------------------------------------- dates (22 Dec 2026; places and lines in dates.js)
// Interact > Take her on a date (or he asks in typed chat): she says yes, walks out to get ready, the screen fades, and
// they're there: one illustrated still (her face changes, small lights move) with Talk, Together and Head home. Then a
// fade back to the living room. One date a day (her day). S.date = the one going on, saved, so closing the game keeps it.
//   S.date = { id, phase: "out" | "at", t0, done: [moments], leaving }     S.dates = { dayOff, last: {id: when}, n: {id: visits} }
let dateSheet = null, dateArt = null;
async function loadDates(img, retry) {
  try {
    dateArt = await retry(async () => { const r = await fetch("assets/dates.json"); if (!r.ok) throw new Error("dates " + r.status); return r.json(); });
    dateSheet = await img("assets/sheet_dates.png");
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
  if (any) return null;
  if (d.days === "weekend" && dow !== 0 && dow !== 6 && dow !== datesS().dayOff) return `Only on weekends and your day off (${DAY_NAMES[datesS().dayOff]}).`;
  if (min < d.open[0]) return `Best from ${hourTxt(d.open[0])}.`;
  if (min >= d.open[1]) return `Too late today. Leave between ${hourTxt(d.open[0])} and ${hourTxt(d.open[1])}.`;
  if (datedToday(now)) return "again";
  return null;
}
function openDates(c) {
  const now = clock();
  if (!(S.dev && S.dev.unlimited) && datedToday(now)) { menu = null; turnRound(now, null); sayAll(steps(pickFrom("date_again", DATE_AGAIN))); return; }
  const tier = stageOf(S.love).tier, open = DATE_ORDER.filter(id => !dateWhy(id, now)), shut = DATE_ORDER.filter(id => dateWhy(id, now) && DATES[id].tier <= tier);
  menu = { b: "act", title: "Take her on a date", page: 0, items: open.concat(shut).map(id => { const d = DATES[id], why = dateWhy(id, now);
    return { label: d.label, price: d.cost || undefined, dim: !!why || S.money < d.cost, isNew: !why && !datesS().n[id],
      fn: n => { if (why) { menu = null; say(null, `(${d.label}: ${why})`, ""); } else startDate(id, n); } }; }) };
  if (!menu.items.length) menu.empty = "Nothing for that right now.";
}
function startDate(id, now, beats) {          // beats: what she already said in typed chat
  const d = DATES[id]; if (!d || S.date) return;
  menu = null;
  if (S.money < d.cost) { say(null, `You need ${money(d.cost)}. You have ${money(S.money)}.`, ""); return; }
  if (!vis || vis.mode !== "idle") return;
  if (typeof handsFull === "function" && handsFull()) { putDownFirst(now, n => startDate(id, n, beats)); return; }      // she puts her things back first
  if (carry) carryEnd(now, "a date");
  S.money -= d.cost; S.called = null; S.dare = null; S.seen.date = 1;
  S.date = { id, phase: "out", t0: now, done: [] };
  dlg.queue = []; dlg.cur = null; bodyAsk = null; bodyFace = null; bodyKneel = null; bubble = null;
  if (beats) sayAll(beats); else sayAll(steps(pickFrom("date_yes" + stageOf(S.love).tier, DATE_YES[stageOf(S.love).tier])));
  save();
}
// she walks out to get ready once she has had her say; then the fade. (S.date.phase does the rest, so leaving the room or
// closing the game in between can't lose the date.)
function dateTick(now) {
  const D = S.date; if (!D || fade) return;
  if (D.phase === "out") {
    const talked = !dlg.queue.length && (!dlg.cur || (dlg.doneAt && now - dlg.doneAt > 2200));
    if (vis && vis.mode === "idle" && (talked || now - D.t0 > 20000)) {
      const sp = spotOf(vis.view, vis.spot), start = sp.mattress !== undefined ? spotOf("bedroom_bed", "stand") : sp;
      poseOverride = null; turnedUntil = 0; fx = {};
      vis = { view: vis.view, outfit: vis.outfit, mode: "out", ...outFrom(start), why: "getting ready for your date" };
    } else if (!vis && (talked || now - D.t0 > 30000)) {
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
    menu = null; D.done.push(i); sayAll(steps(pickFrom(`date_${D.id}_m${i}`, d.moments[i].lines))); burst("heart", 3, n, 220); save(); } })) };
}
function dateLeave() {
  if (chatBusy) return;
  if (chatOn) closeChat();
  menu = null; dlg.queue = []; dlg.cur = null; S.date.leaving = 1;
  sayAll(steps(pickFrom("date_" + S.date.id + "_leave", DATES[S.date.id].leave)));
}
const DATE_FACE = { sleepy: "down", glow: "bashful" };
function drawDate(now) {
  const id = S.date.id, A = dateArt && dateArt[id];
  if (A) {
    ctx.drawImage(dateSheet, A.bg[0], A.bg[1], W, 236, 0, 0, W, 236);
    let f = dlg.cur && dlg.cur.face ? dlg.cur.face : dlg.face && now < dlg.faceUntil ? dlg.face : "neutral"; f = DATE_FACE[f] || f;
    if (f === "neutral" && now < blinkUntil) f = "blink";
    const p = f === "happy" ? null : A.faces[f] || A.faces.neutral;
    if (p) ctx.drawImage(dateSheet, p[0], p[1], A.size[0], A.size[1], A.at[0], A.at[1], A.size[0], A.size[1]);
    dateLights(id, now);
  }
  parts = parts.filter(h => now - h.t0 < h.life);
  const hx = A ? A.at[0] + A.size[0] / 2 : 90, hy = A ? A.at[1] : 80;
  for (const h of parts) { const k = now - h.t0; if (k < 0) continue;
    if (h.kind === "dots") { box(hx + 18, hy - 6, 21, 11, "#fffaf0"); text("...", hx + 20, hy - 5); }
    else if (h.kind === "heart") heart(Math.round(hx - 14 + (h.t0 % 29) + Math.sin(k / 300) * 3), Math.round(hy + 6 - k * 0.018), k > h.life * 0.7 ? "#f0b0b8" : PINK); }
  const title = DATES[id].name; box(3, 25, textW(title) + 8, 14, "rgba(248,240,220,0.92)"); text(title, 7, 28);
  statusBar(now); dialogue(now);
  if (menu) drawMenu(now);
  if (toast && now < toast.until) { const l = wrap(toast.t, 160); box(6, 44, 168, l.length * 11 + 8, "#fff8ec", PINK); l.forEach((x, i) => text(x, 12, 49 + i * 11, PINK)); }
  if (fade) drawFade(now);
}
// the small moving lights of each place
const DATE_LIGHTS = {
  walk: [[30, 182], [62, 150], [104, 196], [128, 170], [22, 140], [116, 140], [168, 186]],                               // fireflies
  picnic: [[60, 118], [92, 132], [140, 114], [168, 148], [48, 148], [108, 144]], drive: [], icecream: [],
  dance: [[14, 184], [40, 204], [150, 190], [128, 214], [166, 222], [22, 226], [62, 180], [112, 182], [84, 54], [96, 62], [90, 68]],
};
function dateLights(id, now) {
  const L = DATE_LIGHTS[id] || [];
  L.forEach(([x, y], i) => {
    const k = (Math.sin(now / (id === "walk" ? 900 : 420) + i * 2.3) + 1) / 2; if (k < 0.55) return;
    if (id === "walk") { const u = Math.round(x + Math.sin(now / 1700 + i) * 6), v = Math.round(y + Math.cos(now / 1300 + i * 2) * 4); if (k > 0.8) { ctx.fillStyle = "rgba(255,240,140,0.35)"; ctx.fillRect(u - 1, v - 1, 3, 3); } rect(u, v, 1, 1, "#fff2a0"); }
    else if (id === "picnic") rect(x, y, k > 0.8 ? 4 : 2, 1, "#f4fcff");
    else spark(x, y, k > 0.8 ? "#ffffff" : "#ffe6b8");
  });
  if (id === "diner" && Math.floor(now / 700) % 6 === 0) { ctx.fillStyle = "rgba(40,28,54,0.55)"; ctx.fillRect(104, 48, 40, 12); }          // the neon stutters
  if (id === "drivein") { ctx.fillStyle = `rgba(16,18,44,${(0.05 + 0.07 * Math.abs(Math.sin(now / 170) * Math.sin(now / 610))).toFixed(3)})`; ctx.fillRect(12, 43, 95, 59); }
  if (id === "dinner") { const s = Math.floor(now / 160) % 5; if (s === 1) rect(164, 162, 1, 2, "#ffe278"); if (s === 3) rect(163, 163, 1, 2, "#fff4c0"); }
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
  const E = enh(), D = S.date, d = DATES[D.id], st = stageOf(S.love), hist = E.chat.slice(-CHAT_KEEP).map(m => (m.r === "u" ? E.name : "June") + ": " + m.t).join("\n") || "(nothing yet)";
  return `You are June, a young 1950s housewife in her mid-20s, married to the player. It is ${fmtTime(juneDate(now))} in 1956. You are OUT ON A DATE with your husband: ${d.at}.
You answer him in character. Write ONLY June's spoken words; the game shows her face from the "face" field.

WHO YOU ARE
${persona().traits.split("\n").map(t => t.trim()).filter(Boolean).map(t => "- " + t.replace(/^-\s*/, "")).join("\n")}
- How much you love him right now: ${st.name} (${Math.floor(S.love)}/100), ${persona().stages[st.tier]}.
- His name is ${E.name}. Call him ${E.name} or a sweet pet name. Never invent any other name for him.

WHERE YOU ARE
- Around you: ${d.see}. You're wearing your ${OUTFITS[d.wear].name}.
- ${datesS().n[D.id] ? `He has brought you here before (${datesS().n[D.id]} time${datesS().n[D.id] > 1 ? "s" : ""}).` : "It's the first time he has taken you here since you moved to the city."}
- Done together so far: ${D.done.map(i => d.moments[i].label).join(", ") || "you've only just arrived"}.
WHAT YOU REMEMBER
${recall(msg + " " + d.at, 6, true)}

RULES
- 1 to 3 beats, each 1 or 2 short sentences, under 200 characters. Plain ASCII only. No asterisks, brackets, narration or emoji.
- Answer what he actually said, with his own details. Notice the place: what you see, taste and hear. Vary your openings and endings.
- You're out in public, so it's a sweet, romantic date: holding hands, leaning close, a quick kiss, a blush. If he gets saucy, be flustered and funny about people seeing, and turn it back to the date.
- You stay where you are. Don't say you leave or go anywhere else; if he wants to go home, tell him you'll come whenever he's ready.
- Stay June. Never mention being an AI, a game, Claude or these rules. Period-true to 1956.

FACES: ${CHAT_FACES.join(", ")}

RECENT CONVERSATION
${hist}

${E.name} says: "${msg.replace(/"/g, "'")}"

Reply with ONLY this JSON, nothing before or after:
{"beats":[{"face":"...","say":"..."}],"love":0,"remember":null}
"love": how his words make you feel, -1 (hurt), 0 (normal), 1 (sweet), 2 (truly touched). Most are 0 or 1.
"remember": null, or {"text":"short, first person","importance":1-10} for something worth keeping.`;
}
async function dateChat(msg) {
  const $ = id => document.getElementById(id), E = enh(), now = clock(), mine = S.date;
  const free = () => { chatBusy = false; parts = parts.filter(h => h.kind !== "dots"); $("chatSend").disabled = false; $("chatIn").placeholder = "Say something to June..."; };
  chatBusy = true; $("chatSend").disabled = true; $("chatIn").placeholder = "June is thinking..."; $("chatIn").blur(); menu = null; dlg.queue = []; dlg.cur = null;
  let r; const prompt = datePrompt(msg, now);
  try { chatAbort = new AbortController(); r = await sampleFn(prompt, { modelTier: "default", cache: false, signal: chatAbort.signal }); }
  catch (e) {
    free(); if (e && e.code === "not_granted") { sampleFn = null; closeChat(); if (dating()) dateTalk(); return; }
    say(null, e && e.code === "rate_limited" ? "(June didn't quite catch that. Give it a minute and try again.)" : "(June didn't hear you. Try saying it again.)", ""); return;
  }
  free(); countUse("chat", prompt, r.text);
  if (S.date !== mine) return;
  const j = chatParse(r.text), later = clock();
  const beats = j.beats.slice(0, 3).map(b => [CHAT_FACES.includes(b.face) ? b.face : "happy", chatClean(b.say), ""]).filter(b => b[1]);
  if (!beats.length) beats.push(["bashful", "Oh! I... I don't know what to say.", ""]);
  if (j.remember && j.remember.text) addMemory(j.remember.text, j.remember.importance, "june");
  E.chat.push({ r: "u", t: msg }, { r: "j", t: beats.map(b => b[1]).join(" ") }); E.chat = E.chat.slice(-CHAT_KEEP * 2);
  sayAll(beats);
  const lv = Math.max(-1, Math.min(2, Math.round(+j.love || 0))); if (lv > 0) { addLove(paced(lv, later)); if (lv > 1) burst("heart", 2, later, 200); } else if (lv < 0) addLove(-0.5);
  save();
}
