// Plays the table games in a real browser: node tools/games_play.js <game dir> <out dir> [parts, e.g. "fish,keep"]
// parts: checkers fish (a whole game each, Claude away), keep (leave, reload, go on, calling her away), ai (Claude words the yes and the end)
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const dir = process.argv[2], out = process.argv[3], parts = (process.argv[4] || "checkers,fish,keep,ai").split(","); fs.mkdirSync(out, { recursive: true });
const T = { html: "text/html", js: "text/javascript", json: "application/json", png: "image/png" };
const FAKE = `window.__P=[];window.claude={use:async n=>n!=='sample'?null:async t=>{const k=t.includes('WHAT HE JUST DID')?'react':t.includes('says now:')?'chat':'other';__P.push({k,t});await new Promise(r=>setTimeout(r,300));return{text:JSON.stringify(k==='other'?{thought:'Quiet.',do:'stay',minutes:20,say:[],blocks:[],note:''}:{beats:[{face:'happy',say:k==='react'?'AI words.':'Chat words.'}],action:'none',love:0})}}};`;
let bad = 0; const ok = (n, v, x) => { if (v !== true) bad++; console.log((v === true ? "ok   " : "FAIL ") + n, v === true ? "" : JSON.stringify(v), x || ""); };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dir, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[p.split(".").pop()] || "application/octet-stream" }); r.end(fs.readFileSync(f)); });
async function open(b, url, ai) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), g = await c.newPage(), errs = []; g.on("pageerror", e => errs.push(e.message + (e.stack || "").slice(0, 200)));
  if (ai) await g.addInitScript(FAKE); await g.goto(url + "/?fast"); await g.waitForFunction("window.__june&&__june.S"); await g.waitForTimeout(1500);
  if (await g.isVisible("#nameFirst")) { await g.fill("#nameFirst", "Tom"); await g.click("#nameSave"); }
  const J = f => g.evaluate("(()=>{const j=__june,S=j.S;return " + f + "})()"), W = t => g.waitForTimeout(t);
  await g.evaluate(([md]) => { const S = __june.S; let d = new Date(Date.now() + S.shift * 36e5); d = new Date(+d + (19.5 * 60 - d.getHours() * 60 - d.getMinutes()) * 6e4); while (d.getMonth() + 1 + "-" + d.getDate() !== md) d = new Date(+d + 864e5); S.debugOffset = Math.round(+d - Date.now() - S.shift * 36e5); S.love = 60; S.tier = 2; S.dev.wx = "clear"; }, [ai ? "12-24" : "6-10"]);
  await W(300); await J("(j.dlg.queue=[],j.dlg.cur=null,1)");
  const talk = async () => { for (let i = 0; i < 60 && await J("!!(j.dlg.cur||j.dlg.queue.length||j.reacting)"); i++) { await g.evaluate("__june.tapAt(90,260)"); await W(90); } };
  const tap = (x, y) => g.evaluate(([x, y]) => __june.tapAt(x, y), [x, y]), shot = async n => (await g.$("#screen")).screenshot({ path: out + "/" + n + ".png" });
  return { g, errs, J, W, talk, tap, shot, start: async k => { await g.evaluate(k => __june.doAction("game_" + k), k); await W(700); await talk(); await W(300); } };
}
// one tap or answer of his; good: he plays checkers well enough to finish
async function turn(h, k, n) {
  const { g, J, tap, W, shot } = h, s = await J("({t:S.tg.turn,st:S.tg.step,ph:S.tg.phase,an:!!j.TG.anim})");
  if (s.ph === "over") return true; if (s.an) { await W(60); return false; }
  if (s.t === "june") { if (k === "fish" && s.st === "wait") { if (!h.asked) { h.asked = 1; await W(500); await shot("fish_ask"); } await tap(40, 258); } await W(60); return false; }
  if (k === "checkers") { const m = await g.evaluate(() => { const J = JuneGames, b = __june.S.tg.b, flip = b.map((_, q) => -b[63 - q]), m = J.herMove(flip, 3); return m && [63 - m.from, ...m.path.map(q => 63 - q)].map(q => __june.boardXY(q)); }); if (m) { await tap(m[0][0] + 10, m[0][1] + 10); if (n === 2) { await W(150); await shot("checkers_pick"); } for (const [x, y] of m.slice(1)) await tap(x + 10, y + 10); } }
  if (k === "fish") { if (s.st === "fish") { if (!h.fished) { h.fished = 1; await shot("fish_draw"); } await tap(12, 250); } else await tap(6 + Math.floor(Math.random() * 168), 296); }
  await W(50); return false;
}
const PART = {
  async whole(b, url, k) {
    const h = await open(b, url), { J, W, shot, errs, talk } = h; await h.start(k); ok(k + ": both at the table", await J("j.gamePanel()&&S.view==='dining'&&S.tg.k==='" + k + "'")); await W(3000); await shot(k + "_start");
    // her pauses are cut short, her moves are not
    await h.g.evaluate(() => setInterval(() => { const G = __june.TG, n = Date.now() + __june.S.debugOffset; if (G.t > n + 200) G.t = n + 200; }, 50));
    const t0 = Date.now(); let n = 0, done = false; while (!(done = await turn(h, k, ++n)) && Date.now() - t0 < 80000) if (n === 60) await shot(k + "_mid");
    if (!done) { console.log("     (stopped after 80 s, ending it by hand)"); await J("(j.gameOver('june'),1)"); }
    await talk(); await W(400); await shot(k + "_over"); ok(k + ": it ends, and is counted", await J("S.tg.phase==='over'&&S.games['" + k + "'].w+S.games['" + k + "'].l+S.games['" + k + "'].d===1"), await J("S.tg.won")); ok(k + ": she knows", await J("/is over/.test(j.gameText())&&j.log().some(e=>/won a game|came out even/.test(e.x))"));
    const by = k === "checkers" ? 244 : 286; await h.tap(50, by); await W(300); ok(k + ": play again", await J("S.tg.phase==='play'&&S.tg.turn!==undefined")); await J("(j.gameOver('you'),1)"); await talk(); await W(300); await h.tap(130, by); await W(300); ok(k + ": all done", await J("S.tg===null&&!!j.dlg.cur")); await talk();
    ok(k + ": no errors", errs.length === 0 || errs); },
  async keep(b, url) {
    const h = await open(b, url), { g, J, W, talk, shot, errs, tap } = h; await h.start("checkers"); await W(500); await tap(150, 143); ok("Stop asks what to do", await J("j.menu&&j.menu.items.length===3")); await W(100); await shot("keep_stop"); await J("(j.menu.items[0].fn(Date.now()+S.debugOffset),1)"); await talk();
    ok("left on the table, she gets up", await J("!j.gamePanel()&&!!S.tg&&j.planNow().act!=='tablegame'"), await J("j.planNow().act")); ok("she knows it's there", await J("/still on the dining table/.test(j.gameText())")); await J("(j.goTo('dining'),1)"); await W(600); await shot("keep_board");
    const b0 = await J("JSON.stringify(S.tg.b)"); await g.reload(); await g.waitForFunction("window.__june&&__june.S"); await W(1500); await talk(); ok("still there after closing the app", await J("JSON.stringify(S.tg.b)") === b0);
    await g.evaluate("__june.goTo(__june.planNow().view)"); await W(3500); await talk(); await g.evaluate("(()=>{const a=ACTIONS.find(x=>x.id==='games');__june.doAction('games')})()"); ok("menu offers to go on", await J("j.menu.items[0].label")==="Go on with checkers"); await shot("keep_menu"); await J("(j.menu.items[0].fn(Date.now()+S.debugOffset),1)"); await W(500); await talk(); await W(500); ok("and it goes on", await J("j.gamePanel()&&JSON.stringify(S.tg.b)==='" + b0 + "'"));
    await J("(S.called={view:'living_couch',until:Date.now()+S.debugOffset+6e5},1)"); await W(300); ok("called away: the game waits", await J("!j.gamePanel()&&!!S.tg")); await J("(S.called=null,1)");
    ok("no errors", errs.length === 0 || errs); },
  async ai(b, url) {
    const h = await open(b, url, true), { g, J, W, talk, shot, errs } = h; await g.evaluate("__june.doAction('game_checkers')"); await W(900); ok("Claude words her yes", await J("j.dlg.cur&&j.dlg.cur.t") === "AI words."); ok("told what's coming", await g.evaluate("/you both sit down at the dining table to play checkers/.test(__P.filter(p=>p.k==='react').pop().t)")); await talk(); await W(500); await shot("ai_christmas_board");
    const t = await g.evaluate("__june.chatPrompt('hello')"); ok("chat knows the game", /playing checkers\. The game is going on: you have 12 black/.test(t)); await h.tap(110, 143); await W(200); ok("Talk opens the text box", await J("j.chatOn")); await shot("ai_chat"); await g.evaluate("__june.chat('Your move soon!')"); await W(900); ok("she answers", await J("j.dlg.cur&&j.dlg.cur.t") === "Chat words."); await talk(); await g.click("#chatClose"); await W(200); ok("and the board is back", await J("j.gamePanel()"));
    await J("(j.gameOver('you'),1)"); await W(800); ok("Claude words the end", await J("j.dlg.cur&&j.dlg.cur.t") === "AI words."); ok("true facts", await g.evaluate("/Tom won a game of checkers against June/.test(__P.filter(p=>p.k==='react').pop().t)")); await g.evaluate("window.claude=null"); ok("no errors", errs.length === 0 || errs); },
};
srv.listen(0, async () => { const url = "http://127.0.0.1:" + srv.address().port, b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const p of parts) await (PART[p] ? PART[p](b, url) : PART.whole(b, url, p)); await b.close(); srv.close(); process.exit(bad ? 1 : 0); });
