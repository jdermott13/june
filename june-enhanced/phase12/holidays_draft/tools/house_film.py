"""HOOK env: js run every step with t (seconds).
Films one activity in the real game: python3 tools/house_film.py out.png act view spot HH seconds [step ms] [outfit] (frames = strip; also out.gif)"""
import asyncio, sys, os, functools, threading, http.server, base64, io, time
from playwright.async_api import async_playwright
from PIL import Image
out, act, view, spot, hh, secs = sys.argv[1:7]; step = int(sys.argv[7]) if len(sys.argv) > 7 else 250; outfit = sys.argv[8] if len(sys.argv) > 8 else ""
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
port = int(os.environ.get("FILMPORT", "8811"))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=236;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);const j=__june;return [c.toDataURL(),j.vis&&[Math.round(j.vis.at?j.vis.at.x:-1),j.vis.mode],j.stg&&j.stg.d.move,j.wash&&[j.wash.n,j.wash.heap,j.wash.hold,j.wash.face,j.wash.dir].join('/')]})()"
async def main():
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(f"/tmp/w/film{port}", executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", viewport={"width": 390, "height": 844}, timezone_id="America/Chicago")
        await (await ctx.new_cdp_session(ctx.pages[0])).send("Network.clearBrowserCache"); pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate("""([act,view,spot,hh,outfit])=>{const j=__june,S=j.S;S.love=95;S.intro=true;S.enh.name="Tom";let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===1&&d.getHours()===hh)break}S.debugOffset+=a*60e3;S.mood=null;S.greeted='x';
          const now=Date.now()+S.debugOffset;if(outfit){S.outfitReq={oid:outfit,until:now+9e12};S.dare={oid:outfit,until:now+9e12}}j.brain().pos=null;j.brain().cur={act,view,spot,from:now,until:now+40*60e3,by:'test'};j.goTo(view)}""", [act, view, spot, int(hh), outfit])
        if os.environ.get("INIT"): await pg.wait_for_timeout(700); await pg.evaluate(os.environ["INIT"])
        t = time.time()
        while time.time() - t < float(os.environ.get('PRE','60')):             # drawn first, so the film shows the move and not the wait
            await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null")
            if time.time() - t > 2 and await pg.evaluate("JuneStage.entries().filter(e=>e.state!=='ready'&&e.state!=='fail').length") == 0: break
            await pg.wait_for_timeout(300)
        print("ready after", round(time.time() - t, 1), await pg.evaluate("JuneStage.entries().filter(e=>e.state!=='ready').map(e=>e.key.split('|').slice(1,3).join('|')+' '+e.state+(e.err||'')).join(', ')"))
        fr, last, t0 = [], None, time.time()
        while time.time() - t0 < float(secs):
            t1 = time.time(); await pg.evaluate("t=>{if(!window.__keep){__june.dlg.queue=[];__june.dlg.cur=null}" + os.environ.get("HOOK", "") + "}", t1 - t0); r = await pg.evaluate(GRAB)
            fr.append(Image.open(io.BytesIO(base64.b64decode(r[0].split(",")[1]))).convert("RGB"))
            if r[1:] != last and (last is None or r[2] != last[1] or r[3] != last[2]): print(len(fr) - 1, round(t1 - t0, 1), r[1:])
            last = r[1:]; await pg.wait_for_timeout(max(1, step - (time.time() - t1) * 1000))
        print(len(fr), "frames; errors", errs); await ctx.close()
        n = 10; o = Image.new("RGB", (180 * n, 236 * -(-len(fr) // n)))
        for i, m in enumerate(fr): o.paste(m, (i % n * 180, i // n * 236))
        o.save(out); fr[0].resize((360, 472), 0).save(out[:-4] + ".gif", save_all=True, append_images=[f.resize((360, 472), 0) for f in fr[1:]], duration=step, loop=0)
asyncio.run(main())
