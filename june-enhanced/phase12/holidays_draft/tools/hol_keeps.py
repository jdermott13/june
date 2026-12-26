"""Keepsakes: earn each one the way you would in the game, then look in the sewing room. python3 tools/hol_keeps.py <game> <out>"""
import asyncio, sys, re, os, base64, functools, threading, http.server
from playwright.async_api import async_playwright
SET = re.search(r'SET = """(.*?)"""', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hol_play.py")).read(), re.S).group(1); SET = "(a)=>{const K=(__june.S.hol||{}).keep;const r=(" + SET + ")(a);__june.S.hol=__june.S.hol||{said:{},mid:0,eggs:null};if(K)__june.S.hol.keep=K;return r}"; game, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=game)); threading.Thread(target=srv.serve_forever, daemon=True).start()
WHAT = [("newyear", (2026,12,31,18,10,0), "dining", "act", "Toast the New Year"), ("valentine", (2027,2,14,18,30,0), "dining", "give", "A valentine card"), ("birthday", (2027,6,9,18,10,0), "dining", "act", "Light her birthday candles"),
        ("july4", (2027,7,4,21,0,0), "backyard", "touch", "Hold her hand under the fireworks"), ("halloween", (2027,10,31,19,40,0), "porch", "act", "Give out candy together"), ("anniversary", (2027,11,10,18,30,0), "dining", "act", "Cut the cake together"), ("thanksgiving", (2027,11,25,15,20,0), "dining", "act", "Carve the turkey")]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june&&window.JuneStage&&__june.S")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        async def shot(n): open(f"{out}/{n}.png", "wb").write(base64.b64decode((await pg.evaluate("()=>document.querySelector('canvas').toDataURL()")).split(",")[1]))
        said = "()=>{const d=__june.dlg;return [d.cur,...d.queue].filter(Boolean).map(x=>x.t)}"
        await pg.evaluate("()=>{__june.S.hol={said:{},mid:0,eggs:null}}")
        async def look(n):
            await pg.evaluate("()=>__june.goTo('porch')"); await pg.wait_for_timeout(400)
            await pg.evaluate(SET, [2027, 12, 1, 15, 0, 0, "study", ""]); await pg.evaluate("()=>{__june.dlg.queue=[];__june.dlg.cur=null;__june.S.called={view:'study',until:Date.now()+__june.S.debugOffset+3600e3}}")
            for _ in range(80):
                await pg.wait_for_timeout(500)
                if await pg.evaluate("()=>{const j=__june;return j.vis&&j.vis.view==='study'&&j.vis.mode==='idle'&&!!j.stg}"): break
            await pg.evaluate("()=>{__june.dlg.queue=[];__june.dlg.cur=null}"); await pg.wait_for_timeout(400); await shot(n)
            r = await pg.evaluate("()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width/180]}"); await pg.mouse.click(r[0] + 74 * r[2], r[1] + 60 * r[2]); await pg.wait_for_timeout(300); await pg.mouse.click(r[0] + (50 if "full" in n else 90) * r[2], r[1] + (150 if "full" in n else 70) * r[2]); await pg.wait_for_timeout(500); await shot(n + "_tap")
            print(n, "look:", await pg.evaluate("""()=>{const j=__june;j.dlg.queue=[];j.dlg.cur=null;j.openMenu('act',true);const i=j.menu&&j.menu.items.find(i=>/keepsakes/.test(i.label));if(!i)return 'NO ITEM '+(j.menu&&j.menu.items.map(i=>i.label));i.fn(Date.now()+j.S.debugOffset);const d=j.dlg;return [d.cur,...d.queue].filter(Boolean).map(x=>x.t)}""")); await pg.wait_for_timeout(1500); await shot(n + "_look")
        for k, t, v, m, label in (WHAT if len(sys.argv) < 4 else WHAT[:1]):
            await pg.evaluate(SET, [*t, v, ""])
            for _ in range(80):
                await pg.wait_for_timeout(500)
                if await pg.evaluate("()=>{const j=__june;return j.vis&&j.vis.view===j.S.view&&j.vis.mode==='idle'&&!!j.stg}"): break
            r = await pg.evaluate("""([m,l])=>{const j=__june;j.dlg.queue=[];j.dlg.cur=null;j.menu=null;j.openMenu(m,true);const i=j.menu&&j.menu.items.find(i=>i.label===l);if(!i)return 'NO ITEM '+(j.menu&&j.menu.items.map(i=>i.label));i.fn(Date.now()+j.S.debugOffset);const d=j.dlg;return [d.cur,...d.queue].filter(Boolean).map(x=>x.t)}""", [m, label])
            await pg.wait_for_timeout(600); await shot("earn_" + k); print(k, r, "|", await pg.evaluate("()=>Object.keys(__june.S.hol.keep||{}).join()"))
            if k in ("newyear", "birthday"): await look("case_" + k)
        await pg.evaluate("()=>{const K=__june.S.hol.keep;for(const k of 'valentine birthday july4 halloween anniversary thanksgiving'.split(' '))K[k]=K[k]||{at:Date.now(),up:0};K.easter={at:Date.now(),up:0};K.christmas={at:Date.now(),up:0}}"); await look("case_full"); await look("case_full2")
        print(await pg.evaluate("()=>__june.holText()")); print("errors", errs[:5]); await b.close()
asyncio.run(main())
