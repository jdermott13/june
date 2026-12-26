// node door.js <game> <outDir> <scenario: main|early|away> [hour]: plays June's shower with the bathroom door in the real game.
const { chromium } = require('/opt/node22/lib/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [GAME, out, sc, hh = '10'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const mt = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, r) => fs.readFile(path.join(GAME, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': mt[path.extname(q.url.split('?')[0])] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(b); })).listen(0);
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' })).newPage(); const errs = []; p.on('pageerror', e => { errs.push(e.stack); console.log('ERR', e.stack); }); p.on('console', m => m.type() === 'error' && console.log('C', m.text()));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?fast`); await p.waitForFunction('window.__june && window.JuneStage && __june.S');
  try { await p.fill('#nameFirst', 'Tom', { timeout: 1200 }); await p.click('#nameSave'); } catch (e) {}
  await p.evaluate(hh => { const S = __june.S; S.love = 70; S.intro = true; for (;;) { const d = new Date(Date.now() + S.shift * 3600e3 + S.debugOffset); if (d.getDay() === 1 && d.getHours() === hh) break; S.debugOffset += 60e3; } S.mood = null; }, +hh);
  const cur = (act, view, spot, mins) => p.evaluate(([act, view, spot, mins]) => { const j = __june, now = Date.now() + j.S.debugOffset; j.brain().pos = null; j.brain().cur = { act, view, spot, from: now, until: now + mins * 60e3, by: 'test' }; }, [act, view, spot, mins]);
  const clear = "__june.dlg.queue=[];__june.dlg.cur=null", T0 = Date.now(), log = m => console.log(((Date.now() - T0) / 1000).toFixed(1), m);
  await cur('freshen', 'bathroom', 'bathmirror', 60); await p.evaluate("__june.goTo('bathroom');" + clear);
  while (Date.now() - T0 < 60e3) { await p.waitForTimeout(400); if (Date.now() - T0 > 5000 && await p.evaluate("JuneStage.entries().filter(e=>e.state!=='ready'&&e.state!=='fail').length") === 0) break; }
  log('drawn'); let n = 0, last = '', prev = null, bad = 0;
  const st = () => p.evaluate("(()=>{const j=__june,v=j.vis,s=j.SH;return {ph:s.ph,view:j.S.view,mode:v&&v.mode,act:v&&v.act,at:v&&(v.mode==='idle'?v.at&&[v.at.x,v.at.f]:[v.x,v.feet]),door:s.door?(s.door.open?'open':'close'):s.doorShut,water:j.showering,steam:+s.steam.toFixed(2),say:j.dlg.cur&&j.dlg.cur.t,menu:j.menu&&j.menu.empty}})()");
  const snap = async k => { const u = await p.evaluate("document.getElementById('screen').toDataURL()"); fs.writeFileSync(`${out}/${k}.png`, Buffer.from(u.split(',')[1], 'base64')); };
  const run = async (secs, stop, step = 90) => { const t = Date.now(); while (Date.now() - t < secs * 1000) { const s = await st(), l = JSON.stringify([s.ph, s.view, s.mode, s.act, s.door, s.water, s.say, s.menu]); if (l !== last) { log(n + ' ' + JSON.stringify(s)); last = l; }
    if (s.at && prev && s.view === prev.view && prev.at && prev.mode === s.mode && Math.hypot(s.at[0] - prev.at[0], s.at[1] - prev.at[1]) > 26) { bad++; log('JUMP ' + prev.at + ' ' + s.at); } prev = s; await snap(String(n++).padStart(4, '0')); if (stop && stop(s)) return true; await p.waitForTimeout(step); } return false; };
  const skipPrep = "__june.SH.t-=17000", ck = (ok, m) => console.log(ok ? 'ok  ' : 'FAIL', m);
  if (sc === 'main') {
    await cur('shower', 'bathroom', 'shower', 20);
    ck(await run(20, s => s.ph === 'prep' && !s.door), 'shooed out, in the bedroom'); const s1 = await st(); ck(s1.view === 'bedroom_dresser' && !s1.mode, 'in the bedroom alone'); await run(1, null);
    await p.evaluate("__june.openMenu('touch')"); await run(.4); await p.evaluate("__june.openMenu('touch')"); 
    await p.evaluate(skipPrep); await p.waitForTimeout(3500); await p.evaluate("__june.menu=null;__june.goTo('bathroom');__june.SH.steam=.85"); 
    await run(8, null, 200); ck((await st()).water, 'water running'); await p.evaluate("__june.openMenu('talk')"); await run(2, null, 200); ck(!(await p.evaluate('__june.menu||__june.chatOn')), 'no menu'); 
    await cur('freshen', 'bathroom', 'bathmirror', 60); ck(await run(12, s => s.ph === 'dress' && !s.door), 'shooed out again');
    ck(await run(25, s => s.ph === 'meet' && s.mode === 'idle' && s.say), 'she comes to the bedroom'); await run(3); await p.evaluate(clear + ";__june.SH.until=0"); ck(await run(8, s => s.view === 'bedroom_dresser' && !s.mode), 'and goes on with her day');
    await p.evaluate("__june.goTo('bathroom')"); await run(2, null, 300);
  } else if (sc === 'early') {
    await p.evaluate("__june.goTo('kitchen_sink')"); await cur('shower', 'bathroom', 'shower', 20); await p.waitForTimeout(400); ck((await st()).ph === 'prep', 'starts by itself while you are elsewhere'); await run(.3);
    await p.evaluate("__june.goTo('bathroom')"); await run(2, null, 300); const s = await st(); ck(/Not yet|shut|goose/.test(s.say), 'too early: ' + s.say); await snap('early'); await p.evaluate(clear + ';' + skipPrep); await run(6, s => s.ph === 'on'); await p.waitForTimeout(3500); await snap('running'); ck((await st()).door === true, 'door stays shut');
    const bx = await (await p.$('#screen')).boundingBox(); await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height * .4); await run(1.2); ck((await st()).door === false, 'a tap opens it'); 
    await p.evaluate("__june.goTo('kitchen_sink')"); await cur('dishes', 'kitchen_sink', 'sink', 60); await run(.5); await p.evaluate("__june.SH.t-=19000"); ck(await run(12, s => s.mode === 'in'), 'done while you are elsewhere: she walks in'); await run(1);
    await p.evaluate("__june.S.showerDay='';__june.goTo('bathroom')"); await cur('shower', 'bathroom', 'shower', 20); await p.waitForTimeout(900); await cur('freshen', 'bathroom', 'bathmirror', 60); await run(2, null, 300); ck((await st()).ph === '', 'called off: nothing happens');
  } else {
    await p.evaluate("__june.S.debugOffset+=0;__june.S.showerDay='x'"); await cur('freshen', 'bathroom', 'bathmirror', 60); await cur('shower', 'bathroom', 'shower', 20);
    ck(await run(20, s => s.say && s.ph === 'go'), 'she shoos you'); await p.evaluate("__june.goTo('kitchen_sink')"); await run(.5); ck((await st()).ph === 'prep', 'you left first: she carries on');
    await p.evaluate(skipPrep); await run(4, null, 300); ck((await st()).ph === 'on' && !(await st()).water, 'running, not heard in the kitchen'); await p.evaluate("__june.goTo('bathroom');__june.SH.steam=.9"); await run(4, null, 200); 
    await p.evaluate("__june.startDate('walk')"); await run(1, null, 300); log('date: ' + JSON.stringify(await st()));
    await p.reload(); await p.waitForFunction('window.__june && __june.S'); await p.waitForTimeout(1500); log('reload ' + JSON.stringify(await st()));
  }
  console.log('JUMPS', bad, 'errors', errs.length); await b.close(); srv.close();
})().catch(e => { console.log('TEST FAILED', e.message); process.exit(1); });
