"""Plays every date in the real game: python3 tools/dates_test.py <game dir> <out dir>. Pictures + checks (made-up chat replies)."""
import asyncio, sys, os, functools, threading, http.server
from playwright.async_api import async_playwright
G, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=G)); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
WHEN = {"walk": (1, 18), "icecream": (2, 13), "diner": (4, 17), "drivein": (5, 20), "drive": (0, 9), "picnic": (6, 12), "dance": (3, 19), "dinner": (6, 19)}
SET = """([dow,hh,love])=>{const j=__june,S=j.S;S.love=love;S.tier=3;S.intro=true;S.enh.name='Tom';S.money=50;S.debugOffset=0;let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+a*60e3);if(d.getDay()===dow&&d.getHours()===hh&&d.getMinutes()===5)break}S.debugOffset=a*60e3;S.lastPay=Date.now()+S.debugOffset;S.mood=null;S.greeted='x';S.called={view:'living_couch',until:Date.now()+S.debugOffset+36e5};j.dlg.queue=[];j.dlg.cur=null;j.goTo('living_couch')}"""
TAPS = "()=>{const j=__june,d=j.dlg;if(d.cur){d.shown=d.cur.t.length;j.tapAt(90,260)}}"
bad = []
def check(ok, what):
    if not ok: bad.append(what); print("FAIL", what)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        async def page():
            c = await br.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago"); pg = await c.new_page()
            pg.on("pageerror", lambda e: (bad.append(str(e)), print("ERR", e))); await pg.goto(f"http://127.0.0.1:{port}/index.html?fast"); await pg.wait_for_function("window.__june && __june.S && __june.vis !== undefined", timeout=30000); await pg.wait_for_timeout(1500)
            try: await pg.fill("#nameFirst", "Tom", timeout=800); await pg.click("#nameSave")
            except Exception: pass
            return pg
        async def tap_until(pg, cond, t=45):
            for _ in range(int(t / .15)):
                if await pg.evaluate(cond): return True
                await pg.evaluate(TAPS); await pg.wait_for_timeout(150)
            return False
        async def shot(pg, n): await (await pg.query_selector("#screen")).screenshot(path=f"{OUT}/{n}.png")
        async def one(id):
            pg = await page(); dow, hh = WHEN[id]; await pg.evaluate(SET, [dow, hh, 85])
            check(await pg.evaluate(f"__june.dateWhy('{id}')") is None, id + " open"); await pg.wait_for_timeout(300)
            m0 = await pg.evaluate("__june.S.money"); await pg.evaluate(f"__june.startDate('{id}')"); cost = m0 - await pg.evaluate("__june.S.money")
            check(await tap_until(pg, "__june.S.date&&__june.S.date.phase==='at'&&!__june.fade"), id + " arrives")
            await pg.wait_for_timeout(1300); await shot(pg, id + "_1arrive")
            check(await tap_until(pg, "!__june.dlg.cur&&!__june.dlg.queue.length"), id + " arrival words end")
            for k in range(4):
                await pg.evaluate("__june.tapAt(70,310)"); await pg.wait_for_timeout(120)
                if k == 0: await shot(pg, id + "_2menu")
                n = await pg.evaluate("__june.menu?__june.menu.items.length:-1"); check(n == 4 - k, f"{id} together menu {n}")
                await pg.evaluate("__june.menu.items[0].fn(Date.now()+__june.S.debugOffset)"); await pg.wait_for_timeout(900)
                if k == 1: await shot(pg, id + "_3moment")
                await tap_until(pg, "!__june.dlg.cur&&!__june.dlg.queue.length")
            if id == "diner":            # closing and opening the game in the middle keeps the date
                await pg.evaluate("window.dispatchEvent(new Event('x'))"); await pg.wait_for_timeout(5200); await pg.reload(); await pg.wait_for_function("window.__june && __june.S"); await pg.wait_for_timeout(1500)
                check(await pg.evaluate("__june.S.date&&__june.S.date.done.length===4&&!__june.vis"), "date kept over a reload")
            if id == "picnic":           # typed chat on the date
                await pg.evaluate("__june.setSample(async q=>{window.__q=q;return {text:JSON.stringify({beats:[{face:'bashful',say:'You always notice the ducks, Tom.'}],love:2,remember:null})}})")
                await pg.evaluate("__june.tapAt(20,310)"); await pg.wait_for_timeout(200); check(await pg.evaluate("__june.chatOn"), "chat opens on a date"); await pg.evaluate("__june.chatSend('look at the ducks')"); await pg.wait_for_timeout(1800)
                check("ducks" in (await pg.evaluate("__june.dlg.cur&&__june.dlg.cur.t") or ""), "chat answer"); check("willow" in await pg.evaluate("window.__q||''"), "chat prompt knows the place"); await shot(pg, id + "_4chat")
                await pg.evaluate("__june.setSample(null)")
            if id == "dance": await pg.evaluate("document.getElementById('chatOpts').click()"); await pg.wait_for_timeout(200); check(await pg.evaluate("!!__june.dlg.cur&&!__june.menu"), "small talk without Claude"); await tap_until(pg, "!__june.dlg.cur")
            await pg.evaluate("__june.tapAt(140,310)")
            check(await tap_until(pg, "!__june.S.date&&!__june.fade"), id + " home"); await pg.wait_for_timeout(700); await shot(pg, id + "_5home")
            s = await pg.evaluate("[__june.vis&&__june.vis.outfit,__june.vis&&__june.vis.mode,__june.S.view,__june.mems().slice(-1)[0].text,__june.S.love,__june.dateWhy('walk'),__june.ctx().act]"); print(id, round(cost, 2), s)
            check(s[2] == "living_couch" and s[1] == "idle", id + " she's home"); await pg.context.close()
        async def rules():
            pg = await page()
            async def why(id, dow, hh, extra=""): await pg.evaluate(SET, [dow, hh, 85]); return await pg.evaluate(f"(()=>{{{extra};return __june.dateWhy('{id}')}})()")
            check("day off" in (await why("dance", 1, 19) or ""), "dance shut on Monday"); check(await why("dance", 3, 19) is None, "dance open Wednesday"); check("day off" in (await why("dance", 3, 19, "__june.S.dates.dayOff=4") or ""), "day off moves"); check(await why("dance", 4, 19) is None, "dance on the new day off")
            check("Best from" in (await why("drivein", 1, 14) or ""), "drive-in later"); check("closer" in (await why("dinner", 6, 19, "__june.S.love=10") or ""), "closer first")
            await pg.evaluate(SET, [6, 17, 85]); await pg.wait_for_timeout(400); await pg.evaluate("__june.S.money=1;__june.startDate('drive')"); check(await pg.evaluate("!__june.S.date&&__june.S.money<1.1"), "no money, no date")
            await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null;__june.tapAt(150,310)"); await pg.wait_for_timeout(200); it = await pg.evaluate("__june.menu.items.findIndex(i=>/date/i.test(i.label))"); check(it >= 0, "in Interact")
            await pg.evaluate(f"__june.S.money=20;__june.menu.items[{it}].fn(Date.now()+__june.S.debugOffset)"); await pg.wait_for_timeout(200); await shot(pg, "menu"); print(await pg.evaluate("__june.menu.items.map(i=>[i.label,i.price,i.dim])"))
            q = await pg.evaluate("__june.chatPrompt('want to go out?')"); check("DATES HE COULD" in q, "home chat knows the dates"); print(q[q.index("DATES HE COULD"):][:900])
            # he asks in typed chat, then walks out of the room before she's gone: the date still happens
            await pg.evaluate("__june.setSample(async()=>({text:JSON.stringify({beats:[{face:'beaming',say:'The diner? Yes please!'}],date:'diner',action:'none',love:1})}));__june.menu&&(0);__june.dlg.queue=[]"); await pg.evaluate("__june.chatSend('lets go to the diner')"); await pg.wait_for_timeout(500)
            check(await pg.evaluate("__june.S.date&&__june.S.date.id==='diner'"), "chat starts a date"); await pg.evaluate("__june.goTo('kitchen_sink')"); check(await tap_until(pg, "__june.S.date.phase==='at'&&!__june.fade"), "date survives leaving the room"); await pg.context.close()
        await asyncio.gather(*[one(i) for i in list(WHEN)[:4]]); await asyncio.gather(*[one(i) for i in list(WHEN)[4:]], rules()); await br.close()
    print("ALL PASS" if not bad else f"{len(bad)} problems: {bad}")
asyncio.run(main())
