"""The rest of the house (22 Dec): walks in the real game. python3 tools/house_walk.py outDir   (LIGHTGAME=game folder)
Plays trips between spots, checks she never jumps (more than 6 px between two 100 ms looks) and never crosses a table, and saves strips."""
import asyncio, sys, os, functools, threading, http.server, base64, io
from playwright.async_api import async_playwright
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
TRIPS = {  # room: spots in turn ("@view" = she leaves for another room, "!" = she goes to change)
  "study": ["stand", "sit", "shelf", "sit", "stand", "sit", "!", "@porch"], "dining": ["stand", "sit", "stand", "sit", "@study"],
  "living_couch": ["stand", "sit", "sit_B", "stand", "@kitchen_sink"], "kitchen_stove": ["stove", "stand", "stove", "@dining"], "bedroom_dresser": ["stand", "mirror", "@bedroom_bed"],
  "porch": ["stand", "sit", "stand", "@bathroom"], "backyard": ["line", "sit", "stand", "line", "@study"], "bathroom": ["bathmirror", "stand", "bathmirror", "@backyard"] }
LINE = {"study": (102, 206), "dining": (64, 204)}
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=236;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
async def one(b, view, trip):
    ctx = await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago"); pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage")
    try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
    except Exception: pass
    await pg.evaluate("""view=>{const j=__june,S=j.S;S.love=50;S.intro=true;let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===1&&d.getHours()===14)break}S.debugOffset+=a*60e3;S.mood=null;S.greeted='x';j.brain().off=false;j.goTo(view)}""", view)
    shots, bad, prev, log = [], [], None, []
    for step in trip:
        if step == "!": await pg.evaluate("__june.changeInto ? __june.changeInto('sunday_navy',Date.now()+__june.S.debugOffset,[['happy','x','']],null) : 0")
        else: await pg.evaluate("([v,s])=>{const n=Date.now()+__june.S.debugOffset;__june.brain().pos={view:v,spot:s,until:n+9e6,doing:'x'}}", [step[1:], "stand"] if step[0] == "@" else [view, step])
        still = 0; path = []; prev = None
        for i in range(260):
            s = await pg.evaluate("(()=>{const j=__june;j.dlg.queue=[];j.dlg.cur=null;const v=j.vis;return v?[v.mode,v.mode==='idle'?(v.at?v.at.x:-1):v.x,v.mode==='idle'?(v.at?v.at.f:-1):v.feet,v.spot||'',!!(j.stg&&j.stg.idx<j.stg.chain.length),performance.now(),j.stg&&j.stg.d.move]:null})()")
            if s is None:
                if step[0] == "@": break
            elif s[1] >= 0:
                if prev and (abs(s[1]-prev[1]) + abs(s[2]-prev[2])) > 6 + (s[5]-prev[5]) * .06: bad.append((step, prev[:4], s[:4]))
                if view in LINE and s[2] < LINE[view][1] - 1 and s[1] > LINE[view][0] - 8 and prev and abs(s[2]-prev[2]) > 1.5: bad.append(("table", step, prev[:4], s[:4]))
                if not path or abs(path[-1][0]-s[1]) + abs(path[-1][1]-s[2]) > 14: path.append((round(s[1]), round(s[2]), s[6]))
                still = still + 1 if prev and prev[1:3] == s[1:3] and s[0] == "idle" and not s[4] else 0
                prev = s
                if still > 12: break
            if i % 6 == 0 and len(shots) < 60: shots.append(await pg.evaluate(GRAB))
            await pg.wait_for_timeout(100)
        log.append((step, path))
    im = [Image.open(io.BytesIO(base64.b64decode(x.split(",")[1]))).convert("RGB") for x in shots]
    n = 12; o = Image.new("RGB", (180 * n, 236 * -(-len(im) // n)))
    for i, m in enumerate(im): o.paste(m, (i % n * 180, i // n * 236))
    o.save(f"{OUT}/{view}.png"); print(view, "JUMPS/CROSSINGS:", bad, "errors:", errs)
    for l in log: print("   ", l)
    await ctx.close()
TRIPS = {k: v for k, v in TRIPS.items() if k in sys.argv[2:]} if len(sys.argv) > 2 else TRIPS
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pick = sys.argv[2:] or list(TRIPS); await asyncio.gather(*[one(b, v, TRIPS[v]) for v in pick]); await b.close()
asyncio.run(main())
