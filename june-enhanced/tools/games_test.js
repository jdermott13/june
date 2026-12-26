// The rules, how she plays and the size of her lines, without a browser: node tools/games_test.js [game dir]
const fs = require("fs"), vm = require("vm"), G = (process.argv[2] || __dirname + "/../game") + "/";
const c = vm.createContext({ console, Math, ACTIONS: [], ACTIVITIES: {}, TODAY_LINES: {}, DAY_RECAP: {}, module: {} });
vm.runInContext(fs.readFileSync(G + "games.js", "utf8"), c); const { JuneGames: J, TABLE_GAMES, GAME_YES } = c.module.exports;
let bad = 0; const ok = (n, v, x = "") => { console.log((v ? "ok   " : "FAIL ") + n, x); if (!v) bad++; };
// known counts of positions after n plies of checkers (perft for English draughts from the start)
const perft = (b, s, d) => { const L = J.moves(b, s); return d === 1 ? L.length : L.reduce((t, m) => t + perft(J.play(b, m), -s, d - 1), 0); };
ok("checkers move counts", JSON.stringify([1, 2, 3, 4, 5, 6, 7].map(d => perft(J.newBoard(), 1, d))) === "[7,49,302,1469,7361,36768,179740]");
const B = o => { const b = Array(64).fill(0); for (const k in o) b[k] = o[k]; return b; };
{ const b = B({ 62: 1, 53: -1, 35: -1, 1: -1 }), L = J.moves(b, 1); ok("must take, and goes on taking", L.length === 1 && L[0].caps.length === 2, JSON.stringify(L)); }
{ const L = J.moves(B({ 17: 1, 10: -1, 12: -1, 28: -1 }), 1); ok("a man crowned by a jump stops there", L.length === 1 && L[0].path.length === 1 && J.play(B({ 17: 1, 10: -1 }), L[0])[L[0].path[0]] === 2, JSON.stringify(L)); }
// games by herself: a player who moves at random, against each skill
const rand = L => L[Math.floor(Math.random() * L.length)], N = +(process.env.N || 24);
for (const sk of [0, 1, 2, 3, 4]) { const r = { you: 0, june: 0, draw: 0 }; let worst = 0;
  for (let g = 0; g < (sk === 4 ? Math.ceil(N / 3) : N); g++) { let b = J.newBoard(), s = 1, q = 0, seen = [], o; while (!(o = J.boardOver(b, s, q, seen))) { const t = Date.now(), m = s > 0 ? rand(J.moves(b, 1)) : J.herMove(b, sk); worst = Math.max(worst, Date.now() - t); q = m.caps.length || Math.abs(b[m.from]) === 1 ? 0 : q + 1; b = J.play(b, m); s = -s; seen.push(J.keyOf(b, s)); } r[o]++; }
  ok("checkers, skill " + sk + " against random moves", sk < 2 || r.june > r.you, JSON.stringify(r) + " slowest move " + worst + " ms"); }
{ let w = [0, 0], turns = 0; for (let g = 0; g < 400; g++) { const F = J.newFish(); let who = "you", n = 0;
    while (!J.fishOver(F) && n++ < 2000) { J.refill(F, "you"); J.refill(F, "her"); if (!F[who].length) { who = who === "you" ? "her" : "you"; continue; }
      const r = who === "you" ? rand(F.you) % 13 : J.herAsk(F, 2), x = J.ask(F, who, r); if (x.n) continue; const d = J.draw(F, who); if (d && d.c % 13 === r) continue; who = who === "you" ? "her" : "you";
      const all = [...F.deck, ...F.you, ...F.her]; if (new Set(all).size + 4 * (F.yb.length + F.hb.length) !== 52) { ok("52 cards", false); break; } }
    turns += n; if (n >= 2000) ok("Go Fish ends", false); w[F.yb.length > F.hb.length ? 0 : 1]++; }
  ok("Go Fish: 400 games end, all 52 cards kept", true, `him ${w[0]}, June ${w[1]}, about ${Math.round(turns / 400)} turns`); }
// her lines: bubbles in two rows of 25 letters, only letters the pixel font has
const wrap = (s, w) => { const out = []; let l = ""; for (const x of s.split(" ")) { const t = l ? l + " " + x : x; if (t.length > w && l) { out.push(l); l = x; } else l = t; } return out.concat(l); };
const FACES = ["neutral", "happy", "beaming", "bashful", "pouty", "anxious", "wink", "flirty", "surprised", "kiss", "sleepy", "down"]; let n = 0, long = [];
const line = (l, w) => { n++; if (!FACES.includes(l[0]) || /[^\x20-\x7E]/.test(l[1])) long.push(l); for (const o of w ? [{ rank: 7, n: 1, thing: "x" }, { rank: 11, n: 3 }, { rank: 0, n: 2 }] : [{}]) { const t = J.fill(l[1], o); if (/\{|undefined/.test(t) || (w && wrap(t, w).length > 2)) long.push(t); } };
for (const k of ["checkers", "fish"]) for (const p of Object.values(J.SAY[k])) p.forEach(l => line(l, 25)); J.SAY.chat.forEach(s => s.forEach(l => line(l, 25))); J.RESUME.concat(J.AGAIN).forEach(l => line(l, 25));
for (const e of Object.values(J.END)) for (const p of Object.values(e)) p.forEach(s => s.forEach(l => line(l))); J.STOP.forEach(s => s.forEach(l => line(l)));
ok(n + " lines fit", !long.length, long.map(x => Array.isArray(x) ? x.join(": ") : x).join(" / "));
process.exit(bad ? 1 : 0);
