"""The rest of the house (22 Dec): chat, menus and outfits outdoors, and the porch rocker, in the real game with made-up replies. python3 tools/house_chat.py outDir"""
import asyncio, sys, os, functools, threading, http.server, base64, json
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=236;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
SET = """([view,spot,day,hh,love])=>{const j=__june,S=j.S;S.love=love;S.intro=true;S.enh=S.enh||{};S.enh.name="Tom";let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===day&&d.getHours()===hh)break}S.debugOffset+=a*60e3;S.mood=null;S.greeted='x';S.called=null;
 j.brain().pos={view,spot,until:Date.now()+S.debugOffset+9e6,doing:'x'};j.goTo(view)}"""
async def ready(pg):
    for i in range(80):
        if await pg.evaluate("__june.dlg.queue=[],__june.dlg.cur=null,!!(__june.vis&&__june.vis.mode==='idle'&&__june.stg&&__june.stg.idx>=__june.stg.chain.length&&!/walk/.test(__june.stg.d.move)&&JuneStage.stats().queue===0)"): break
        await pg.wait_for_timeout(250)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await (await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago")).new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        async def look(tag):
            r = await pg.evaluate("""()=>{const j=__june,t=j.chatPrompt('hello'),pick=(a,b)=>t.split(a)[1].split(b)[0].trim().split('\\n').map(x=>x.replace(/^- /,'').split(':')[0]);
              return {outfit:j.vis&&j.vis.outfit,where:t.match(/- You are in .*|- You are on .*/)[0].slice(0,150),body:(t.match(/BODY RIGHT NOW: [^.]*/)||[''])[0].slice(0,160),out:/OUTDOORS/.test(t),acts:pick('after your words)','OUTFITS').join(' '),outfits:pick('come back changed)','PLACES').join(' '),moves:pick('only when it fits)','(If he').join(' ')}}""")
            print(tag, json.dumps(r)[:1500])
        await pg.evaluate("__june.S.outfitReq={oid:'nightgown',until:Date.now()+9e12}")
        for tag, v, s, hh in (("porch night, asked into nightie", "porch", "sit", 21), ("backyard afternoon", "backyard", "stand", 14), ("bathroom night", "bathroom", "stand", 21), ("study", "study", "sit", 14)):
            await pg.evaluate(SET, [v, s, 1, hh, 95]); await ready(pg); await look(tag)
        await pg.evaluate("__june.S.outfitReq=null"); await pg.evaluate(SET, ["porch", "stand", 1, 14, 95]); await ready(pg)
        async def chat(msg, **k):
            j = dict(beats=[dict(face="happy", gesture="none", say="All right, dear.")], action="none", outfit="none", move="none", activity="none", body="none", new_move="none", love=0, remember=None); j.update(k)
            await pg.evaluate("([m,t])=>{window.__calls=0;__june.setSample(async p=>{window.__calls++;return {text:t}});__june.chat(m)}", [msg, json.dumps(j)])
            await pg.wait_for_timeout(1500)
            print("chat", k, await pg.evaluate("[window.__calls,__june.vis&&__june.vis.mode,__june.brain().pos&&__june.brain().pos.view+'.'+__june.brain().pos.spot,__june.brain().pos&&__june.brain().pos.doing,__june.stg&&__june.stg.d.move,__june.vis&&__june.vis.outfit,!!__june.invented]"))
        await chat("lift your skirt", body="lift_hem_high", new_move="lifts her skirt up high"); await chat("strip", action="undress", outfit="lingerie"); await chat("wave", body="wave"); await pg.wait_for_timeout(5000)
        await chat("sit down", move="porch.sit"); await ready(pg)
        for i in range(60):                      # until she really rocks
            if await pg.evaluate("(()=>{const r=__june.rocker;return r.from>0})()"): break
            await pg.wait_for_timeout(500)
        ks = []
        for i in range(8): ks.append(await pg.evaluate("__june.rocker.k")); open(f"{OUT}/rock{i}.png", "wb").write(base64.b64decode((await pg.evaluate(GRAB)).split(",")[1])); await pg.wait_for_timeout(420)
        print("rocker dips", ks)
        await chat("go hang the wash", activity="hangwash"); await pg.wait_for_timeout(8000); await chat("x") if await pg.evaluate("!!__june.vis") else print("she has left the porch")
        print("errors", errs); await b.close()
asyncio.run(main())
