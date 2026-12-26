# Time-of-day lighting, in the real game. python3 tools/light_lab.py outDir "name:act:view:spot:HH:MM[:empty]" ...   (LIGHTGAME=other game folder)
import asyncio, sys, os, time, functools, threading, http.server
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROOT = os.environ.get("LIGHTGAME", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../game"))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("LIGHTPORT", "8791"))), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/index.html?fast"
async def one(ctx, jobs):
    pg = await ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_function("window.__june && window.JuneStage && window.JuneLight !== null")
    await pg.evaluate("(()=>{const w=JuneStage.want; JuneStage.want=(d,u)=>u?w(d,u):null;})()")      # (only what is on screen gets drawn)
    await pg.wait_for_timeout(500)
    try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
    except Exception: pass
    for name, act, view, spot, hh, mm, *rest in jobs:
        empty = bool(rest)
        await pg.evaluate("""([act,view,spot,hh,mm,empty]) => { const j=__june,S=j.S; S.love=50; S.tier=2; S.intro=true;
          let add=0; for(;;add++){ const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+add*60e3); if(d.getDay()===1&&d.getHours()===hh&&d.getMinutes()===mm) break; } S.debugOffset+=add*60e3;
          const now=Date.now()+S.debugOffset, B=j.brain(); B.pos=null; S.mood=null; S.awakeUntil=0; S.greeted='x';
          B.cur= act==='-'?null:{act,view,spot,from:now,until:now+40*60e3,by:'test'}; j.goTo(view); }""", [act, view, spot, int(hh), int(mm), empty])
        t0 = time.time()
        while time.time() - t0 < 25:
            await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null")
            ok = await pg.evaluate("[!!(__june.vis&&__june.vis.mode==='idle'), __june.stageOn(), JuneStage.stats().queue]")
            if empty or (ok[0] and time.time() - t0 > 1.5 and await pg.evaluate("JuneStage.entries().length>0 && JuneStage.entries().every(e=>e.state==='ready'||e.state==='fail') && !(__june.stg && __june.stg.idx < __june.stg.chain.length)")): break
            await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(900); await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null"); await pg.wait_for_timeout(150)
        b = await pg.evaluate("(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()")
        import base64; open(f"{OUT}/{name}.png", "wb").write(base64.b64decode(b.split(",")[1]))
        print(name, ok, await pg.evaluate("[__june.vis&&__june.vis.act,__june.vis&&__june.vis.view]"), errs, flush=True)
    await pg.close()
async def main():
    jobs = [a.split(":") for a in sys.argv[2:]]
    async with async_playwright() as p:
        n = min(3, len(jobs))
        async def grp(i):
            # a kept profile per lane: her drawn frames are saved there, so later runs are quick
            ctx = await p.chromium.launch_persistent_context(f"/tmp/w/prof{i}", executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", viewport={"width": 390, "height": 844}, timezone_id="America/Chicago"); await one(ctx, jobs[i::n]); await ctx.close()
        await asyncio.gather(*[grp(i) for i in range(n)])
asyncio.run(main())
