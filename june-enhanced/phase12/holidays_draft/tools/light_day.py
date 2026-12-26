# a whole day of light in one room, in the real game. python3 tools/light_day.py outDir view port [stepMinutes]
import asyncio, sys, os, functools, threading, http.server, base64
from playwright.async_api import async_playwright
OUT, VIEW, PORT = sys.argv[1], sys.argv[2], int(sys.argv[3]); STEP = int(sys.argv[4]) if len(sys.argv) > 4 else 10; os.makedirs(OUT, exist_ok=True)
ROOT = os.environ.get("LIGHTGAME", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../game"))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
GO = """([v,m]) => { const j=__june,S=j.S; let add=0; const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset); const base=new Date(d); base.setHours(0,0,0,0); if(!window.__d0){ while(base.getDay()!==1) base.setDate(base.getDate()+1); window.__d0=base.getTime(); }
  S.debugOffset += window.__d0+m*60e3-d.getTime(); const now=Date.now()+S.debugOffset; S.called={view:v,until:now+9e8}; S.awakeUntil=now+9e8; S.outfitReq={oid:'housedress',until:now+9e8}; S.mood=null; S.greeted='x'; j.dlg.queue=[]; j.dlg.cur=null; }"""
SHOT = "(()=>{__june.dlg.queue=[];__june.dlg.cur=null;const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage"); await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{const w=JuneStage.want; JuneStage.want=(d,u)=>u?w(d,u):null; const S=__june.S; S.love=50;S.tier=2;S.intro=true; const n=document.getElementById('nameFirst'); if(n){n.value='Tom';document.getElementById('nameSave').click();}}")
        await pg.evaluate(GO, [VIEW, 720]); await pg.evaluate("v=>__june.goTo(v)", VIEW)
        for i in range(60):
            await pg.wait_for_timeout(300)
            if await pg.evaluate("!!(__june.stg && JuneStage.entries().some(e=>e.state==='ready'&&/\\|(idle|stand_B)\\|/.test(e.key)) && JuneStage.stats().queue===0)"): break
        await pg.wait_for_timeout(500)
        for m in range(360, 1440, STEP):
            await pg.evaluate(GO, [VIEW, m]); await pg.wait_for_timeout(700 if m == 360 else 110)
            open(f"{OUT}/{m//60:02d}{m%60:02d}.png", "wb").write(base64.b64decode((await pg.evaluate(SHOT)).split(",")[1]))
        print(VIEW, i, errs); await b.close()
asyncio.run(main())
