"""Holidays: what her prompts say on each day, the lines for gifts, eggs, the day before and missed midnight, Settings dates, and a reload. python3 tools/hol_talk.py <game>"""
import asyncio, sys, json, functools, threading, http.server, re, os
from playwright.async_api import async_playwright
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hol_play.py")).read(); SET = re.search(r'SET = """(.*?)"""', src, re.S).group(1)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=sys.argv[1])); threading.Thread(target=srv.serve_forever, daemon=True).start()
DAYS = {"nye": (2026,12,31,18,10,0), "past12": (2027,1,1,0,20,0), "newyear": (2027,1,1,18,10,0), "val_eve": (2027,2,13,18,10,0), "val": (2027,2,14,18,10,0), "bday": (2027,6,9,18,10,0), "ann_eve": (2027,11,9,18,10,0), "easter": (2027,3,28,18,10,0), "july4": (2027,7,4,18,10,0), "hall_week": (2027,10,28,18,10,0), "hall": (2027,10,31,18,10,0), "thanks": (2027,11,25,15,20,0), "plain": (2027,8,18,18,10,0)}
SAID = "()=>{const D=__june.dlg;return [D.cur&&D.cur.t].concat(D.queue.map(q=>q.t)).filter(Boolean)}"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg = await (await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago")).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        async def up():
            await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage && window.__june.S")
            try: await pg.fill("#nameFirst", "Tom", timeout=1200); await pg.click("#nameSave")
            except Exception: pass
        await up()
        for n, t in ([] if "settings" in sys.argv else DAYS.items()):
            await pg.evaluate(SET, [*t, "HER", ""])
            for _ in range(16):
                if await pg.evaluate("()=>!!__june.vis&&__june.vis.mode==='idle'"): break
                await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(700)
            r = await pg.evaluate("()=>{const j=__june,t=j.holText(),c=j.chatPrompt?j.chatPrompt('hello'):'';return {id:j.holState().id,outfit:j.vis&&j.vis.outfit,text:t,inChat:!t||c.includes(t.slice(0,60)),wear:(c.match(/- Wearing: [^;]*/)||[''])[0]}}"); r["said"] = await pg.evaluate(SAID); print(n, json.dumps(r), flush=True)
        # eggs
        await pg.evaluate(SET, [2027,3,28,14,0,0,"backyard",""]); await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{for(let i=0;i<5;i++)__june.holFind(i)}"); await pg.wait_for_timeout(500); print("eggs", await pg.evaluate("()=>JSON.stringify(__june.S.hol.eggs)"), await pg.evaluate("()=>__june.holText()"))
        # settings: move her birthday, and it survives a reload
        await pg.evaluate(SET, [2027,8,18,18,10,0,"HER",""])          # (SET clears S.hol, so the date is changed after it)
        bx = await pg.evaluate("()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x+r.width*171/180,r.y+r.width*9/180]}"); await pg.mouse.click(*bx); await pg.wait_for_timeout(500); print("settings open:", await pg.evaluate("()=>!document.getElementById('settings').hidden"))
        await pg.evaluate("()=>{const M=document.getElementById('birthdayM'),D=document.getElementById('birthdayD');M.value='8';M.dispatchEvent(new Event('change',{bubbles:true}));D.value='18';D.dispatchEvent(new Event('change',{bubbles:true}))}")
        print("birthday moved to Aug 18:", await pg.evaluate("()=>__june.holState().id")); await pg.evaluate("()=>__june.save&&__june.save()"); await up(); print("after reload:", await pg.evaluate("()=>__june.holState().id"), await pg.evaluate("()=>JSON.stringify(__june.S.hol).slice(0,200)"))
        print("errors", errs[:6]); await b.close()
asyncio.run(main())
