"""A private outfit outside because he asked (22 Dec), in the real game with made-up replies. python3 tools/dare_test.py outDir"""
import asyncio, sys, os, functools, threading, http.server, base64, json
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8813), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
SET = """([view,spot,hh,love])=>{const j=__june,S=j.S;S.love=love;S.intro=true;S.enh.name="Tom";let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===1&&d.getHours()===hh)break}S.debugOffset+=a*60e3;S.mood=null;S.greeted='x';S.called=null;S.outfitReq=null;S.dare=null;S.dareAfter=0;
 if(!(S.lg&&S.lg.owned))S.lg=null;const L=j.lg();const K=Object.keys(LINGERIE.sets);if(!L.owned.length){L.owned.push(K[0]);L.wearing=K[0]} j.brain().pos={view,spot,until:Date.now()+S.debugOffset+9e6,doing:'x'};j.goTo(view)}"""
ST = "(()=>{const j=__june;return {view:j.vis&&j.vis.view,mode:j.vis&&j.vis.mode,outfit:j.vis&&j.vis.outfit,dare:!!j.S.dare,said:[...(j.dlg.cur?[j.dlg.cur.t||j.dlg.cur.text||JSON.stringify(j.dlg.cur).slice(0,90)]:[]),...j.dlg.queue.map(q=>q.t||q.text||'')].join(' | ').slice(0,420)}})()"
async def main():
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context("/tmp/w/dare", executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", viewport={"width": 390, "height": 844}, timezone_id="America/Chicago")
        pg = await ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8813/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        async def wait(js, n=90):
            for _ in range(n):
                if await pg.evaluate(js): return True
                await pg.wait_for_timeout(200)
            return False
        async def shot(n):
            open(f"{OUT}/{n}.png", "wb").write(base64.b64decode((await pg.evaluate(GRAB)).split(",")[1]))
        async def chat(msg, **k):
            j = dict(beats=[dict(face="bashful", gesture="none", say="Oh, you terrible man. Yes.")], action="none", outfit="none", move="none", activity="none", body="none", new_move="none", love=0, bold=False, remember=None); j.update(k)
            await pg.evaluate("([m,t])=>{__june.setSample(async()=>({text:t}));__june.dlg.queue=[];__june.dlg.cur=null;__june.chat(m)}", [msg, json.dumps(j)]); await pg.wait_for_timeout(700)
        lists = "(()=>{const t=__june.chatPrompt('x');return [t.split('come back changed)')[1].split('PLACES')[0].trim().split('\\n').map(x=>x.slice(2).split(':')[0]).join(' '), (t.match(/- You are (OUTDOORS|in a private)[^\\n]*/)||[''])[0]]})()"
        for love in (20, 60, 95):
            await pg.evaluate(SET, ["porch", "stand", 14, love]); await wait("!!__june.vis"); await pg.wait_for_timeout(400); print("love", love, await pg.evaluate(lists))
        await chat("wear your lingerie out here", outfit="lingerie"); print("asked", await pg.evaluate(ST))
        await wait("__june.vis&&__june.vis.mode==='out'"); await wait("__june.vis&&__june.vis.mode==='idle'&&!!__june.S.dare", 250); await pg.wait_for_timeout(800); print("back", await pg.evaluate(ST))
        await wait("JuneStage.entries().every(e=>e.state==='ready')||!__june.stageHeld", 5); await shot("porch0"); await pg.wait_for_timeout(5000); await shot("porch"); print((await pg.evaluate(lists))[1][:200])
        await chat("go in", move="living_couch.stand"); await wait("__june.vis&&__june.vis.mode==='out'"); await wait("!__june.vis", 120); await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null;__june.goTo('living_couch')"); await pg.wait_for_timeout(500); print("indoors", await pg.evaluate(ST))
        await chat("go outside like that", move="backyard.stand"); await wait("!__june.vis", 120); await pg.evaluate("__june.goTo('backyard')"); await pg.wait_for_timeout(400); print("outside without bold", await pg.evaluate(ST))
        await chat("in", move="living_couch.stand"); await wait("!__june.vis", 120); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(500)
        await chat("go outside just like that", move="backyard.stand", bold=True); await wait("!__june.vis", 120); await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null;__june.goTo('backyard')"); await pg.wait_for_timeout(500); print("outside, bold", await pg.evaluate(ST)); await pg.wait_for_timeout(4000); await shot("yard")
        print("errors", errs); await ctx.close()
asyncio.run(main())
