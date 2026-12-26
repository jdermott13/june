// June (Enhanced): the radio and the sounds of the house (22 Dec). Everything is made in code, no sound files.
//   JuneAudio.set({ on, music, fx })   the person's settings (off by default)
//   JuneAudio.radio(null | { station, song, key }, where)   what's playing; where: { gain, cut } = how it sounds from this room
//   JuneAudio.loops({ name: gain })   steady sounds wanted right now (everything else fades out)
//   JuneAudio.sfx(name, gain)   one sound
// Nothing runs until the first tap after sound is switched on (phones insist), and it sleeps while the game is hidden.
"use strict";
window.JuneAudio = (() => {
const cfg = { on: false, music: 0.7, fx: 0.7 };
let ac = null, master, musicBus, fxBus, tone, room, waves = null, noiseBuf = null;
const SR = 22050;

// ---------------------------------------------------------------- notes and chords
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const acc = s => s === "#" ? 1 : s === "b" ? -1 : 0;
function midi(n) { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw new Error("bad note " + n); return 12 * (+m[3] + 1) + SEMI[m[1]] + acc(m[2]); }
const QUAL = { "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim: [0, 3, 6, 9] };
function chord(c) { const m = /^([A-G])([#b]?)(.*)$/.exec(c), q = m && QUAL[m[3]]; if (!q) throw new Error("bad chord " + c); return { root: (SEMI[m[1]] + acc(m[2]) + 12) % 12, iv: q }; }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------- a tune -> a list of notes in time
function compile(song) {
  const spb = 60 / song.bpm, M = song.meter, ev = [], F = song.feel, swing = { swing: 0.64, boogie: 0.64, ballad12: 0.667, foxtrot: 0.58 }[F] || 0.5;
  const warp = b => { const i = Math.floor(b + 1e-6), f = b - i; return i + (f < 0.5 ? f * 2 * swing : swing + (f - 0.5) * 2 * (1 - swing)); };
  const at = b => 0.15 + warp(b) * spb;
  const add = (b, inst, m, beats, v) => ev.push({ t: at(b), inst, m, d: Math.max(0.05, at(b + beats) - at(b)), v });
  const sect = {};
  for (const k of ["A", "B"]) if (song[k]) {
    const chs = song[k].ch.split("|").map(x => x.trim().split(/\s+/).map(chord));
    const mel = song[k].mel.split("|").map((x, i) => { let b = 0; const out = [];
      for (const tok of x.trim().split(/\s+/)) { const [n, l] = tok.split("/"), d = l ? +l : 1; if (n !== "-") out.push({ b, d, m: midi(n) }); b += d; }
      if (Math.abs(b - M) > 1e-6) throw new Error(`${song.title} ${k} bar ${i + 1}: ${b} beats, not ${M}`); return out; });
    if (chs.length !== mel.length) throw new Error(`${song.title} ${k}: ${chs.length} chord bars, ${mel.length} tune bars`);
    sect[k] = { chs, mel };
  }
  let voicing = [55, 59, 62];
  const voice = c => {            // the nearest way to play this chord from the last one, between F3 and A4
    const notes = c.iv.length > 3 ? [c.iv[1], c.iv[3], c.iv[2]] : c.iv;
    voicing = notes.map((iv, i) => { const pc = (c.root + iv) % 12, near = voicing[i]; let best = 99; for (let m = 53; m <= 69; m++) if (m % 12 === pc && Math.abs(m - near) < Math.abs(best - near)) best = m; return best; });
    return voicing = [...new Set(voicing)].sort((a, b) => a - b).concat(voicing).slice(0, 3);
  };
  const low = pc => { let m = 28 + ((pc - 28 % 12) + 12) % 12; return m < 31 ? m + 12 : m; };       // bass notes G1..F#2, up an octave when too low for a radio
  function bar(b0, chs, next, n) {
    const per = M / chs.length;
    const cAt = b => chs[Math.min(chs.length - 1, Math.floor(b / per))];
    const V = {}; chs.forEach((c, i) => V[i] = voice(c));
    const vAt = b => V[Math.min(chs.length - 1, Math.floor(b / per))];
    const strum = (b, d, v, inst) => vAt(b).forEach((m, i) => { ev.push({ t: at(b0 + b) + i * (inst === "gtr" ? 0.012 : 0.004), inst, m, d: d * spb, v }); });
    const bass = (b, m, d, v = 0.8) => add(b0 + b, "bass", m, d, v), dr = (b, k, v) => add(b0 + b, k, 0, 0.2, v);
    const R = b => low(cAt(b).root), Fi = b => { const c = cAt(b), r = low(c.root), f = r + (c.iv[2] || 7); return f > 45 ? f - 12 : f; };
    if (F === "ballad12") {
      for (let b = 0; b < 4; b++) { for (const f of [0, 1 / 3, 2 / 3]) vAt(b).forEach(m => ev.push({ t: 0.15 + (b0 + b + f) * spb, inst: "piano", m: m + 12, d: spb * 0.3, v: f ? 0.2 : 0.3 })); if (b % 2) dr(b, "snare", 0.5); dr(b, "hat", 0.25); }
      chs.forEach((c, i) => { bass(i * per, low(c.root), per * 0.7); bass(i * per + per - 0.5, Fi(i * per), 0.4, 0.6); });
    } else if (F === "foxtrot") {
      bass(0, R(0), 1.6); bass(2, chs.length > 1 ? R(2) : Fi(2), 1.6);
      for (let b = 0; b < 4; b++) { strum(b, 0.35 * 1, b % 2 ? 0.26 : 0.16, "gtr"); dr(b, "brush", b % 2 ? 0.5 : 0.28); }
      chs.forEach((c, i) => V[i].forEach(m => add(b0 + i * per, "pad", m, per * 0.98, 0.3)));
    } else if (F === "waltz") {
      bass(0, n % 2 ? Fi(0) : R(0), 0.9); strum(1, 0.5, 0.28, "gtr"); strum(2, 0.5, 0.24, "gtr"); dr(1, "brush", 0.3); dr(2, "brush", 0.3);
      chs.forEach((c, i) => V[i].forEach(m => add(b0 + i * per, "pad", m, per * 0.98, 0.22)));
    } else if (F === "swing") {
      const nr = low(next.root);
      if (chs.length > 1) { bass(0, R(0), 0.9); bass(1, Fi(0), 0.9); bass(2, R(2), 0.9); bass(3, nr + (Math.abs(nr + 1 - R(2)) < Math.abs(nr - 1 - R(2)) ? 1 : -1), 0.9); }
      else { const r = R(0), c = cAt(0); bass(0, r, 0.9); bass(1, r + c.iv[1], 0.9); bass(2, r + 7, 0.9); bass(3, nr === r ? r + 9 : nr + (nr > r ? -1 : 1), 0.9); }
      for (let b = 0; b < 4; b++) { strum(b, 0.22, b % 2 ? 0.26 : 0.2, "gtr"); dr(b, "ride", b % 2 ? 0.4 : 0.3); if (b % 2) { dr(b + 0.5, "ride", 0.24); dr(b, "hat", 0.5); } }
      if (n % 4 === 3) { dr(3, "snare", 0.35); dr(3.5, "snare", 0.45); }
    } else if (F === "boogie") {
      const r = R(0), pat = [0, 4, 7, 9, 10, 9, 7, 4]; pat.forEach((iv, i) => bass(i / 2, r + iv, 0.42, i % 2 ? 0.55 : 0.8));
      for (const b of [1, 3]) { strum(b, 0.3, 0.42, "piano"); dr(b, "snare", 0.6); } strum(1.5, 0.2, 0.25, "piano"); for (let b = 0; b < 4; b++) { dr(b, "ride", 0.3); dr(b + 0.5, "ride", 0.18); } dr(0, "kick", 0.7); dr(2, "kick", 0.6);
    } else if (F === "chacha") {
      const r = R(0); bass(0, r, 1.3); bass(1.5, Fi(0), 0.45); bass(3, r, 0.8, 0.7);
      for (const b of [0.5, 1.5, 2, 2.5]) strum(b, 0.25, 0.3, "piano");
      for (const [b, v] of [[0, 0.5], [1, 0.35], [2, 0.5], [3, 0.35]]) dr(b, "guiro", v); for (const b of [1, 1.5, 3, 3.5]) dr(b, "shake", 0.4);
      dr(2, "block", 0.4); dr(3, "conga", 0.6); dr(3.5, "conga", 0.6); dr(1, "conga", 0.35);
    } else if (F === "country") {
      bass(0, R(0), 0.9); bass(2, chs.length > 1 ? R(2) : Fi(2), 0.9);
      for (const b of [1, 3]) { strum(b, 0.35, 0.34, "gtr"); strum(b + 0.5, 0.2, 0.16, "gtr"); dr(b, "brush", 0.45); }
    } else {          // carol: a warm bed of strings, a bass note and a harp-like roll
      bass(0, R(0), per * 0.95, 0.5); if (M === 4) bass(2, R(2), 1.8, 0.45);
      chs.forEach((c, i) => V[i].forEach((m, k) => { add(b0 + i * per, "pad", m, per, 0.42); add(b0 + i * per + k * 0.5, "cel", m + 12, 1, 0.12); }));
    }
    if (song.bells) for (let b = 0; b < M; b++) { dr(b, "sleigh", b ? 0.26 : 0.36); dr(b + 0.5, "sleigh", 0.13); }
  }
  let b0 = 0, n = 0;
  // two bars of the band before the tune comes in
  const fst = sect[song.form[0][0]], V7 = { root: (fst.chs[fst.chs.length - 1][0].root + 7) % 12, iv: QUAL[7] }, home = fst.chs[fst.chs.length - 1][0];
  bar(b0, [home], V7, n++); b0 += M; bar(b0, [V7], home, n++); b0 += M;
  song.form.forEach((f, fi) => {
    const [k, l] = f.split(":"), plus = l.endsWith("+"), lead = l.replace("+", ""), Q = sect[k];
    Q.mel.forEach((notes, i) => {
      const nx = Q.chs[i + 1] || (song.form[fi + 1] ? sect[song.form[fi + 1][0]].chs[0] : [home]);
      bar(b0, Q.chs[i], nx[0], n++);
      for (const o of notes) {
        const up = ["cel", "vibes"].includes(lead) ? 12 : 0;
        add(b0 + o.b, lead, o.m + up, o.d * 0.96, 0.9);
        if (plus && o.d >= 0.5) {          // a second voice on the chord note just under the tune
          const c = Q.chs[i][Math.min(Q.chs[i].length - 1, Math.floor(o.b / (M / Q.chs[i].length)))];
          let h = o.m - 3; while (!c.iv.some(iv => (c.root + iv) % 12 === h % 12)) h--;
          add(b0 + o.b, lead === "strings" ? "clar" : "strings", h, o.d * 0.96, 0.5);
        }
      }
      b0 += M;
    });
  });
  voice(home).forEach((m, i) => { ev.push({ t: at(b0) + i * 0.05, inst: "pad", m, d: 2.4, v: 0.4 }); ev.push({ t: at(b0) + i * 0.06, inst: "gtr", m: m + 12, d: 2, v: 0.35 }); });
  ev.push({ t: at(b0), inst: "bass", m: low(home.root), d: 2, v: 0.8 });
  ev.sort((a, b) => a.t - b.t);
  return { ev, len: at(b0) + 4.2 };       // a breath before the next one
}

// ---------------------------------------------------------------- the band
const HARM = { clar: [1, 0.03, 0.55, 0.03, 0.3, 0.03, 0.16, 0.02, 0.07], sax: [1, 0.75, 0.5, 0.42, 0.25, 0.16, 0.1, 0.06], mute: [0.45, 0.7, 1, 0.85, 0.55, 0.42, 0.3, 0.2, 0.14, 0.1],
  strings: [1, 0.55, 0.38, 0.28, 0.2, 0.15, 0.11, 0.08, 0.06], pluck: [1, 0.6, 0.35, 0.28, 0.14, 0.1, 0.05], piano: [1, 0.5, 0.26, 0.16, 0.12, 0.05, 0.03], bass: [1, 0.55, 0.22, 0.1, 0.05] };
function band(ctx, out) {           // everything one tune needs in this audio context
  const W = {}; for (const [k, h] of Object.entries(HARM)) { const re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach((x, i) => im[i + 1] = x); W[k] = ctx.createPeriodicWave(re, im); }
  const nb = noise(ctx);
  const lfo = (f, g) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f; a.gain.value = g; o.connect(a); o.start(); return { o, a }; };
  const vib = lfo(5.4, 9), trem = lfo(5.2, 0.35), vtrem = lfo(4.2, 0.25);
  function osc(type, f, t, d, env, v, o = {}) {
    const s = ctx.createOscillator(), g = ctx.createGain();
    if (W[type]) s.setPeriodicWave(W[type]); else s.type = type;
    s.frequency.value = f; if (o.det) s.detune.value = o.det;
    if (o.vib) vib.a.connect(s.detune);
    const p = g.gain; p.setValueAtTime(0, t);
    let end;
    if (env === "hit") { p.linearRampToValueAtTime(v, t + 0.004); p.setTargetAtTime(0, t + 0.004, o.dec || 0.25); end = t + Math.max(d, 0.05) + 0.1; if (!o.ring) p.setTargetAtTime(0, t + d, 0.05); else end = t + (o.dec || 0.25) * 6; }
    else { const a = Math.min(o.a || 0.04, d * 0.5); p.linearRampToValueAtTime(v, t + a); p.linearRampToValueAtTime(v * 0.8, t + Math.max(a + 0.01, d * 0.8)); p.setTargetAtTime(0, t + d, o.r || 0.05); end = t + d + (o.r || 0.05) * 6; }
    let last = s;
    if (o.lp) { const q = ctx.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = o.lp; s.connect(q); last = q; }
    last.connect(g);
    if (o.trem) { const m = ctx.createGain(); m.gain.value = 0.7; o.trem.a.connect(m.gain); g.connect(m); m.connect(out); s.onended = () => { try { o.trem.a.disconnect(m.gain); } catch (e) {} m.disconnect(); }; }
    else { g.connect(out); s.onended = () => g.disconnect(); }
    s.start(t); s.stop(end);
  }
  function hiss(t, d, type, f, q, v, dec) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003 + d, dec);
    s.connect(b); b.connect(g); g.connect(out); s.onended = () => g.disconnect(); s.start(t, Math.random() * 1.5); s.stop(t + d + dec * 7);
  }
  const I = {
    clar: (t, m, d, v) => osc("clar", hz(m), t, d, "blow", v * 0.16, { vib: 1, a: 0.035, lp: 3200 }),
    sax: (t, m, d, v) => osc("sax", hz(m - 12), t, d, "blow", v * 0.17, { vib: 1, a: 0.05, lp: 2200 }),
    mute: (t, m, d, v) => osc("mute", hz(m), t, d, "blow", v * 0.085, { vib: 1, a: 0.02, lp: 4200 }),
    strings: (t, m, d, v) => { for (const k of [-7, 6]) osc("strings", hz(m), t, d, "blow", v * 0.075, { det: k, vib: 1, a: 0.12, r: 0.12, lp: 3000 }); },
    pad: (t, m, d, v) => osc("strings", hz(m), t, d, "blow", v * 0.085, { a: 0.18, r: 0.16, lp: 1500 }),
    vibes: (t, m, d, v) => { osc("sine", hz(m), t, d, "hit", v * 0.2, { dec: 0.7, ring: 1, trem: vtrem }); osc("sine", hz(m) * 4, t, d, "hit", v * 0.04, { dec: 0.1, ring: 1 }); },
    cel: (t, m, d, v) => { osc("sine", hz(m), t, d, "hit", v * 0.2, { dec: 0.4, ring: 1 }); osc("sine", hz(m) * 3, t, d, "hit", v * 0.05, { dec: 0.12, ring: 1 }); },
    tgtr: (t, m, d, v) => osc("pluck", hz(m), t, d + 0.15, "hit", v * 0.26, { dec: 0.9, trem, lp: 2400 }),
    gtr: (t, m, d, v) => osc("pluck", hz(m), t, d + 0.05, "hit", v * 0.22, { dec: 0.35, lp: 2800 }),
    piano: (t, m, d, v) => { osc("piano", hz(m), t, d + 0.05, "hit", v * 0.17, { dec: 0.45 }); osc("piano", hz(m), t, d + 0.05, "hit", v * 0.08, { dec: 0.2, det: 5 }); },
    bass: (t, m, d, v) => osc("bass", hz(m), t, d, "hit", v * 0.27, { dec: 0.5, lp: 1100 }),
    kick: (t, m, d, v) => osc("sine", 72, t, 0.12, "hit", v * 0.3, { dec: 0.06 }),
    snare: (t, m, d, v) => hiss(t, 0.02, "bandpass", 1800, 0.6, v * 0.14, 0.05),
    brush: (t, m, d, v) => hiss(t, 0.06, "bandpass", 2600, 0.5, v * 0.08, 0.06),
    hat: (t, m, d, v) => hiss(t, 0.005, "highpass", 5200, 0.7, v * 0.09, 0.03),
    ride: (t, m, d, v) => hiss(t, 0.01, "bandpass", 5200, 1.4, v * 0.1, 0.09),
    shake: (t, m, d, v) => hiss(t, 0.03, "highpass", 4200, 0.7, v * 0.08, 0.02),
    guiro: (t, m, d, v) => { for (let i = 0; i < 6; i++) hiss(t + i * 0.022, 0.004, "bandpass", 3000, 2, v * 0.1, 0.006); },
    sleigh: (t, m, d, v) => { for (const f of [3150, 3720, 4400]) osc("sine", f, t, 0.1, "hit", v * 0.028, { dec: 0.06 }); hiss(t, 0.02, "highpass", 4500, 0.7, v * 0.05, 0.04); },
    block: (t, m, d, v) => osc("triangle", 980, t, 0.05, "hit", v * 0.12, { dec: 0.03 }),
    conga: (t, m, d, v) => osc("sine", 210, t, 0.14, "hit", v * 0.22, { dec: 0.07 }),
  };
  return { play: (e, t0) => I[e.inst](t0 + e.t, e.m, e.d, e.v), insts: I, stop: () => { for (const l of [vib, trem, vtrem]) try { l.o.stop(); } catch (e) {} } };
}
// the set itself: a small speaker, a little warmth, and only the middle of the sound
function radioTone(ctx, out) {
  const inp = ctx.createGain(), hp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), lim = ctx.createDynamicsCompressor();
  hp.type = "highpass"; hp.frequency.value = 160; hp.Q.value = 0.6; pk.type = "peaking"; pk.frequency.value = 1100; pk.gain.value = 3; pk.Q.value = 0.7; lp.type = "lowpass"; lp.frequency.value = 4300; lp.Q.value = 0.6;
  const c = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(1.5 * x) / Math.tanh(1.5); } sh.curve = c;
  lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = 0.006; lim.release.value = 0.2;
  inp.gain.value = 1.25; inp.connect(hp); hp.connect(sh); sh.connect(pk); pk.connect(lp); lp.connect(lim); lim.connect(out);
  return { inp, wide: w => { hp.frequency.value = w ? 70 : 160; lp.frequency.value = w ? 8500 : 4300; pk.gain.value = w ? 0.5 : 3; } };          // wide: a live band or the hi-fi
}

// ---------------------------------------------------------------- house sounds: short pieces of sound worked out once
function noise(ctx) { if (noiseBuf && noiseBuf.ctx === ctx) return noiseBuf.b; const b = ctx.createBuffer(1, SR * 2, SR), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseBuf = { ctx, b }; return b; }
const rnd = (a, b) => a + Math.random() * (b - a);
const buf = s => new Float32Array(Math.round(s * SR));
function addTone(d, t, f, dur, v, dec, f2 = f, h = 0) { const n = Math.min(d.length, Math.round((t + dur) * SR)); let ph = 0; for (let i = Math.max(0, Math.round(t * SR)); i < n; i++) { const k = i / SR - t; ph += 2 * Math.PI * (f + (f2 - f) * k / dur) / SR; d[i] += (Math.sin(ph) + h * Math.sin(ph * 2)) * v * Math.min(1, k / 0.002) * Math.exp(-k / dec) * Math.min(1, (dur - k) / 0.004); } }
// noise between two pitches (two one-pole filters), shaped by env(seconds since t)
function addNoise(d, t, dur, lo, hi, v, env) { const a = 1 - Math.exp(-2 * Math.PI * hi / SR), b = 1 - Math.exp(-2 * Math.PI * lo / SR), n = Math.min(d.length, Math.round((t + dur) * SR)); let l = 0, l2 = 0, h = 0;
  for (let i = Math.max(0, Math.round(t * SR)); i < n; i++) { const k = i / SR - t; l += a * (Math.random() * 2 - 1 - l); l2 += a * (l - l2); h += b * (l2 - h); d[i] += (l2 - h) * v * env(k); } }
const click = (dec, dur) => k => Math.min(1, k / 0.001) * Math.exp(-k / dec) * (dur && k > dur ? 0 : 1);
const swell = dur => k => Math.sin(Math.PI * Math.min(1, k / dur)) ** 2;
function loopable(d, x = 0.25) { const n = Math.round(x * SR), out = d.slice(0, d.length - n); for (let i = 0; i < n; i++) { const k = i / n; out[i] = d[i] * Math.sqrt(k) + d[d.length - n + i] * Math.sqrt(1 - k); } return out; }      // no click where it starts over
const SFX = {
  // her steps: heels on tile, on boards, on grass; soft slippers
  step_tile: () => { const d = buf(0.16); addNoise(d, 0, 0.05, 900, 5000, 0.9, click(0.006)); addTone(d, 0, 1150, 0.05, 0.16, 0.008); addTone(d, 0, 190, 0.12, 0.2, 0.025); addNoise(d, 0.055, 0.05, 700, 3500, 0.35, click(0.008)); return d; },
  step_wood: () => { const d = buf(0.2); addTone(d, 0, 170, 0.16, 0.42, 0.03, 120); addTone(d, 0, 410, 0.06, 0.14, 0.012); addNoise(d, 0, 0.05, 400, 2600, 0.6, click(0.008)); addNoise(d, 0.06, 0.05, 300, 1800, 0.25, click(0.01)); return d; },
  step_soft: () => { const d = buf(0.2); addNoise(d, 0, 0.18, 120, 900, 0.8, swell(0.14)); addTone(d, 0, 95, 0.12, 0.2, 0.03); return d; },
  step_snow: () => { const d = buf(0.3); for (let i = 0; i < 16; i++) addNoise(d, i * 0.013 + rnd(0, 0.006), 0.03, 500, 2600, rnd(0.25, 0.6), click(0.008)); addNoise(d, 0, 0.22, 150, 700, 0.3, swell(0.18)); return d; },
  thunder: () => { const d = buf(4.6), o = rnd(0, 6); addNoise(d, 0, 4.5, 30, 160, 1, k => Math.exp(-k * 0.8) * (0.65 + 0.35 * Math.sin(k * 7 + o)) * Math.min(1, k * 5)); addNoise(d, 0.1, 2.2, 90, 420, 0.4, k => Math.exp(-k * 1.8) * Math.min(1, k * 8)); return d; },
  step_grass: () => { const d = buf(0.24); addNoise(d, 0, 0.22, 900, 4200, 0.34, swell(0.2)); addNoise(d, 0.05, 0.12, 200, 900, 0.3, swell(0.12)); return d; },
  tick: () => { const d = buf(0.06); addNoise(d, 0, 0.03, 1500, 5500, 0.6, click(0.003)); addTone(d, 0, 2300, 0.04, 0.12, 0.006); return d; },
  tock: () => { const d = buf(0.06); addNoise(d, 0, 0.03, 1000, 4000, 0.55, click(0.004)); addTone(d, 0, 1750, 0.04, 0.12, 0.007); return d; },
  clink: () => { const d = buf(0.5), f = rnd(1900, 2700); addTone(d, 0, f, 0.45, 0.2, 0.08); addTone(d, 0, f * 2.32, 0.3, 0.1, 0.04); addTone(d, 0.05, f * 1.07, 0.4, 0.1, 0.06); return d; },
  spoon: () => { const d = buf(0.25), f = rnd(820, 980); addTone(d, 0, f, 0.2, 0.2, 0.03); addTone(d, 0, f * 2.7, 0.1, 0.07, 0.015); addNoise(d, 0, 0.2, 300, 1600, 0.25, swell(0.2)); return d; },
  needles: () => { const d = buf(0.16); for (const t of [0, 0.085]) { addTone(d, t, rnd(2900, 3300), 0.05, 0.12, 0.006); addNoise(d, t, 0.02, 2000, 6000, 0.25, click(0.002)); } return d; },
  swish: () => { const d = buf(0.45); addNoise(d, 0, 0.42, 1100, 4200, 0.42, swell(0.42)); return d; },
  scrub: () => { const d = buf(0.36); addNoise(d, 0, 0.32, 1500, 5200, 0.5, k => swell(0.32)(k) * (0.7 + 0.3 * Math.sin(k * 260))); return d; },
  page: () => { const d = buf(0.5); addNoise(d, 0, 0.42, 1700, 6500, 0.42, k => swell(0.42)(k) * (0.55 + 0.45 * Math.sin(k * 37) ** 2)); addNoise(d, 0.36, 0.1, 500, 3500, 0.4, click(0.02)); return d; },
  pen: () => { const d = buf(0.9); let t = 0; while (t < 0.75) { const l = rnd(0.05, 0.13); addNoise(d, t, l, 2500, 6500, 0.24, swell(l)); t += l + rnd(0.01, 0.05); } return d; },
  peg: () => { const d = buf(0.12); addTone(d, 0, 1250, 0.06, 0.22, 0.01); addNoise(d, 0, 0.03, 900, 5000, 0.5, click(0.004)); addTone(d, 0.045, 980, 0.05, 0.12, 0.01); return d; },
  cloth: () => { const d = buf(0.5); addNoise(d, 0, 0.3, 250, 1700, 0.75, swell(0.26)); addNoise(d, 0.2, 0.2, 500, 3000, 0.4, click(0.04)); return d; },
  creak: () => { const d = buf(0.6); let ph = 0; for (let i = 0; i < 0.5 * SR; i++) { const k = i / SR, f = 62 + 26 * Math.sin(k * 6.2); ph += f / SR; const saw = (ph % 1) < 0.12 ? 1 : 0; d[i] = saw * 0.5 * swell(0.5)(k); } let y1 = 0, y2 = 0; const w = 2 * Math.PI * 520 / SR, r = 0.975; for (let i = 0; i < d.length; i++) { const y = d[i] * 0.16 + 2 * r * Math.cos(w) * y1 - r * r * y2; y2 = y1; y1 = y; d[i] = y * 0.075; } return d; },
  door_open: () => { const d = buf(0.9), c = SFX.creak(); for (let i = 0; i < c.length; i++) d[i + 900] += c[i]; addTone(d, 0, 1500, 0.05, 0.16, 0.008); addNoise(d, 0, 0.04, 800, 4000, 0.4, click(0.006)); return d; },
  door_shut: () => { const d = buf(0.6); addTone(d, 0, 135, 0.3, 0.5, 0.05, 90); addNoise(d, 0, 0.12, 300, 2600, 0.8, click(0.02)); addTone(d, 0.11, 140, 0.2, 0.16, 0.03); addNoise(d, 0.11, 0.08, 300, 2500, 0.3, click(0.015)); return d; },
  knob: () => { const d = buf(0.5); addNoise(d, 0, 0.02, 700, 5000, 0.8, click(0.004)); addTone(d, 0, 620, 0.05, 0.2, 0.01); return d; },
  tune: () => { const d = buf(0.9); addNoise(d, 0.02, 0.8, 700, 3800, 0.3, swell(0.8)); addTone(d, 0.1, 700, 0.55, 0.05, 0.5, 1900); addNoise(d, 0, 0.02, 700, 5000, 0.6, click(0.004)); return d; },
  drip: () => { const d = buf(0.16), f = rnd(900, 1300); addTone(d, 0, f, 0.1, 0.24, 0.02, f * 1.7); return d; },
  pour: () => { const d = buf(1.7); addNoise(d, 0, 1.6, 500, 3200, 0.3, k => Math.min(1, k / 0.15, (1.6 - k) / 0.2)); for (let i = 0; i < 34; i++) { const t = rnd(0.05, 1.5), f = 420 + t * 330 + rnd(-90, 90); addTone(d, t, f, 0.05, 0.09, 0.014, f * 1.25); } return d; },
  register: () => { const d = buf(1.3); for (let i = 0; i < 4; i++) addNoise(d, i * 0.045, 0.03, 600, 4500, 0.4, click(0.005)); for (const [f, v] of [[2093, 0.2], [2637, 0.13], [4186, 0.07]]) addTone(d, 0.2, f, 1, v, 0.24); return d; },
  bird: () => { const d = buf(1.1); const kind = Math.floor(rnd(0, 3)); let t = 0; const n = kind ? Math.floor(rnd(3, 6)) : 2; for (let i = 0; i < n; i++) { const f = rnd(2700, 3500), l = kind === 1 ? 0.07 : 0.14; addTone(d, t, f, l, 0.16, 0.2, kind === 2 ? f * 0.72 : f * 1.24); t += l + rnd(0.04, 0.1); } return d; },
  car: () => { const d = buf(6); addNoise(d, 0, 6, 60, 420, 1.6, k => swell(6)(k) ** 1.5); addTone(d, 0, 74, 6, 0.0, 9); let ph = 0; for (let i = 0; i < d.length; i++) { const k = i / SR; ph += (k < 3 ? 82 : 82 - 14 * Math.min(1, (k - 3) / 0.8)) / SR; d[i] += ((ph % 1) - 0.5) * 0.12 * swell(6)(k) ** 2; } return d; },
};
const LOOPS = {
  icebox: () => { const d = buf(4); for (const [f, v] of [[60, 0.2], [120, 0.28], [180, 0.07], [240, 0.09]]) for (let i = 0; i < d.length; i++) d[i] += Math.sin(2 * Math.PI * f * i / SR) * v; addNoise(d, 0, 4, 80, 500, 0.12, () => 1); return d; },       // whole cycles in 4 s: it loops cleanly
  water: () => { const d = buf(3.25); addNoise(d, 0, 3.25, 600, 4800, 0.42, () => 1); addNoise(d, 0, 3.25, 150, 700, 0.4, k => 0.8 + 0.2 * Math.sin(k * 9)); for (let i = 0; i < 40; i++) { const f = rnd(450, 1100); addTone(d, rnd(0, 3), f, 0.05, 0.05, 0.012, f * 1.4); } return loopable(d); },
  shower: () => { const d = buf(4.25); addNoise(d, 0, 4.25, 1100, 7000, 0.5, k => 0.92 + 0.08 * Math.sin(k * 5)); addNoise(d, 0, 4.25, 180, 900, 0.34, () => 1); for (let i = 0; i < 260; i++) addNoise(d, rnd(0, 4.1), 0.02, 700, 3800, rnd(0.2, 0.7), click(0.003)); return loopable(d); },
  sizzle: () => { const d = buf(3.25); addNoise(d, 0, 3.25, 2600, 9000, 0.26, k => 0.8 + 0.2 * Math.sin(k * 4)); for (let i = 0; i < 90; i++) addNoise(d, rnd(0, 3.1), 0.012, 1800, 8000, rnd(0.2, 1), click(0.002)); return loopable(d); },
  bubble: () => { const d = buf(4.25); for (let i = 0; i < 46; i++) { const f = rnd(190, 430); addTone(d, rnd(0, 4.1), f, 0.09, rnd(0.08, 0.2), 0.025, f * rnd(1.3, 1.8)); } addNoise(d, 0, 4.25, 200, 1100, 0.07, () => 1); return loopable(d); },
  sewing: () => { const d = buf(2); for (let i = 0; i < 26; i++) { const t = i / 13; addNoise(d, t, 0.03, 500, 3800, 0.8, click(0.005)); addTone(d, t, 230, 0.05, 0.3, 0.012); addNoise(d, t + 0.038, 0.02, 900, 4500, 0.35, click(0.004)); } for (let i = 0; i < d.length; i++) d[i] += (Math.sin(2 * Math.PI * 91 * i / SR) * 0.11 + Math.sin(2 * Math.PI * 182 * i / SR) * 0.06); return d; },
  crickets: () => { const d = buf(5); for (const [f, p, o, v] of [[3850, 1.0, 0, 0.12], [4200, 1.25, 0.4, 0.07], [3600, 5 / 3, 0.9, 0.05]]) for (let t = o; t < 4.8; t += p) for (let k = 0; k < 4; k++) addTone(d, t + k * 0.05, f, 0.035, v, 0.05); return d; },
  // rain on the roof and the leaves: a soft wash with single drops in it (weather.js)
  rain: () => { const d = buf(6.25); addNoise(d, 0, 6.25, 700, 5200, 0.3, k => 0.85 + 0.12 * Math.sin(k * 2.01)); addNoise(d, 0, 6.25, 140, 700, 0.26, () => 1); for (let i = 0; i < 190; i++) addNoise(d, rnd(0, 6.1), 0.018, 900, 3600, rnd(0.15, 0.6), click(0.003)); for (let i = 0; i < 26; i++) { const f = rnd(700, 1500); addTone(d, rnd(0, 6), f, 0.04, 0.05, 0.01, f * 1.3); } return loopable(d); },
  breeze: () => { const d = buf(8.25); addNoise(d, 0, 8.25, 120, 800, 0.5, k => 0.45 + 0.25 * Math.sin(k * 2 * Math.PI / 8) + 0.18 * Math.sin(k * 2 * Math.PI / 2.667 + 1)); return loopable(d); },
};
const made = {}, live = {};
function piece(name, fn) {           // one-shots keep three versions so they don't sound stamped out
  const L = made[name] || (made[name] = []), max = LOOPS[name] ? 1 : 3; if (L.length >= max) return L[Math.floor(Math.random() * L.length)];
  const d = fn(), b = ac.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); L.push(b); return b;
}

// ---------------------------------------------------------------- the player
let cur = null, want = null, wantLoops = {}, where = { gain: 1, cut: 6000 }, timer = 0;
const running = () => !!ac && ac.state === "running" && cfg.on && !document.hidden;
function start() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  ac = new AC();
  master = ac.createGain(); master.gain.value = cfg.on ? 1 : 0;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; master.connect(lim); lim.connect(ac.destination);
  room = ac.createBiquadFilter(); room.type = "lowpass"; room.frequency.value = where.cut; room.Q.value = 0.5; musicBus = ac.createGain(); musicBus.gain.value = 0; room.connect(musicBus); musicBus.connect(master);
  tone = radioTone(ac, room);
  fxBus = ac.createGain(); fxBus.gain.value = cfg.fx * 2.4; fxBus.connect(master);
  timer = setInterval(tick, 120);
  return true;
}
function unlock() { if (!cfg.on || document.hidden) return; if (!ac && !start()) return; if (ac.state !== "running") ac.resume().then(level).catch(() => {}); }
function level() {
  if (!ac) return; const t = ac.currentTime, g = (p, v, k) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); };
  g(master.gain, cfg.on ? 1 : 0, 0.03); g(fxBus.gain, cfg.fx * 2.4, 0.05);
  g(musicBus.gain, cfg.music * where.gain * 0.9, 0.18); g(room.frequency, where.cut, 0.15);
}
function set(o) {
  Object.assign(cfg, o);
  if (cfg.on) unlock(); level();
  if (!cfg.on && ac) { stopSong(0.05); setTimeout(() => { if (!cfg.on && ac.state === "running") ac.suspend().catch(() => {}); }, 250); }
}
function stopSong(fadeT) { const c = cur; if (!c) return; cur = null; const t = ac.currentTime; c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, fadeT); setTimeout(() => { c.band.stop(); c.g.disconnect(); }, fadeT * 6000 + 60); }
// w = { key, song, pos }: key changes when a new tune starts; pos = seconds into it (the radio keeps going while you're away or muted)
function radio(w, wh) {
  want = w;
  if (wh && (wh.gain !== where.gain || wh.cut !== where.cut)) { where = wh; level(); }
  if (!running()) return;
  if (cur && (!w || cur.key !== w.key)) stopSong(0.06);
  if (w && !cur) {
    const g = ac.createGain(); g.gain.value = 0; g.connect(tone.inp); tone.wide(!!w.wide); g.gain.setTargetAtTime(LOUD[JuneSongs.SONGS[w.song].feel] || 1, ac.currentTime, 0.12);
    const pos = Math.max(0, w.pos || 0), c = plan(w.song);
    cur = { key: w.key, g, band: band(ac, g), ev: c.ev, i: 0, t0: ac.currentTime + 0.12 - pos };
    while (cur.i < cur.ev.length && cur.ev[cur.i].t < pos) cur.i++;
    tick();
  }
}
const LOUD = { swing: 0.75, boogie: 0.75, waltz: 0.95 };          // the tunes come out about equally loud
const planned = {};
function plan(id) { return planned[id] || (planned[id] = compile(JuneSongs.SONGS[id])); }
function tick() {
  if (!running()) return;
  if (cur) { const T = ac.currentTime; while (cur.i < cur.ev.length && cur.t0 + cur.ev[cur.i].t < T + 0.7) { const e = cur.ev[cur.i++]; if (cur.t0 + e.t > T - 0.02) cur.band.play(e, Math.max(cur.t0, T - e.t)); } }
  const T = ac.currentTime;
  for (const k of new Set(Object.keys(wantLoops).concat(Object.keys(live)))) {
    const v = wantLoops[k] || 0; let L = live[k];
    if (v > 0 && !L && LOOPS[k]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = piece(k, LOOPS[k]); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(fxBus); s.start(T, Math.random() * s.buffer.duration * (k === "sewing" ? 0 : 1)); L = live[k] = { s, g, v: 0, off: 0 }; }
    if (!L) continue;
    if (L.v !== v) { L.v = v; L.g.gain.cancelScheduledValues(T); L.g.gain.setTargetAtTime(v, T, k === "sewing" ? 0.02 : 0.15); L.off = v ? 0 : T; }
    if (!v && T - L.off > 2) { L.s.stop(); L.g.disconnect(); delete live[k]; }
  }
}
let fresh = 0;
function sfx(name, v = 1, after = 0) {
  if (!running() || !SFX[name] || cfg.fx <= 0) return false;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = piece(name, SFX[name]); s.playbackRate.value = rnd(0.96, 1.04); g.gain.value = v; s.connect(g); g.connect(fxBus); s.onended = () => g.disconnect(); s.start(ac.currentTime + after); fresh++;
  (api.log = api.log.slice(-40)).push(name); return true;
}
// phones only let sound start from a finished tap
for (const e of ["pointerup", "touchend", "click", "keydown"]) document.addEventListener(e, unlock, true);
document.addEventListener("visibilitychange", () => { if (!ac) return; if (document.hidden) { stopSong(0.02); ac.suspend().catch(() => {}); } else unlock(); });

// for the checks: a tune or a house sound worked out faster than real time
async function render(kind, id, secs) {
  const c = kind === "song" ? plan(id) : null, len = secs || (c ? c.len : 1), O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (kind === "loop" || kind === "sfx") return (kind === "loop" ? LOOPS : SFX)[id]();
  const o = new O(1, Math.ceil(len * 32000), 32000), g = o.createGain(); g.gain.value = LOUD[JuneSongs.SONGS[id].feel] || 1; g.connect(radioTone(o, o.destination).inp); const b = band(o, g); let i = 0;
  const put = t => { while (i < c.ev.length && c.ev[i].t < t) b.play(c.ev[i++], 0); }; put(1.5);
  for (let t = 1; t < len; t++) o.suspend(t).then(() => { put(t + 1.5); o.resume(); });
  return (await o.startRendering()).getChannelData(0);
}
// the hi-fi (for the upgrades): puts on a dance record, or the tune with this id; it stops by itself at the end
let recN = 0;
const RECORDS = ["shuffle", "maple", "chacha", "saints", "stay"];
function playRecord(id) { const song = JuneSongs.SONGS[id] ? id : RECORDS[recN % RECORDS.length]; api.record = { song, n: ++recN, t0: performance.now() + 900 }; sfx("knob", 0.4); return JuneSongs.SONGS[song].title; }
function stopRecord() { if (!api.record) return; api.record = null; sfx("knob", 0.3); }
const api = { record: null, playRecord, stopRecord, cfg, set, radio, loops: o => { wantLoops = o; }, sfx, unlock, render, length: id => plan(id).len, compile, names: { sfx: Object.keys(SFX), loops: Object.keys(LOOPS) }, log: [],
  get state() { return { ctx: ac && ac.state, on: cfg.on, running: running(), song: cur && cur.key, i: cur && cur.i, loops: Object.fromEntries(Object.entries(live).map(([k, l]) => [k, l.v])), where, fresh }; } };
return api;
})();
