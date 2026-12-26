"""python dates_film.py <game dir> <out dir> <place:ms,ms,...> ...   the date pictures at exact moments, from the real game (contact sheet per place)"""
import asyncio, base64, functools, http.server, io, os, sys, threading
from PIL import Image
from playwright.async_api import async_playwright
G, OUT = sys.argv[1:3]; JOBS = [(a.split(":")[0], [int(v) for v in a.split(":")[1].split(",")]) for a in sys.argv[3:]]; os.makedirs(OUT, exist_ok=True)
SET = open(os.path.dirname(os.path.abspath(__file__)) + "/dates_test.py").read().split('SET = """')[1].split('"""')[0]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=G)); threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); c = await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago", service_workers="block"); pg = await c.new_page(); pg.on("pageerror", lambda e: print("ERR", e))
        await pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html?fast" + ("#say" if os.environ.get("SAY") else "")); await pg.wait_for_function("window.__june&&__june.S&&__june.vis!==undefined"); await pg.wait_for_timeout(1200)
        try: await pg.fill("#nameFirst", "Tom", timeout=800); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate(SET, [5, 20, 85]); await pg.wait_for_function("__june.dateWhy('drivein')===null", timeout=8000)
        for n, ts in JOBS:
            await pg.wait_for_function("n=>__june.dateReady(n)", arg=n, timeout=90000)          # her movements, drawn by the game itself
            ims = await pg.evaluate("""([n,ts])=>{const j=__june,old=j.S.date;j.S.date={id:n,phase:'at',t0:0,at:1,done:[]};const q=[j.dlg.cur,j.dlg.face,j.dlg.queue];j.dlg.cur=null;j.dlg.face=null;j.dlg.queue=[];const cv=document.querySelector('#screen');
              const o=ts.map((t,i)=>{const say=(location.hash==='#say')&&i/ts.length>.35&&i/ts.length<.75;j.dlg.cur=say?{who:'June',face:'happy',t:'...'}:null;if(j.dlg.cur)j.dlg.shown=3;j.drawDate(t);return cv.toDataURL('image/png')});j.S.date=old;[j.dlg.cur,j.dlg.face,j.dlg.queue]=q;return o}""", [n, ts])
            if len(ts) > 12: os.makedirs(f"{OUT}/{n}", exist_ok=True); [open(f"{OUT}/{n}/{i:03d}.png", "wb").write(base64.b64decode(q.split(",")[1])) for i, q in enumerate(ims)]; continue      # a film: every moment on its own
            I = [Image.open(io.BytesIO(base64.b64decode(i.split(",")[1]))).convert("RGB") for i in ims]; k = I[0].width / 180; I = [i.crop((0, round(22 * k), i.width, round(236 * k))).resize((360, 428), 0) for i in I]; r = min(4, len(I)); v = Image.new("RGB", (r * 372, -(-len(I) // r) * 440))
            for i, m in enumerate(I): v.paste(m, (i % r * 372, i // r * 440))
            v.save(f"{OUT}/{n}.png")
        await b.close()
asyncio.run(main())
