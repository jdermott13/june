// June (Enhanced) phase 6: June makes up new moves FROM APPROVED PIECES.
// She never writes joint goals from scratch. A new move ("recipe") is:
//   - one to three approved base moves played one after another (steps), each a move the person signed off,
//   - plus up to three upper-body gestures layered on top (a wave, a hand on her hip, a head tilt...),
//   - plus a face and a speed.
// The composer turns a recipe into an ordinary move for the solver, runs every phase 4-5 check AND the new
// looks checks (looks.js), and if anything fails it simplifies (slower gesture, drop the gesture, drop the
// step) and finally falls back to the closest existing move. New moves are DRAFTS: the person approves them
// in the gallery (Settings > June's new body > Her new moves) before June reuses them.
"use strict";
(function (root) {
const JM = root.JuneMotion, LK = root.JuneLooks;
if (!JM || !LK) return;

// ------------------------------------------------------------------ the bases she may build on
// posture at start/end; loop bases repeat for as long as the step lasts; one-shots play once then hold.
// Only moves whose legs and hips were approved AND whose arms are free for a gesture are listed. Walking,
// lying, kneeling transitions and housework are left out: chained or layered they touch her hips and the floor.
const BASES = {
  idle: { from: "stand", to: "stand", loop: true },
  idle_shift: { from: "stand", to: "stand", loop: true },
  stand_B: { from: "stand", to: "stand", loop: true },
  shy_sway: { from: "stand", to: "stand", loop: true },
  sway_dance: { from: "stand", to: "stand", loop: true },
  model_A: { from: "stand", to: "stand", loop: true },
  model_B: { from: "stand", to: "stand", loop: true },
  wave: { from: "stand", to: "stand" },
  blow_kiss: { from: "stand", to: "stand" },
  curtsy: { from: "stand", to: "stand" },
  nod_yes: { from: "stand", to: "stand" },
  shake_no: { from: "stand", to: "stand" },
  beckon: { from: "stand", to: "stand", loop: true },
  twirl: { from: "stand", to: "stand" },
  jump_joy: { from: "stand", to: "stand" },
  skirt_swish: { from: "stand", to: "stand" },
  sit_down: { from: "stand", to: "sit" },
  sit_idle: { from: "sit", to: "sit", loop: true },
  cross_legs: { from: "sit", to: "sit" },
  stand_up: { from: "sit", to: "stand" },
};
// gestures may only ride on these postures (kneeling and lying keep their approved arms for now)
const GESTURE_POSTURES = ["stand", "sit"];

// ------------------------------------------------------------------ gestures (upper body only)
// keys use "hand" (the side the recipe picks) and "other_hand". Places are on the hand's OWN side
// ("out" = away from her middle on that side), so a gesture written once works for either hand.
// Written to the phase 4-5 lessons: hands stay on their own side, hands at her face raise the elbow
// (out or forward), nothing reaches across her bust, no hips or legs.
const GESTURES = {
  wave_small: { label: "Small wave", says: "a small friendly wave", hands: 1, face: "happy", fin: 0.35, fout: 0.4, beat: 0.6, lead: 0.35,
    keys: [{ t: 0, hand: "eye height, out 4 in, forward 2 in", look: "player" }, { t: 0.3, hand: "eye height, out 1.5 in, forward 3 in" }, { t: 0.6, hand: "eye height, out 4 in, forward 2 in" }] },
  hand_on_hip: { label: "Hand on her hip", says: "rests one hand on her hip", hands: 1, fin: 0.45, fout: 0.45, hold: 1.5,
    keys: [{ t: 0, hand: "hip, up 1 in, forward 0.5 in", head_tilt: 4 }] },
  hands_on_hips: { label: "Hands on her hips", says: "puts both hands on her hips", hands: 2, fin: 0.45, fout: 0.45, hold: 1.5, stand: true,
    keys: [{ t: 0, hand: "hip, up 1 in, forward 0.5 in", other_hand: "hip, up 1 in, forward 0.5 in", head_tilt: 3 }] },
  touch_hair: { via: "chest height, out 4 in, forward 3 in", label: "Touch her hair", says: "tucks her hair behind her ear", hands: 1, face: "bashful", fin: 0.45, fout: 0.45, hold: 0.6,
    keys: [{ t: 0, hand: "ear, out 2.5 in, forward 1.5 in", elbows: "out", head_tilt: -5 }, { t: 0.5, hand: "ear, out 2.5 in, down 1.2 in, forward 0.8 in" }] },
  hand_to_cheek: { via: "chest height, out 4 in, forward 3 in", label: "Hand to her cheek", says: "puts a hand to her cheek, a little embarrassed", hands: 1, face: "bashful", fin: 0.45, fout: 0.45, hold: 1.0,
    keys: [{ t: 0, hand: "cheek, out 1.5 in, forward 2.5 in, down 0.5 in", elbows: "front", head_tilt: 6 }] },
  giggle: { via: "chest height, out 4 in, forward 3 in", label: "Giggle behind her hand", says: "giggles behind her hand", hands: 1, face: "happy", fin: 0.35, fout: 0.4, beat: 0.4, lead: 0.2,
    keys: [{ t: 0, hand: "mouth, out 1 in, forward 2.5 in, down 0.8 in", elbows: "front", nod: 3 }, { t: 0.2, nod: -2 }, { t: 0.4, nod: 3 }] },
  point_at_you: { via: "chest height, out 4 in, forward 3 in", label: "Point at you", says: "points at you playfully", hands: 1, face: "happy", fin: 0.35, fout: 0.45, hold: 0.8,
    keys: [{ t: 0, hand: "chin, out 3.5 in, forward 7 in, down 1.5 in", look: "player", head_tilt: 4 }] },
  think: { via: "chest height, out 4 in, forward 3 in", label: "Finger to her chin", says: "puts a finger to her chin, thinking", hands: 1, face: "neutral", fin: 0.45, fout: 0.45, hold: 1.2,
    keys: [{ t: 0, hand: "chin, out 1.2 in, forward 2.5 in, up 0.2 in", elbows: "front", look: "up", head_tilt: 5 }] },
  fan_self: { via: "chest height, out 4 in, forward 3 in", label: "Fan herself", says: "fans her face with her hand, flustered", hands: 1, face: "bashful", fin: 0.35, fout: 0.4, beat: 0.4, lead: 0.2,
    keys: [{ t: 0, hand: "cheek, out 3.5 in, forward 3 in", elbows: "out" }, { t: 0.2, hand: "cheek, out 3.5 in, forward 3 in, up 1.2 in" }, { t: 0.4, hand: "cheek, out 3.5 in, forward 3 in" }] },
  clap: { label: "Clap", says: "claps her hands happily", hands: 2, face: "beaming", fin: 0.3, fout: 0.35, beat: 0.36, lead: 0.15,
    // below her bust: at chest height her hands read as on her bust
    // ("<x> height" places start 6 in out on the hand's side; "belly" is her middle, so the hands really meet)
    keys: [{ t: 0, hand: "belly, out 2.2 in, forward 4 in, up 1 in", other_hand: "belly, out 2.2 in, forward 4 in, up 1 in", elbows: "out" },
      { t: 0.18, hand: "belly, out 0.5 in, forward 4.5 in, up 1 in", other_hand: "belly, out 0.5 in, forward 4.5 in, up 1 in" },
      { t: 0.36, hand: "belly, out 2.2 in, forward 4 in, up 1 in", other_hand: "belly, out 2.2 in, forward 4 in, up 1 in" }] },
  hand_on_heart: { via: "chest height, out 4 in, forward 3 in", label: "Hand on her heart", says: "lays a hand over her heart, touched", hands: 1, face: "happy", fin: 0.45, fout: 0.45, hold: 1.2,
    keys: [{ t: 0, hand: "chest, out 2 in, up 0.5 in, forward 1 in", elbows: "out", head_tilt: 5 }] },
  shrug: { via: "waist height, out 1 in, forward 3 in", label: "Shrug", says: "a little shrug, palms up", hands: 2, face: "neutral", fin: 0.35, fout: 0.4, hold: 0.5,
    keys: [{ t: 0, hand: "chest height, out 5 in, forward 2 in", other_hand: "chest height, out 5 in, forward 2 in", elbows: "out", head_tilt: 6 }] },   // forearms up and out on a diagonal (person 14 Dec)
  arms_up: { via: "chest height, out 3 in, forward 7 in", label: "Arms up (hooray)", says: "throws both arms up, delighted", hands: 2, face: "beaming", fin: 0.3, fout: 0.7, hold: 0.6, stand: true,
    keys: [{ t: 0, hand: "above_head height, out 4 in, forward 3 in", other_hand: "above_head height, out 4 in, forward 3 in", look: "player" }] },
  kiss_hand: { via: "chest height, out 4 in, forward 3 in", label: "Blow a kiss", says: "kisses her fingertips and blows the kiss", hands: 1, face: "kiss", fin: 0.35, fout: 0.45, hold: 0.2,
    keys: [{ t: 0, hand: "mouth, forward 2 in, out 3 in, down 0.6 in", elbows: "front" }, { t: 0.35, hand: "chin, forward 6 in, out 5 in, down 1 in", face: "wink" }] },
  head_tilt: { label: "Tilt her head", says: "tilts her head with a smile", hands: 0, face: "happy", fin: 0.4, fout: 0.4, hold: 1.0,
    keys: [{ t: 0, head_tilt: 9, look: "player" }] },
  wink: { label: "Wink", says: "gives you a little wink", hands: 0, face: "wink", fin: 0.25, fout: 0.3, hold: 0.7,
    keys: [{ t: 0, head_tilt: 7, look: "player", face: "wink" }] },
  look_away: { label: "Look away shyly", says: "glances down and away, shy", hands: 0, face: "bashful", fin: 0.4, fout: 0.45, hold: 1.0,
    keys: [{ t: 0, nod: 8, head_tilt: -6 }] },        // her bashful face already looks aside; a full look at the floor hid her face
  nod_small: { label: "Little nods", says: "nods along", hands: 0, fin: 0.2, fout: 0.25, beat: 0.5, lead: 0,
    keys: [{ t: 0, nod: 0 }, { t: 0.25, nod: 7 }, { t: 0.5, nod: 0 }] },
  sway: { label: "Sway", says: "sways gently side to side", hands: 0, fin: 0.4, fout: 0.4, beat: 1.6, lead: 0, stand: true,
    keys: [{ t: 0, side_lean: 0, shift: 0 }, { t: 0.4, side_lean: 3, shift: 0.6, head_tilt: -3 }, { t: 1.2, side_lean: -3, shift: -0.6, head_tilt: 3 }, { t: 1.6, side_lean: 0, shift: 0, head_tilt: 0 }] },
};
const FACES = ["neutral", "happy", "beaming", "bashful", "pouty", "anxious", "wink", "flirty", "surprised", "kiss", "sleepy"];
const LIMITS = { steps: 3, gestures: 3, seconds: 12, speed: [0.8, 1.25], repeat: 4 };
const TRANS = 0.35;            // seconds between two steps: her pose eases from one into the next

// ------------------------------------------------------------------ recipe -> move
// recipe: { name, label, says, face?, speed?, loop?, steps: [{ move, seconds? }], gestures: [{ g, hand?: "right"|"left", at, repeat?, hold? }] }
function clean(recipe) {
  const errs = [], r = JSON.parse(JSON.stringify(recipe || {}));
  r.steps = (Array.isArray(r.steps) ? r.steps : []).slice(0, LIMITS.steps).filter(s => { if (!s || !BASES[s.move] || !JM.byName[s.move]) { errs.push("unknown move '" + (s && s.move) + "'"); return false; } return true; });
  if (!r.steps.length) { errs.push("no usable base move"); r.steps = [{ move: "idle" }]; }
  for (let i = 1; i < r.steps.length; i++) if (BASES[r.steps[i].move].from !== BASES[r.steps[i - 1].move].to) { errs.push(`can't go from '${r.steps[i - 1].move}' straight into '${r.steps[i].move}'`); r.steps.length = i; break; }
  r.gestures = (Array.isArray(r.gestures) ? r.gestures : []).slice(0, LIMITS.gestures).filter(g => { if (!g || !GESTURES[g.g]) { errs.push("unknown gesture '" + (g && g.g) + "'"); return false; } return true; });
  r.speed = Math.min(LIMITS.speed[1], Math.max(LIMITS.speed[0], +r.speed || 1));
  if (r.face && !FACES.includes(r.face)) { errs.push("unknown face '" + r.face + "'"); delete r.face; }
  r.name = String(r.name || "new_move").toLowerCase().replace(/[^a-z0-9_]+/g, "_").slice(0, 32);
  r.label = String(r.label || r.name).slice(0, 48); r.says = String(r.says || r.label).slice(0, 120);
  return { r, errs };
}
// a base move's keys on a timeline starting at t0, a loop base repeated to fill `secs`
function stepKeys(mv, base, t0, secs, turn0) {
  const out = [], K = mv.keys.map(k => Object.assign({}, k));
  const shiftTurn = k => { if (k.turn !== undefined) k.turn += turn0; return k; };
  if (base.loop) {
    const n = Math.max(1, Math.round(secs / mv.seconds));
    for (let c = 0; c < n; c++) for (const k of K) { if (c > 0 && k.t === 0 && k.pose) { const kk = Object.assign({}, k); delete kk.pose; out.push(shiftTurn(Object.assign(kk, { t: t0 + c * mv.seconds }))); continue; } out.push(shiftTurn(Object.assign({}, k, { t: t0 + c * mv.seconds + k.t }))); }
    // close the last cycle on its first key (a loop's wrap), without the pose reset
    const first = Object.assign({}, K[0], { t: t0 + n * mv.seconds }); delete first.pose; delete first.right_foot; delete first.left_foot;
    out.push(shiftTurn(first));
    return { keys: out, end: t0 + n * mv.seconds };
  }
  for (const k of K) out.push(shiftTurn(Object.assign({}, k, { t: t0 + k.t })));
  const end = t0 + mv.seconds + Math.max(0, (secs || 0) - mv.seconds);
  return { keys: out, end };
}
function lastTurn(keys) { let t = 0; for (const k of keys) if (k.turn !== undefined) t = k.turn; return t; }
// the posture at time t (for which gestures may ride there)
function postureAt(spans, t) { for (const s of spans) if (t >= s.t0 - 1e-6 && t <= s.t1 + 1e-6) return s.posture; return spans[spans.length - 1].posture; }

function build(recipe) {
  const { r, errs } = clean(recipe), sp = r.speed;
  let keys = [], t = 0, turn = 0; const spans = [], feet0 = JM.byName[r.steps[0].move].feet0;
  r.steps.forEach((s, i) => {
    const mv = JM.byName[s.move], base = BASES[s.move];
    if (i > 0) t += TRANS;
    const st = stepKeys(mv, base, t, Math.min(LIMITS.seconds, +s.seconds || mv.seconds), turn);
    // a later step's opening pose reset keeps her hands where the transition takes them (the reset is the target)
    keys = keys.concat(st.keys);
    const pose = base.from === base.to ? base.from : "move";
    spans.push({ t0: t, t1: st.end, posture: pose, move: s.move });
    turn = lastTurn(keys); t = st.end;
  });
  let total = Math.min(LIMITS.seconds, t);
  // gestures: placed on the timeline, only where she's settled standing or seated (not mid sit-down)
  const layers = [], busy = { R: [], L: [] }, notes = [];
  for (const g0 of r.gestures) {
    const G = GESTURES[g0.g], side = g0.hand === "left" ? "L" : "R", other = side === "R" ? "L" : "R";
    const rep = Math.max(1, Math.min(LIMITS.repeat, Math.round(+g0.repeat || (G.beat ? 2 : 1))));
    const body = G.beat ? (G.lead || 0) + G.beat * rep : G.keys[G.keys.length - 1].t + (+g0.hold > 0 ? Math.min(4, +g0.hold) : (G.hold || 1));
    const dur = G.fin + body + G.fout * 0.5;
    let at = Math.max(0, +g0.at || 0);
    if (at + dur > total) at = Math.max(0, total - dur);
    const p0 = postureAt(spans, at), p1 = postureAt(spans, at + dur);
    if (p0 !== p1 || !GESTURE_POSTURES.includes(p0) || (G.stand && p0 !== "stand")) { notes.push(`left out "${G.label}": it doesn't fit while she ${p0 === "sit" ? "sits" : "moves"}`); continue; }
    const hands = G.hands === 2 ? ["R", "L"] : G.hands === 1 ? [side] : [];
    if (hands.some(S => busy[S].some(([a, b]) => at < b && at + dur > a))) { notes.push(`left out "${G.label}": that hand is already busy then`); continue; }
    hands.forEach(S => busy[S].push([at, at + dur]));
    // the gesture's keys: one pass, or beats repeated
    const gk = [];
    const conv = (k, tt) => { const o = { t: tt }; for (const f in k) { if (f === "t") continue; if (f === "hand") o[side === "R" ? "right_hand" : "left_hand"] = k.hand; else if (f === "other_hand") o[other === "R" ? "right_hand" : "left_hand"] = k.other_hand; else o[f] = k[f]; } return o; };
    if (G.beat) { for (let c = 0; c < rep; c++) for (const k of G.keys) { if (c > 0 && k.t === 0) continue; gk.push(conv(k, G.fin * 0.6 + (G.lead || 0) + c * G.beat + k.t)); } gk.unshift(conv(G.keys[0], 0)); }
    else { gk.push(conv(G.keys[0], 0)); for (const k of G.keys) gk.push(conv(k, G.fin + k.t)); }
    // hands going up to her face or chest swing out to their own side first and come back the same way
    // (from her lap or clasped hands a straight path would cut across her bust: lesson from phases 4-5)
    if (G.via) {
      const hk = side === "R" ? "right_hand" : "left_hand", ok_ = other === "R" ? "right_hand" : "left_hand";
      const v = { t: 0, [hk]: G.via }; if (G.hands === 2) v[ok_] = G.via;
      Object.assign(gk[0], v);
      const back = Object.assign({}, v, { t: dur - G.fout * 0.55 }), last = gk[gk.length - 1];
      if (back.t > last.t + 0.05) { gk.push(Object.assign({}, last, { t: Math.max(last.t, dur - G.fout * 1.0) }), back); }
      if (G.beat) gk.splice(1, 0, Object.assign({}, v, { t: G.fin * 0.35 }));
    }
    if (G.face && !gk[0].face) gk[0].face = G.face;
    layers.push({ name: g0.g, t0: at, dur, fin: G.fin, fout: G.fout, keys: gk, hands });
  }
  // speed: every time scaled
  const k = 1 / sp;
  keys = keys.map(x => Object.assign({}, x, { t: x.t * k, step_time: x.step_time ? x.step_time.map(v => v * k) : x.step_time, step_span: x.step_span ? x.step_span.map(v => v * k) : x.step_span }));
  for (const L of layers) { L.t0 *= k; L.dur *= k; L.fin *= k; L.fout *= k; L.keys = L.keys.map(x => Object.assign({}, x, { t: x.t * k })); }
  total *= k;
  keys = keys.filter(x => x.t <= total + 1e-6);
  const loop = !!r.loop && r.steps.length === 1 && BASES[r.steps[0].move].loop;
  const move = { name: "own_" + r.name, group: "Her own moves", label: r.label, says: r.says, seconds: +total.toFixed(3), loop, face: r.face || JM.byName[r.steps[0].move].face,
    start: BASES[r.steps[0].move].from === "sit" ? "sit" : undefined, room: [...new Set(r.steps.flatMap(s => JM.byName[s.move].room || []))], keys, layers, recipe: r };
  if (feet0) move.feet0 = feet0;
  if (loop) { move.keys = move.keys.filter(x => x.t < total - 1e-6); }
  return { move, errs, notes, spans: spans.map(s => Object.assign({}, s, { t0: s.t0 * k, t1: s.t1 * k })) };
}

// ------------------------------------------------------------------ checks: safe (phase 4-5) + looks (phase 6)
const baseCache = {};
function baseStats(name, px, opts) {
  const key = name + "|" + (px ? JSON.stringify(opts || {}) : "");
  if (baseCache[key]) return baseCache[key];
  const comp = JM.compile(JM.byName[name], { outfit: opts && opts.outfit }), m = LK.motion(comp);
  let p = null;
  if (px) { const bk = new JM.Baker(comp, Object.assign({ looks: true }, opts)); while (!bk.step(1e9)); p = LK.pixelSeries(bk); }
  return (baseCache[key] = { comp, m, px: p, report: comp.report });
}
// check a built move. opts: { outfit, lingerie, tier, px: bake + pixel checks (slower), yaw }
function check(built, opts) {
  opts = opts || {};
  const mv = built.move, issues = [];
  let comp;
  try { comp = JM.compile(mv, { outfit: opts.outfit }); } catch (e) { return { ok: false, issues: [{ kind: "error", text: "couldn't be worked out: " + e.message }] }; }
  // safety: the base moves' own reports are the bar (an approved move that dips a foot 0.7 px may keep doing it)
  const bases = [...new Set(mv.recipe.steps.map(s => s.move))].map(n => baseStats(n, false, opts));
  const baseKinds = new Set(bases.flatMap(b => b.report.issues.map(x => x.kind)));
  for (const x of comp.report.issues) if (!baseKinds.has(x.kind)) issues.push(x);
  // looks: the worst the bases do is allowed; nothing new may look worse
  const worst = { jerk: 0, reverse: 0, flip: 0, cross: 0 };
  for (const b of bases) for (const k in worst) worst[k] = Math.max(worst[k], b.m[k]);
  let baked = null, px = null, pxBase = null;
  if (opts.px) {
    baked = new JM.Baker(comp, { outfit: opts.outfit, lingerie: opts.lingerie, tier: opts.tier, yaw: opts.yaw || 0, looks: true }); while (!baked.step(1e9));
    px = LK.pixelSeries(baked);
    const bp = bases.map(b => baseStats(b.comp.name, true, { outfit: opts.outfit, lingerie: opts.lingerie, tier: opts.tier, yaw: opts.yaw || 0 }).px);
    pxBase = [].concat(...bp);
    if (baked.checks.underwear + baked.checks.nipple > 0) issues.push({ kind: "content", text: `the clothing failsafe had to step in ${baked.checks.underwear + baked.checks.nipple} times` });
  }
  const j = LK.judge(comp, px, { comp: null, stats: worst, px: pxBase });
  return { ok: issues.length === 0 && j.ok, issues: issues.concat(j.issues), comp, baked, motion: j.motion };
}

// ------------------------------------------------------------------ invent: build, check, simplify, fall back
// Returns { move, recipe, ok, fallback, changes: [plain words], issues, comp?, baked? }
function invent(recipe, opts) {
  const tries = [];
  let cur = JSON.parse(JSON.stringify(recipe || {})), changes = [];
  for (let round = 0; round < 8; round++) {
    const b = build(cur);
    if (round === 0) { changes.push(...b.errs.map(e => "fixed: " + e)); changes.push(...b.notes); }
    // nothing she asked for could be used (no known base move): don't invent a blank move, use the closest approved one
    if (round === 0 && b.errs.includes("no usable base move")) break;
    const c = check(b, opts);
    tries.push({ recipe: JSON.parse(JSON.stringify(cur)), issues: c.issues });
    if (c.ok) return { move: b.move, recipe: b.move.recipe, ok: true, fallback: false, changes, issues: [], comp: c.comp, baked: c.baked, tries };
    // what to simplify: the gesture playing when the first problem happens, else the last step
    const iss = c.issues[0], at = iss && /at ([\d.]+) s/.exec(iss.text) ? +/at ([\d.]+) s/.exec(iss.text)[1] : null;
    const L = at !== null ? b.move.layers.find(l => at >= l.t0 - 0.1 && at <= l.t0 + l.dur + 0.1) : null;
    const gi = L ? cur.gestures.findIndex(g => g.g === L.name) : -1;
    if (gi >= 0 && !cur.gestures[gi]._slow) { cur.gestures[gi]._slow = 1; cur.speed = Math.max(LIMITS.speed[0], (cur.speed || 1) * 0.85); changes.push(`slowed down "${GESTURES[L.name].label}" (${iss.text})`); continue; }
    if (gi >= 0) { changes.push(`dropped "${GESTURES[L.name].label}" (${iss.text})`); cur.gestures.splice(gi, 1); continue; }
    if (cur.gestures && cur.gestures.length && iss && ["jump", "twitch", "elbow", "cross", "outline", "stray", "collide", "reach", "face", "content"].includes(iss.kind)) {
      changes.push(`dropped "${GESTURES[cur.gestures[cur.gestures.length - 1].g].label}" (${iss.text})`); cur.gestures.pop(); continue; }
    if (cur.steps && cur.steps.length > 1) { changes.push(`dropped the "${cur.steps[cur.steps.length - 1].move}" part (${iss ? iss.text : "failed"})`); cur.steps.pop(); continue; }
    break;
  }
  // nothing passed: the closest approved move instead
  const name = closest(recipe);
  changes.push(`used her approved "${JM.byName[name].label}" instead`);
  return { move: JM.byName[name], recipe: null, ok: true, fallback: name, changes, issues: tries.length ? tries[tries.length - 1].issues : [], tries };
}
// the approved move whose words best match what was asked for
function closest(recipe) {
  const want = ((recipe && (recipe.says + " " + recipe.label + " " + (recipe.steps || []).map(s => s.move).join(" "))) || "").toLowerCase();
  const words = want.split(/[^a-z]+/).filter(w => w.length > 3);
  let best = (recipe && recipe.steps && recipe.steps[0] && JM.byName[recipe.steps[0].move]) ? recipe.steps[0].move : "idle", score = 0;
  for (const m of JM.LIBRARY) { if (m.recipe && !m.approved) continue;
    const t = (m.name.replace(/_/g, " ") + " " + m.label + " " + m.says).toLowerCase(); let s = 0; for (const w of words) if (t.includes(w)) s++;
    if (s > score) { score = s; best = m.name; } }
  return best;
}

// ------------------------------------------------------------------ what the brain is told (kept short)
function menu() {
  const b = Object.keys(BASES).map(n => `${n} (${BASES[n].from === BASES[n].to ? BASES[n].from : BASES[n].from + "->" + BASES[n].to}${BASES[n].loop ? ", loops" : ""}): ${JM.byName[n].says}`).join("\n");
  const g = Object.keys(GESTURES).map(n => `${n} (${GESTURES[n].hands ? GESTURES[n].hands + " hand" + (GESTURES[n].hands > 1 ? "s" : "") : "head/body"}${GESTURES[n].stand ? ", standing only" : ""}): ${GESTURES[n].says}`).join("\n");
  return { bases: b, gestures: g, faces: FACES.join(", ") };
}
function prompt(request, existing) {
  const m = menu();
  return `You are June's motion planner. He asked her: "${String(request).slice(0, 200)}".
Make her a new move ONLY from these approved pieces. If one existing move already fits, answer {"existing":"<name>"}.
Existing moves: ${existing.join(", ")}
BASE MOVES (play one to three in a row; each must start in the posture the one before ends in):
${m.bases}
GESTURES (upper body only, layered on top; up to three; "at" = seconds from the start; a hand does one gesture at a time):
${m.gestures}
FACES: ${m.faces}
Rules: no more than 12 seconds in all. Gestures ride only while she stands or sits still (not while sitting down or standing up). Keep it natural and a little shy; it is a 1950s home.
Answer with JSON only:
{"name":"short_snake_case","label":"Short title","says":"what she does, one line","face":"happy","speed":1,"steps":[{"move":"idle","seconds":4}],"gestures":[{"g":"wave_small","hand":"right","at":0.5,"repeat":2}]}`;
}
function parseAnswer(text) {
  const s = String(text || ""), i = s.indexOf("{"), j = s.lastIndexOf("}");
  if (i < 0 || j < i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { return null; }
}

// ------------------------------------------------------------------ the pre-built likely requests (made offline, reviewed like phases 4-5)
const PREBUILT = [
  { name: "little_dance", label: "A little dance", says: "a happy little dance: side steps, a twirl and a curtsy", face: "happy", steps: [{ move: "sway_dance", seconds: 4.8 }, { move: "twirl" }, { move: "curtsy" }] },
  { name: "shy_hello", label: "Shy hello", says: "a small shy wave, then her hand goes to her cheek", face: "bashful", steps: [{ move: "stand_B", seconds: 4 }],
    gestures: [{ g: "wave_small", hand: "right", at: 0.3, repeat: 2 }, { g: "hand_to_cheek", hand: "left", at: 2.2 }] },
  { name: "sassy_pose", label: "Sassy pose", says: "a hand on her hip, a tilt of the head and a point at you", face: "flirty", steps: [{ move: "idle_shift", seconds: 6 }],
    gestures: [{ g: "hand_on_hip", hand: "left", at: 0.2, hold: 4.5 }, { g: "point_at_you", hand: "right", at: 1.6 }] },
  { name: "giggle", label: "Giggle", says: "giggles behind her hand, a bit embarrassed", face: "happy", steps: [{ move: "idle", seconds: 4 }],
    gestures: [{ g: "giggle", hand: "right", at: 0.3, repeat: 4 }, { g: "look_away", at: 2.2 }] },
  { name: "flustered", label: "Flustered", says: "fans her face, flustered, and looks away", face: "bashful", steps: [{ move: "idle", seconds: 4 }],
    gestures: [{ g: "fan_self", hand: "right", at: 0.3, repeat: 4 }, { g: "look_away", at: 0.5 }] },
  { name: "thinking", label: "Thinking it over", says: "a finger to her chin while she thinks it over", face: "neutral", steps: [{ move: "idle_shift", seconds: 6 }],
    gestures: [{ g: "think", hand: "right", at: 0.3, hold: 3 }, { g: "hand_on_hip", hand: "left", at: 0.5, hold: 3 }] },
  { name: "touched", label: "Touched", says: "lays a hand on her heart, touched, with a tilt of her head", face: "happy", steps: [{ move: "idle", seconds: 4 }],
    gestures: [{ g: "hand_on_heart", hand: "left", at: 0.3, hold: 2.5 }, { g: "head_tilt", at: 0.6 }] },
  { name: "clap_happy", label: "Happy clap", says: "claps her hands, delighted", face: "beaming", steps: [{ move: "idle", seconds: 3 }],
    gestures: [{ g: "clap", at: 0.2, repeat: 4 }, { g: "nod_small", at: 0.3, repeat: 3 }] },
  { name: "shrug", label: "Shrug", says: "a little shrug, palms up", face: "neutral", steps: [{ move: "idle", seconds: 3 }], gestures: [{ g: "shrug", at: 0.3, hold: 0.8 }, { g: "head_tilt", at: 0.4 }] },
  { name: "hooray", label: "Hooray", says: "throws her arms up, delighted, then claps", face: "beaming", steps: [{ move: "idle", seconds: 4 }],
    gestures: [{ g: "arms_up", at: 0.2, hold: 0.8 }, { g: "clap", at: 1.9, repeat: 3 }] },
  { name: "hair_tuck", label: "Tuck her hair", says: "tucks her hair behind her ear and glances away", face: "bashful", steps: [{ move: "stand_B", seconds: 4 }],
    gestures: [{ g: "touch_hair", hand: "right", at: 0.3 }, { g: "look_away", at: 2.2 }] },
  { name: "sway_wave", label: "Sway and wave", says: "sways happily and waves to you", face: "happy", steps: [{ move: "idle", seconds: 4.8 }],
    gestures: [{ g: "sway", at: 0, repeat: 3 }, { g: "wave_small", hand: "right", at: 0.8, repeat: 3 }] },
  { name: "seated_wave", label: "Wave from her seat", says: "waves to you from where she sits", face: "happy", steps: [{ move: "sit_idle", seconds: 4 }],
    gestures: [{ g: "wave_small", hand: "right", at: 0.3, repeat: 3 }] },
  { name: "seated_blush", label: "Blush in her seat", says: "sitting, a hand to her cheek, blushing and looking away", face: "bashful", steps: [{ move: "sit_idle", seconds: 4 }],
    gestures: [{ g: "hand_to_cheek", hand: "right", at: 0.3, hold: 2 }, { g: "look_away", at: 0.8 }] },
  { name: "seated_kiss", label: "Blow a kiss from her seat", says: "sitting, she blows you a kiss", face: "kiss", steps: [{ move: "sit_idle", seconds: 4 }],
    gestures: [{ g: "kiss_hand", hand: "right", at: 0.6 }] },
  { name: "cross_and_tuck", label: "Cross her legs, tuck her hair", says: "seated, she crosses her legs and tucks her hair behind her ear", face: "flirty", steps: [{ move: "cross_legs", seconds: 4.2 }],
    gestures: [{ g: "touch_hair", hand: "left", at: 2.0 }] },
  { name: "curtsy_kiss", label: "Curtsy and a kiss", says: "a little curtsy, then she blows you a kiss", face: "bashful", steps: [{ move: "curtsy" }, { move: "blow_kiss" }] },
  { name: "model_wink", label: "Pose and wink", says: "strikes a pose with a hand behind her head, winks and points at you", face: "flirty", steps: [{ move: "model_A", seconds: 6 }],
    gestures: [{ g: "wink", at: 0.9 }, { g: "point_at_you", hand: "left", at: 2.6 }, { g: "wink", at: 4.4 }] },
];

// ------------------------------------------------------------------ the gallery: drafts, approvals, her library
// Saved on this device: { status: { own_name: "approved"|"rejected" }, own: [{ recipe, made, notes, asked }] }.
// Pre-built moves start as drafts like hers. Only approved moves are "hers" (library()) for the brain to reuse.
const STORE = "juneEnhMoves1";
const PREBUILT_APPROVED = true;     // the person approved all 18 pre-built moves on 14 Dec (a Reject in the gallery still wins)
const GROUP = { draft: "Her new moves (drafts)", approved: "Her own moves (approved)", rejected: "Her new moves (rejected)" };
function store() { try { const v = JSON.parse(root.localStorage.getItem(STORE)); if (v && v.status && v.own) return v; } catch (e) { /* none yet */ } return { status: {}, own: [] }; }
function keep(v) { try { root.localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) { /* private mode: approvals last this visit only */ } }
function upsert(mv) { const i = JM.LIBRARY.findIndex(m => m.name === mv.name); if (i >= 0) JM.LIBRARY.splice(i, 1); JM.add([mv]); }
function register(recipe, meta) {
  const b = build(recipe), mv = b.move, st = root.localStorage ? store() : { status: {} };
  mv.source = meta.source; mv.notes = meta.notes || []; mv.made = meta.made || null; mv.asked = meta.asked || null;
  mv.status = st.status[mv.name] || (meta.source === "pre-built" && PREBUILT_APPROVED ? "approved" : "draft"); mv.approved = mv.status === "approved"; mv.group = GROUP[mv.status];
  upsert(mv); return mv;
}
function loadGallery() {
  for (const r of PREBUILT) register(r, { source: "pre-built", notes: ["Made offline, checked frame by frame and approved by you on 14 Dec."] });
  if (!root.localStorage) return;
  for (const o of store().own) register(o.recipe, { source: "june", notes: o.notes, made: o.made, asked: o.asked });
}
function setStatus(name, status) {
  const st = store(); if (status === "draft") delete st.status[name]; else st.status[name] = status; keep(st);
  const mv = JM.byName[name]; if (mv) { mv.status = status; mv.approved = status === "approved"; mv.group = GROUP[status]; }
}
// a move she made (from invent): saved as a draft; the same name gets a number
function saveOwn(result, asked) {
  const st = store(), r = JSON.parse(JSON.stringify(result.recipe));
  let base = r.name, n = 2; while (JM.byName["own_" + r.name]) r.name = (base + "_" + n++).slice(0, 32);
  const notes = result.changes.length ? result.changes.slice() : ["Passed every check as she made it."];
  st.own.push({ recipe: r, made: Date.now(), notes, asked }); keep(st);
  return register(r, { source: "june", notes, made: Date.now(), asked });
}
function deleteOwn(name) {
  const st = store(); st.own = st.own.filter(o => "own_" + o.recipe.name !== name); delete st.status[name]; keep(st);
  const i = JM.LIBRARY.findIndex(m => m.name === name); if (i >= 0) JM.LIBRARY.splice(i, 1); delete JM.byName[name];
}
// what her brain may pick from: the approved base moves + her approved own moves
function library() { return JM.LIBRARY.filter(m => m.group !== GROUP.draft && m.group !== GROUP.rejected); }
// ask Claude (her brain) for a new move: one call, then invent() builds and checks it here
async function ask(sample, request, opts) {
  const existing = library().map(m => m.name);
  const r = await sample(prompt(request, existing), { modelTier: "default", cache: false });
  const j = parseAnswer(r && r.text);
  if (!j) return { error: "her answer wasn't readable" };
  if (j.existing && JM.byName[j.existing]) return { existing: j.existing };
  const res = invent(j, Object.assign({ px: false }, opts));
  if (res.fallback) return { existing: res.fallback, changes: res.changes };
  return { move: saveOwn(res, String(request).slice(0, 160)), changes: res.changes };
}
if (typeof root.document !== "undefined") loadGallery();

root.JuneCompose = { BASES, GESTURES, FACES, LIMITS, PREBUILT, GROUP, clean, build, check, invent, closest, menu, prompt, parseAnswer, loadGallery, setStatus, saveOwn, deleteOwn, library, ask, store };
})(typeof window !== "undefined" ? window : globalThis);
