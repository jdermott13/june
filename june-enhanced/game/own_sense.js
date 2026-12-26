// June's sense of what he means, without Claude: a small sentence model that runs right here on the device (all-MiniLM-L6-v2
// by the sentence-transformers project, Apache 2.0, made smaller by phase15/offline/pack.py). It writes nothing: it turns a message into 384 numbers,
// and messages that mean the same get nearly the same numbers, however they're worded. own.js compares them with the examples in own_lines.js.
// JuneSense = { load() -> Promise<bool>, ready, vec(text) -> Float32Array | null }
{
const D = 384, HEADS = 12, HD = D / HEADS, FF = 1536, LAYERS = 6, MAXT = 40;
let M = null, loading = null, V = null;
const GELU = new Float32Array(4096);          // -8..8
for (let i = 0; i < 4096; i++) { const x = (i - 2048) / 256, z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z), e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z); GELU[i] = x * 0.5 * (1 + (x < 0 ? -e : e)); }
const gelu = x => x > 7.99 ? x : x < -7.99 ? 0 : GELU[Math.round(x * 256) + 2048];

// 4 bits a number in the file, 32 numbers to a step; 8 bits a number, one scale a row, in memory
function widen(raw, off, rows, cols) {
  const n = rows * cols, out = new Int8Array(n), val = new Int8Array(4096);
  for (let s = 0; s < 256; s++) for (let q = 0; q < 16; q++) val[s * 16 + q] = Math.max(-127, Math.min(127, Math.round((q - 8) * s / 1020 * 127)));
  let at = off + n / 32, k = 0;
  for (let g = off, end = at; g < end; g++) { const s = raw[g] * 16; for (let i = 0; i < 16; i++) { const b = raw[at++]; out[k++] = val[s + (b & 15)]; out[k++] = val[s + (b >> 4)]; } }
  return out;
}
async function load() {
  if (M) return true;
  return loading || (loading = (async () => {
    try {
      const get = async i => { const r = await fetch("own_sense_" + i + ".json"); if (!r.ok) throw new Error("sense " + r.status); return r.json(); };
      const first = await get(0), raw = new Uint8Array(first.size);
      const put = p => { const B = 1 << 18; for (let i = 0, at = p.at; i < p.b.length; i += B) { const s = atob(p.b.slice(i, i + B)); for (let k = 0; k < s.length; k++) raw[at + k] = s.charCodeAt(k); at += s.length; } p.b = null; };
      put(first); for (let i = 1; i < first.n; i++) put(await get(i));
      const m = {}; for (const [name, off, a, b, size] of first.meta) m[name] = size ? new Float32Array(raw.buffer, off, a) : widen(raw, off, a, b);
      V = new Map(first.vocab.split(" ").map((w, i) => [w, i])); M = m; return true;
    } catch (e) { console.warn("sense", e); loading = null; return false; }
  })());
}
function tokens(t) {
  const out = [V.get("[CLS]")], unk = V.get("[UNK]");
  for (const w of String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’]/g, "'").replace(/[^\x20-\x7e]/g, " ").replace(/([!-\/:-@\[-`{-~])/g, " $1 ").split(/\s+/)) {
    if (!w) continue; const got = []; let i = 0;
    while (i < w.length) { let j = Math.min(w.length, i + 18), id; for (; j > i; j--) { id = V.get((i ? "##" : "") + w.slice(i, j)); if (id !== undefined) break; } if (j === i) { got.length = 0; got.push(unk); break; } got.push(id); i = j; }
    for (const g of got) if (out.length < MAXT - 1) out.push(g);
  }
  out.push(V.get("[SEP]")); return out;
}
// out[t] = x[t] * W + b, W held as rows of 8-bit numbers with a scale each
const row = new Float32Array(FF);
function mul(x, T, nIn, W, S, B, nOut, out) {
  for (let j = 0; j < nOut; j++) {
    const o = j * nIn, sc = S[j], b = B[j], w = row; for (let i = 0; i < nIn; i++) w[i] = W[o + i];
    for (let t = 0; t < T; t++) { let s0 = 0, s1 = 0, s2 = 0, s3 = 0; const p = t * nIn; for (let i = 0; i < nIn; i += 4) { s0 += x[p + i] * w[i]; s1 += x[p + i + 1] * w[i + 1]; s2 += x[p + i + 2] * w[i + 2]; s3 += x[p + i + 3] * w[i + 3]; } out[t * nOut + j] = (s0 + s1 + s2 + s3) * sc + b; }
  }
}
function norm(x, T, w, b) { for (let t = 0; t < T; t++) { const p = t * D; let m = 0, v = 0; for (let i = 0; i < D; i++) m += x[p + i]; m /= D; for (let i = 0; i < D; i++) { const d = x[p + i] - m; v += d * d; } v = 1 / Math.sqrt(v / D + 1e-12); for (let i = 0; i < D; i++) x[p + i] = (x[p + i] - m) * v * w[i] + b[i]; } }
const A = () => new Float32Array(MAXT * D), x = A(), q = A(), k = A(), v = A(), y = A(), z = A(), f = new Float32Array(MAXT * FF), at = new Float32Array(MAXT);
function vec(text) {
  if (!M) return null; const ids = tokens(text), T = ids.length; if (T < 3) return null;
  for (let t = 0; t < T; t++) { const r = ids[t], s = M["emb.s"][r]; for (let i = 0; i < D; i++) x[t * D + i] = M.emb[r * D + i] * s + M.pos[t * D + i]; }
  norm(x, T, M["ln.w"], M["ln.b"]);
  for (let L = 0; L < LAYERS; L++) {
    const lin = (n, a, i, o, r) => mul(a, T, i, M[L + n], M[L + n + ".s"], M[L + n + ".b"], o, r);
    lin("q", x, D, D, q); lin("k", x, D, D, k); lin("v", x, D, D, v); y.fill(0, 0, T * D);
    for (let h = 0; h < HEADS; h++) for (let t = 0; t < T; t++) {
      const p = t * D + h * HD; let mx = -1e9, sum = 0;
      for (let u = 0; u < T; u++) { let s = 0; const r = u * D + h * HD; for (let i = 0; i < HD; i++) s += q[p + i] * k[r + i]; at[u] = s / Math.sqrt(HD); if (at[u] > mx) mx = at[u]; }
      for (let u = 0; u < T; u++) sum += at[u] = Math.exp(at[u] - mx);
      for (let u = 0; u < T; u++) { const a = at[u] / sum, r = u * D + h * HD; for (let i = 0; i < HD; i++) y[p + i] += a * v[r + i]; }
    }
    lin("o", y, D, D, z); for (let i = 0; i < T * D; i++) x[i] += z[i]; norm(x, T, M[L + "n1.w"], M[L + "n1.b"]);
    lin("f1", x, D, FF, f); for (let i = 0; i < T * FF; i++) f[i] = gelu(f[i]);
    lin("f2", f, FF, D, z); for (let i = 0; i < T * D; i++) x[i] += z[i]; norm(x, T, M[L + "n2.w"], M[L + "n2.b"]);
  }
  const o = new Float32Array(D); for (let t = 0; t < T; t++) for (let i = 0; i < D; i++) o[i] += x[t * D + i];
  let l = 0; for (const a of o) l += a * a; l = Math.sqrt(l) || 1; for (let i = 0; i < D; i++) o[i] /= l; return o;
}
window.JuneSense = { load, vec, get ready() { return !!M; }, free() { M = V = loading = null; } };
}
