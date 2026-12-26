// June (Enhanced) "June's new body" preview screen (Settings) + the Body movement setting.
// Phase 4: plays her base moves (moves.js), solved by the motion solver (motion.js) and baked frame by
// frame with the body springs, a few frames per animation tick so the page stays smooth, then replayed.
// The phase 3 test motions are still listed at the bottom (drawn live).
// The game itself still draws her approved sprites until her clothes (phase 5) exist.
"use strict";
(function () {
const $ = id => document.getElementById(id);
const JB = window.JuneBody, JM = window.JuneMotion;
const K = 3;                                   // screen pixels per art pixel
const DEMO_NAMES = [["stand", "Stand still"], ["breathe", "Breathe (idle)"], ["hop", "Little hop"], ["sway", "Sway (pendulum)"], ["turn", "Turn round"],
  ["turn3q", "Three-quarter turn"], ["wave", "Wave"], ["bend", "Lean toward you"], ["sit", "Sit (seat squish)"], ["hug", "Hug (bust squish)"]];
const FACES = ["neutral", "happy", "beaming", "bashful", "pouty", "anxious", "wink", "flirty", "surprised", "kiss", "sleepy"];
const physLabel = v => v <= 0.05 ? "Off" : v < 0.75 ? "Gentle" : v <= 1.3 ? "Natural" : "Bouncy";
const J = () => window.__june;
const enhS = () => { const S = J() && J().S; if (!S) return { phys: 0.5 }; S.enh = S.enh || {}; if (!S.enh.physV2) { if (S.enh.phys === undefined || S.enh.phys === 1) S.enh.phys = 0.5; S.enh.physV2 = 1; } return S.enh; };

let open = false, raf = 0, last = 0, t = 0, sel = JM ? "m:idle" : "d:breathe", face = "", yaw = 0, bones = false, speed = 1, outfit = "housedress", tier = 3, lgSet = "", lgHose = "", item = "coffee_cup";
const JC = window.JuneClothes, JL = window.JuneLingerie;
let off, offCtx, view, vctx, statusT = 0;
// baked moves, newest last (each holds its frames; a few are kept so switching back is instant)
const cache = []; const CACHE_MAX = 4;
let cur = null;           // { key, comp, baker, solveMs, bakeMs }
let demo = null;          // { key, phys } for the live phase 3 motions

function setup() {
  if (!JB || !$("bodylab")) return;
  off = document.createElement("canvas"); offCtx = off.getContext("2d");
  view = $("blCanvas"); vctx = view.getContext("2d");
  const mv = $("blMove");
  fillMoves();
  mv.value = sel; mv.onchange = () => choose(mv.value);
  setupNew();
  const oc = $("blOutfit");
  if (oc) {
    { const o = document.createElement("option"); o.value = ""; o.textContent = "Just her underwear"; oc.appendChild(o); }
    if (JC) for (const k in JC.OUTFITS) { if (JC.OUTFITS[k].hidden) continue; const o = document.createElement("option"); o.value = k; o.textContent = k === "chemise" ? "Chemise (in the colour of her set)" : JC.OUTFITS[k].label; oc.appendChild(o); }
    oc.value = JC ? outfit : ""; if (!JC) outfit = "";
    oc.onchange = () => { outfit = oc.value; restart(); };
    // round 2: what she has on underneath (a lingerie set or her plain cottons) and stockings
    const sc = $("blSet"), hc = $("blHose");
    if (sc && JL) {
      const add = (el, v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; el.appendChild(o); };
      add(sc, "", "Her plain cottons"); for (const k of JL.ORDER) add(sc, k, JL.SETS[k].name + " set");
      add(hc, "", "None"); for (const k in JL.GARTER) add(hc, k, JL.GARTER[k].label);
      sc.value = lgSet; hc.value = lgHose;
      sc.onchange = () => { lgSet = sc.value; restart(); }; hc.onchange = () => { lgHose = hc.value; restart(); };
    } else { if (sc) sc.parentNode.hidden = true; if (hc) hc.parentNode.hidden = true; }
    const tc = $("blTier");
    if (tc) { tc.value = String(tier); tc.onchange = () => { tier = +tc.value; restart(); }; }
  }
  // phase 7: what she holds in the moves that take an item (hand you something, show you, pick up...)
  const ic = $("blItem"), JP = window.JuneProps;
  if (ic && JP) {
    for (const d of JP.CATALOG) if ((d.uses || []).some(u => /^(hand_over|show_item|hold_item|hold_item_both|pick_up|put_down)$/.test(u))) { const o = document.createElement("option"); o.value = d.id; o.textContent = d.label; ic.appendChild(o); }
    ic.value = item; ic.onchange = () => { item = ic.value; restart(); };
  } else if ($("blItemRow")) $("blItemRow").hidden = true;
  const fc = $("blFace");
  { const o = document.createElement("option"); o.value = ""; o.textContent = "Her own (from the move)"; fc.appendChild(o); }
  FACES.forEach(k => { const o = document.createElement("option"); o.value = k; o.textContent = k[0].toUpperCase() + k.slice(1); fc.appendChild(o); });
  fc.onchange = () => { face = fc.value; restart(); };
  $("blYaw").oninput = () => { yaw = +$("blYaw").value; $("blYawVal").textContent = yaw + "°"; };
  $("blYaw").onchange = () => restart();
  if ($("blSpeed")) $("blSpeed").onchange = () => { speed = +$("blSpeed").value; };
  if ($("blAgain")) $("blAgain").onclick = () => { t = 0; };
  $("blBones").onchange = () => { bones = $("blBones").checked; };
  const bind = id => { $(id).oninput = () => { enhS().phys = +$(id).value; syncPhys(); }; $(id).onchange = () => { J() && J().save && J().save(); if (id === "blPhys") restart(); }; };
  bind("blPhys"); bind("physSet");
  $("openBody").onclick = () => { $("settings").hidden = true; openLab(); };
  $("blClose").onclick = closeLab;
  const ss = $("settings"); new MutationObserver(() => { if (!ss.hidden) syncPhys(); }).observe(ss, { attributes: true });
}
// the Move list: base moves by group, then her new moves (approved, drafts, rejected), then the phase 3 tests
function fillMoves() {
  const mv = $("blMove"); mv.innerHTML = "";
  if (JM) {
    const groups = {};
    for (const m of JM.LIBRARY) (groups[m.group] = groups[m.group] || []).push(m);
    const JCo = window.JuneCompose, own = JCo ? Object.values(JCo.GROUP) : [];
    const order = Object.keys(groups).filter(g => !own.includes(g)).concat(own.filter(g => groups[g]));
    for (const g of order) {
      const og = document.createElement("optgroup"); og.label = g;
      for (const m of groups[g]) { const o = document.createElement("option"); o.value = "m:" + m.name; o.textContent = (m.label || m.name) + (m.source === "june" ? " (hers)" : ""); og.appendChild(o); }
      mv.appendChild(og);
    }
  }
  const og = document.createElement("optgroup"); og.label = "Body tests (phase 3)";
  DEMO_NAMES.forEach(([k, n]) => { const o = document.createElement("option"); o.value = "d:" + k; o.textContent = n; og.appendChild(o); });
  mv.appendChild(og);
  mv.value = sel;
}
// phase 6: approve / reject drafts, ask her for a new move
function setupNew() {
  const JCo = window.JuneCompose;
  if (!JCo || !$("blNew")) { if ($("blNew")) $("blNew").hidden = true; return; }
  const setSt = st => { const name = sel.slice(2); JCo.setStatus(name, st); fillMoves(); syncNew(); };
  $("blApprove").onclick = () => setSt("approved");
  $("blReject").onclick = () => setSt("rejected");
  $("blDelete").onclick = () => { const name = sel.slice(2); JCo.deleteOwn(name); sel = "m:idle"; fillMoves(); syncNew(); restart(); };
  $("blAsk").onclick = askHer;
  $("blAskIn").onkeydown = e => { if (e.key === "Enter") askHer(); };
}
function syncNew() {
  const JCo = window.JuneCompose; if (!JCo || !$("blNew")) return;
  const m = sel.startsWith("m:") && JM.byName[sel.slice(2)], mine = m && m.recipe;
  $("blDraftRow").hidden = !mine;
  if (!mine) { $("blDraftNotes").textContent = ""; return; }
  const st = m.status || "draft";
  $("blDraftState").textContent = st === "approved" ? "Approved" : st === "rejected" ? "Rejected" : "Draft";
  $("blApprove").disabled = st === "approved"; $("blReject").disabled = st === "rejected"; $("blDelete").hidden = m.source !== "june";
  const r = m.recipe, parts = r.steps.map(x => (JM.byName[x.move] || {}).label || x.move).join(", then ");
  const g = (r.gestures || []).map(x => (JCo.GESTURES[x.g] || {}).label + (x.hand && JCo.GESTURES[x.g].hands === 1 ? " (" + x.hand + " hand)" : "")).join(", ");
  $("blDraftNotes").textContent = `${m.source === "june" ? "She made this" + (m.asked ? ` when you asked for "${m.asked}"` : "") : "Pre-built"}. Built from: ${parts}${g ? "; gestures: " + g : ""}. ${(m.notes || []).join(" ")}`;
}
let sampleFn = null, asking = false;
async function askHer() {
  const JCo = window.JuneCompose, q = $("blAskIn").value.trim(); if (!q || asking) return;
  const st = t => { $("blAskStatus").textContent = t; };
  if (!sampleFn) { try { sampleFn = window.claude ? await window.claude.use("sample") : null; } catch (e) { sampleFn = null; } }
  if (!sampleFn) { st("Asking her only works inside the Claude app or claude.ai."); return; }
  asking = true; $("blAsk").disabled = true; st("She's thinking up a move…");
  let res;
  try {
    await new Promise(r => setTimeout(r, 30));
    res = await JCo.ask(sampleFn, q, { outfit: outfit || null });
  } catch (e) { res = { error: e && e.code === "rate_limited" ? "too many asks just now, try again in a minute" : "she couldn't be reached" }; }
  asking = false; $("blAsk").disabled = false;
  if (res.error) { st("That didn't work: " + res.error + "."); return; }
  if (res.existing) { st(`She chose a move she already has: ${JM.byName[res.existing].label}.${res.changes ? " (" + res.changes.join("; ") + ")" : ""}`); sel = "m:" + res.existing; fillMoves(); restart(); return; }
  st(`She made "${res.move.label}". It's a draft: watch it, then approve or reject it.${res.changes.length ? " Changes the checks made: " + res.changes.join("; ") + "." : ""}`);
  $("blAskIn").value = ""; sel = "m:" + res.move.name; fillMoves(); restart();
}
function syncPhys() {
  const v = enhS().phys;
  for (const id of ["blPhys", "physSet"]) if ($(id)) $(id).value = v;
  for (const id of ["blPhysVal", "physSetVal"]) if ($(id)) $(id).textContent = physLabel(v);
}
function choose(v) { sel = v; restart(); }
function restart() {
  if (!open) return;
  syncNew();
  t = 0; cur = null; demo = null;
  if (sel.startsWith("d:")) { demo = { key: sel.slice(2), phys: new JB.Physics() }; demo.phys.reset(demoPose(0)); setSize({ w: 110, h: 180, ox: 13, oy: 12 }); statusT = 0; return; }
  const name = sel.slice(2), mv0 = JM.byName[name], usesItem = !!(mv0 && mv0.props && mv0.props.some(p => p.id === "$item"));
  if ($("blItemRow")) $("blItemRow").style.opacity = usesItem ? 1 : 0.45;
  const key = [name, face, yaw, enhS().phys, outfit, tier, lgSet, lgHose, usesItem ? item : ""].join("|");
  const hit = cache.find(c => c.key === key);
  if (hit) { cache.splice(cache.indexOf(hit), 1); cache.push(hit); cur = hit; setSize(hit.baker.size); statusT = 0; return; }
  status("Getting her ready…");
  // working a move out takes a moment (up to a second or two on a phone): let the message show first
  setTimeout(() => {
    if (!open || sel !== "m:" + name) return;
    const t0 = performance.now();
    let comp; try { comp = JM.compile(JM.byName[name], { outfit: outfit || null, item }); } catch (e) { status("This move couldn't be worked out: " + e.message); return; }
    const solveMs = performance.now() - t0;
    const baker = new JM.Baker(comp, { strength: enhS().phys, yaw, face: face || null, outfit: outfit || null, tier, lingerie: { set: lgSet || null, hose: lgHose || null }, item });
    cur = { key, comp, baker, solveMs, bakeMs: 0 };
    cache.push(cur); while (cache.length > CACHE_MAX) cache.shift();
    setSize(baker.size);
  }, 40);
}
function setSize(sz) {
  off.width = sz.w; off.height = sz.h;
  if (view.width !== sz.w * K || view.height !== sz.h * K) { view.width = sz.w * K; view.height = sz.h * K; vctx = view.getContext("2d"); }
  vctx.imageSmoothingEnabled = false;
}
function demoPose(tt) {
  const D = JB.DEMOS[demo.key], p = D.fn(D.loop ? tt % D.len : Math.min(tt, D.len));
  if (yaw && demo.key !== "turn" && demo.key !== "turn3q") { p.root = Object.assign({}, p.root || {}); p.root.yaw = (p.root.yaw || 0) + yaw; }
  return p;
}
function openLab() {
  open = true; $("bodylab").hidden = false; syncPhys();
  last = performance.now(); restart();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function closeLab() { open = false; cancelAnimationFrame(raf); $("bodylab").hidden = true; }
function status(s) { $("blStatus").textContent = s; statusT = performance.now() + 1e9; }

// stand-in room: floor line and plain blocks for the seat / bed / counter (the real room art is the game's)
// (phase 7: the blocks turn with her when the Turn slider is used, round the same upright line she turns about; the
// stove's stand-in pot is left out when she has a real saucepan)
function backdrop(sz, room, pv) {
  vctx.fillStyle = "#e6decf"; vctx.fillRect(0, 0, view.width, view.height);
  const fy = Math.round((JM ? JM.FLOOR : 153.2) + sz.oy) + 1;
  vctx.fillStyle = "#cfc3ad"; vctx.fillRect(0, fy * K, view.width, K);
  if (!JM) return;
  vctx.fillStyle = "#c4ced6";
  const yw = cur && cur.baker ? cur.baker.yaw || 0 : 0, R = yw && JB ? JB.fk({ root: { yaw: yw } }).root : null, px = pv ? pv[0] : JB.CX, pz = pv ? pv[1] : 0;
  const pan = cur && cur.comp && cur.comp.move && (cur.comp.move.props || []).some(p => p.id === "saucepan");
  for (const nm of room || []) (JM.WORLD.boxes[nm] || []).forEach((b0, bi) => {
    if (pan && nm === "stove" && bi === 1) return;
    let b = b0;
    if (R) { const xs = []; for (const x of [b0[0], b0[1]]) for (const z of [b0[4], b0[5]]) xs.push(px + R[0] * (x - px) + R[2] * (z - pz)); b = [Math.min(...xs), Math.max(...xs), b0[2], b0[3]]; }
    const x0 = Math.max(0, b[0] + sz.ox), x1 = Math.min(sz.w, b[1] + sz.ox + 1), y0 = b[2] + sz.oy, y1 = Math.min(fy, b[3] + sz.oy + 1);
    if (x1 > x0 && y1 > y0) vctx.fillRect(x0 * K, y0 * K, (x1 - x0) * K, (y1 - y0) * K);
  });
}
function frame(now) {
  if (!open) return;
  const dt = Math.min(0.06, (now - last) / 1000); last = now;
  if (demo) drawDemo(dt, now);
  else if (cur) drawMove(dt, now);
  raf = requestAnimationFrame(frame);
}
function drawMove(dt, now) {
  const { comp, baker } = cur;
  if (!baker.done) {
    const t0 = performance.now(); baker.step(12); cur.bakeMs += performance.now() - t0;
    const n = baker.frames.length, all = comp.frames.length;
    show(baker.frames[n - 1].rgba, baker.size, comp.room, n - 1);
    $("blStatus").textContent = `Getting her ready… ${Math.round(100 * n / all)}% (each move is drawn once, then it plays smoothly)`;
    if (baker.done) statusT = 0;
    return;
  }
  t += dt * speed;
  const len = comp.len, hold = comp.loop ? 0 : 1.0;       // a one-off move holds its last frame for a second, then plays again
  let tt = comp.loop ? t % len : t;
  if (!comp.loop && tt > len + hold) { t = 0; tt = 0; }
  const i = Math.min(comp.frames.length - 1, Math.floor(Math.min(tt, len) * comp.fps));
  show(baker.frames[i].rgba, baker.size, comp.room, i);
  if (now - statusT > 600) {
    statusT = now;
    const c = baker.checks, avg = baker.frames.reduce((a, f) => a + f.ms, 0) / baker.frames.length;
    $("blStatus").textContent = `${cap(comp.says)}. ${comp.report.ok ? "Every check passed" : "Checks: " + comp.report.text} ` +
      `(no limbs through each other, balance, feet on the floor, face in view). Underwear check ${c.underwear ? "fixed " + c.underwear + " px" : "OK"}, no-nipple check ${c.nipple ? "fixed " + c.nipple + " px" : "OK"}. ` +
      `${comp.frames.length} frames, worked out in ${(cur.solveMs / 1000).toFixed(1)} s, drawn in ${(cur.bakeMs / 1000).toFixed(1)} s (${avg.toFixed(0)} ms a frame).`;
  }
}
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
function show(rgba, sz, room, i) {
  offCtx.putImageData(new ImageData(rgba, sz.w, sz.h), 0, 0);
  let pv = null;
  if (cur && cur.baker && cur.baker.yaw) { const Mr = JB.fk(cur.baker.pose(i)).root, q = JB.mapp(Mr, JB.CX, 0, 0); pv = [q[0], q[2]]; }
  backdrop(sz, room, pv);
  vctx.drawImage(off, 0, 0, sz.w * K, sz.h * K);
  if (bones && cur && cur.comp) drawBones(JB.fk(cur.baker.pose(i)), sz);
}
function drawDemo(dt, now) {
  t += dt * speed;
  const D = JB.DEMOS[demo.key], tt = D.loop ? t % D.len : Math.min(t, D.len), p = demoPose(t), sz = { w: 110, h: 180, ox: 13, oy: 12 };
  demo.phys.step(dt * speed, p, enhS().phys, D.contacts ? D.contacts(tt) : []);
  const r = JB.render(p, Object.assign({ phys: demo.phys, face: face || "neutral" }, sz));
  offCtx.putImageData(new ImageData(r.rgba, sz.w, sz.h), 0, 0);
  backdrop(sz, []);
  vctx.drawImage(off, 0, 0, sz.w * K, sz.h * K);
  if (bones) drawBones(r.info.M, sz);
  if (now - statusT > 400) {
    statusT = now;
    const c = r.checks, col = JB.collisions(p);
    $("blStatus").textContent = `Phase 3 test motion, drawn live in ${r.info.ms.toFixed(0)} ms. Underwear check ${c.underwear ? "fixed " + c.underwear + " px" : "OK"}, no-nipple check ${c.nipple ? "fixed " + c.nipple + " px" : "OK"}. ` +
      `${col.length ? "Overlaps: " + col.map(o => o.a + "/" + o.b).join(", ") + "." : "No limbs overlapping."}`;
  }
}
function drawBones(M, sz) {
  vctx.lineWidth = 2; vctx.strokeStyle = "rgba(20,120,120,0.85)"; vctx.fillStyle = "#d6486e";
  for (const [name, parent, pv] of JB.BONES) {
    if (!parent || parent === "root") continue;
    const P = JB.BONE[parent].pivot, a = mp(M[parent], P), b = mp(M[name], pv);
    vctx.beginPath(); vctx.moveTo((a[0] + sz.ox) * K, (a[1] + sz.oy) * K); vctx.lineTo((b[0] + sz.ox) * K, (b[1] + sz.oy) * K); vctx.stroke();
  }
  for (const [name, , pv] of JB.BONES) { const b = mp(M[name], pv); vctx.fillRect((b[0] + sz.ox) * K - 2, (b[1] + sz.oy) * K - 2, 4, 4); }
}
const mp = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3], M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7]];

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup); else setup();
window.__bodylab = {
  open: openLab, close: closeLab,
  set: o => { if (o.lingerie) { lgSet = o.lingerie.set || ""; lgHose = o.lingerie.hose || ""; if ($("blSet")) $("blSet").value = lgSet; if ($("blHose")) $("blHose").value = lgHose; } if (o.tier !== undefined) { tier = o.tier; if ($("blTier")) $("blTier").value = String(tier); } if (o.outfit !== undefined) { outfit = o.outfit; if ($("blOutfit")) $("blOutfit").value = outfit; } if (o.face !== undefined) face = o.face; if (o.yaw !== undefined) yaw = o.yaw; if (o.bones !== undefined) bones = o.bones; if (o.speed) speed = o.speed;
    if (o.move) { sel = o.move.includes(":") ? o.move : (JM && JM.byName[o.move] ? "m:" : "d:") + o.move; $("blMove").value = sel; } restart(); },
  get t() { return t; },
  get state() { return cur ? { move: cur.comp.name, done: cur.baker.done, baked: cur.baker.frames.length, frames: cur.comp.frames.length, ok: cur.comp.report.ok, text: cur.comp.report.text, checks: cur.baker.checks, solveMs: cur.solveMs, bakeMs: cur.bakeMs } : demo ? { demo: demo.key } : null; },
};
})();
