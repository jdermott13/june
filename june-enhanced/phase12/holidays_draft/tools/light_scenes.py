# the special scenes in evening/night light: one still each. python3 tools/light_scenes.py outDir
import asyncio, sys, os, functools, threading, http.server, base64, time
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../game")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8821), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
ALL = [("perch", "kitchen_sink", "stand", "perch"), ("kneel", "living_couch", "stand", "kneel"), ("kiss", "dining", "stand", "kiss"),
     ("tsway", "living_couch", "stand", "tsway"), ("bend", "dining", "stand", "bend"), ("slip", "bedroom_dresser", "stand", "slip"),
     ("aftera", "living_couch", "stand", "aftera"), ("strap", "living_radio", "stand", "strap"), ("rummy", "living_couch", "sit", None)]      # rummy last: she stays at the table
J = [j for j in ALL if len(sys.argv) < 3 or j[0] in sys.argv[2].split(",")]
SHOT = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
async def lane(b, jobs):
    pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto("http://127.0.0.1:8821/index.html?fast"); await pg.wait_for_function("window.__june && JuneLight.on"); await pg.wait_for_timeout(400)
    await pg.evaluate("""()=>{const w=JuneStage.want; JuneStage.want=(d,u)=>u?w(d,u):null; const S=__june.S; S.love=95;S.tier=3;S.intro=true;S.greeted='x'; const n=document.getElementById('nameFirst'); if(n){n.value='Tom';document.getElementById('nameSave').click();}
      let add=0; for(;;add+=5){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+add*60e3); if(d.getDay()===1&&d.getHours()===20&&d.getMinutes()>=30)break;} S.debugOffset+=add*60e3; const now=Date.now()+S.debugOffset; S.outfitReq={oid:'housedress',until:now+9e8}; for (const k of ['flowers','chocolates']) (S.giftAt=S.giftAt||{})[k]=now; S.gifts.record=2; S.gifts.perfume=1; S.gifts.ribbon=1; S.gifts.note=2; }""")
    for name, view, spot, fx in jobs:
        await pg.evaluate("([v])=>{const j=__june,now=Date.now()+j.S.debugOffset; j.S.called={view:v,until:now+9e6}; j.clearPose(); j.goTo(v);}", [view])
        await pg.wait_for_timeout(1200)
        await pg.evaluate("f=>{ __june.dlg.queue=[];__june.dlg.cur=null; f?__june.fx(f):__june.rummyStart(); }", fx)
        t0 = time.time()
        while time.time() - t0 < 22:
            await pg.wait_for_timeout(500)
            if await pg.evaluate("!!(__june.stg && JuneStage.want(__june.stg.d,true) && __june.stg.idx >= __june.stg.chain.length)"): break
        await pg.wait_for_timeout(700)
        open(f"{OUT}/{name}.png", "wb").write(base64.b64decode((await pg.evaluate(SHOT)).split(",")[1]))
        print(name, round(time.time() - t0), await pg.evaluate("__june.stg && __june.stg.d.move"), errs, flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        await asyncio.gather(*[lane(b, J[k::3]) for k in range(3)]); await b.close()
asyncio.run(main())
