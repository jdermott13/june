"""python dates_moves.py <game dir> <out dir> <place> <move,move,...>   asks for her moves on a date in the running game (made-up chat replies) and photographs them; prints what happened"""
import asyncio, functools, http.server, io, json, os, sys, threading
from PIL import Image
from playwright.async_api import async_playwright
G, OUT, ID, MOVES = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True); SET = open(os.path.dirname(os.path.abspath(__file__)) + "/dates_test.py").read().split('SET = """')[1].split('"""')[0]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=G)); threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); c = await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago", service_workers="block"); pg = await c.new_page(); pg.on("pageerror", lambda e: print("ERR", e))
        await pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html?fast"); await pg.wait_for_function("window.__june&&__june.S&&__june.vis!==undefined"); await pg.wait_for_timeout(1200)
        try: await pg.fill("#nameFirst", "Tom", timeout=800); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate(SET, [5, 20, 85]); await pg.wait_for_function("__june.dateWhy('drivein')===null", timeout=8000)
        await pg.evaluate("n=>{const j=__june;j.vis=null;j.S.date={id:n,phase:'at',t0:Date.now(),at:1,done:[]};j.dlg.cur=null;j.dlg.queue=[]}", ID); 
        for _ in range(60):
            if await pg.evaluate("n=>!!__june.dateBody", ID): break
            await pg.wait_for_timeout(1000)
        else: print("STATE", await pg.evaluate("JSON.stringify([__june.S.date,JuneStage.stats(),JuneStage.entries()])"))
        print(ID, "can:", ", ".join(q[0] for q in await pg.evaluate("__june.dateMoves()"))); rows = []
        cv = await pg.query_selector("#screen")
        for m in MOVES.split(","):
            await pg.evaluate("m=>{__june.setSample(async q=>{window.__q=q;return {text:JSON.stringify({beats:[{face:'happy',say:'Like this?'}],body:m,love:0})}});__june.dateChat('do it')}", m); shots = []
            try: await pg.wait_for_function("__june.dateBody&&__june.dateBody.mode==='act'", timeout=29000, polling=30)
            except Exception: print(m, "-> not played", await pg.evaluate("[__june.dateLine,__june.dateBody&&__june.dateBody.mode]")); continue
            names = []
            for _ in range(60):
                st = await pg.evaluate("[__june.dateBody.mode,__june.dateBody.name,__june.dateBody.up,__june.dateLine.length]"); shots.append(await cv.screenshot())
                if st[1] and (not names or names[-1] != st[1]): names.append(st[1])
                if st[0] != "act" and not st[3]: break
                await pg.wait_for_timeout(120)
            print(m, "-> played", names, "standing" if st[2] else "", len(shots), "shots"); rows.append(shots); await pg.evaluate("__june.dlg.cur=null;__june.dlg.queue=[]")
        q = await pg.evaluate("window.__q&&(typeof __q==='string'?__q:JSON.stringify(__q))"); i = (q or "").find("YOUR BODY"); print(q[i:i + 300] if i >= 0 else "NO BODY TEXT"); await b.close()
        n = 8; v = Image.new("RGB", (n * 186, len(rows) * 224)); 
        for r, S in enumerate(rows):
            for j in range(n): m = Image.open(io.BytesIO(S[round(j * (len(S) - 1) / (n - 1))])).convert("RGB"); k = m.width / 180; v.paste(m.crop((0, round(22 * k), m.width, round(236 * k))).resize((180, 214)), (j * 186, r * 224))
        v.save(f"{OUT}/moves_{ID}.png")
asyncio.run(main())
