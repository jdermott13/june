"""The Easter egg hunt played by tapping: five rooms, the last egg's prize, and the free date. python3 tools/hol_eggs.py <game> <out>"""
import asyncio, sys, re, os, base64, functools, threading, http.server
from playwright.async_api import async_playwright
SET = re.search(r'SET = """(.*?)"""', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hol_play.py")).read(), re.S).group(1); game, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=game)); threading.Thread(target=srv.serve_forever, daemon=True).start()
EGGS = [("backyard", 120, 166), ("porch", 102, 182), ("living_couch", 80, 186), ("kitchen_sink", 58, 112), ("bedroom_dresser", 33, 47)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june&&window.JuneStage&&__june.S")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        async def shot(n): open(f"{out}/{n}.png", "wb").write(base64.b64decode((await pg.evaluate("()=>document.querySelector('canvas').toDataURL()")).split(",")[1]))
        await pg.evaluate(SET, [2027, 3, 28, 14, 30, 0, "backyard", ""]); await pg.evaluate("()=>{__june.S.hol={said:{'2027easter':1},mid:0,eggs:null}}")
        for i, (v, x, y) in enumerate(EGGS):
            await pg.evaluate("v=>{__june.dlg.queue=[];__june.dlg.cur=null;__june.goTo(v)}", v); await pg.wait_for_timeout(900); await shot(f"egg{i}")
            r = await pg.evaluate("()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width/180]}"); await pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2]); await pg.wait_for_timeout(300); print(v, await pg.evaluate("()=>JSON.stringify(__june.S.hol.eggs)"))
        print("treat", await pg.evaluate("()=>[__june.S.hol.treat,__june.planNow().view]")); await pg.evaluate("()=>__june.goTo(__june.planNow().view)")
        await pg.wait_for_timeout(2500)
        for k in range(12):
            await pg.wait_for_timeout(1300); print("she says:", await pg.evaluate("()=>[__june.dlg.cur&&__june.dlg.cur.t,__june.dlg.queue.length,__june.stg&&__june.stg.d.move]")); await shot(f"prize{k}")
            await pg.evaluate("()=>{const c=document.querySelector('canvas').getBoundingClientRect()}"); await pg.mouse.click(r[0] + 90 * r[2], r[1] + 285 * r[2])
            if k > 2 and not await pg.evaluate("()=>!!__june.dlg.cur"): break
        await pg.evaluate("()=>{__june.dlg.queue=[];__june.dlg.cur=null;__june.openMenu('act',true);const i=__june.menu.items.find(i=>/date/i.test(i.label));i.fn(Date.now()+__june.S.debugOffset)}"); await pg.wait_for_timeout(300)
        print("dates", await pg.evaluate("()=>__june.menu&&__june.menu.items.map(i=>i.label+' '+(i.price||'free'))")); m = await pg.evaluate("()=>{const j=__june,m=j.S.money,i=j.menu.items.find(i=>!i.dim&&!/walk/i.test(i.label));i.fn(Date.now()+j.S.debugOffset);return [m,j.S.money,i.label,j.S.hol.treat,j.S.date&&j.S.date.id]}"); print("before, after, date, treat left:", m)
        print("keeps", await pg.evaluate("()=>{const a=Object.keys(__june.S.hol.keep||{}).join();return a}")); await pg.reload(); await pg.wait_for_function("window.__june&&__june.S&&__june.S.hol"); print("after reload", await pg.evaluate("()=>Object.keys(__june.S.hol.keep||{}).join()")); print("errors", errs[:5]); await b.close()
asyncio.run(main())
