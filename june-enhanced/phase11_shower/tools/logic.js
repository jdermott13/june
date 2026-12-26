const { chromium } = require('/opt/node22/lib/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path'), GAME = process.argv[2];
const mt = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => fs.readFile(path.join(GAME, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': mt[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(b); })).listen(0);
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => console.log('ERR', e.stack));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?fast`); await p.waitForFunction('window.__june && __june.S');
  console.log(await p.evaluate(() => { const j = __june, S = j.S, o = []; S.love = 90; S.intro = true; S.mood = null;
    const at = (dow, h, m) => { for (;;) { const d = new Date(Date.now() + S.shift * 36e5 + S.debugOffset); if (d.getDay() === dow && d.getHours() === h && d.getMinutes() === m) break; S.debugOffset += 6e4; } S.outfitReq = null; j.brain().cur = null; j.brain().pos = null; };
    const say = n => { const p = j.plan(); o.push(n + ': ' + [p.act, p.view, p.spot, p.outfit].join(' ')); };
    for (const d of [1, 6, 0]) { at(d, 15, 45); say(d + ' 3:45'); at(d, 15, 55); say(d + ' 3:55'); at(d, 16, 5); say(d + ' 4:05'); at(d, 16, 15); say(d + ' 4:15'); }
    at(2, 15, 55); S.outfitReq = { oid: 'nightgown', until: 9e15 }; say('nightgown 3:55'); o.push('offered in nightgown ' + j.opts().includes('shower')); S.outfitReq = null;
    at(2, 14, 30); o.push('offered 2:30 ' + j.opts().includes('shower')); at(3, 15, 55); j.goTo('bathroom'); say('wed');
    const sh = j.showering, k = j.SH.k; j.dlg.cur = null; const r = [];
    for (const m of ['talk', 'touch', 'give', 'act']) { j.openMenu(m); r.push(!!j.menu, !!j.chatOn, j.dlg.queue.length); }
    o.push('walk-in ' + sh + ' ' + k + ' menus ' + r.join()); j.goTo('kitchen_sink'); o.push('flag in kitchen ' + j.showering); return o.join('\n'); }));
  await b.close(); srv.close();
})();
