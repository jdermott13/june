"""Plays the holiday outfits in the real game. python3 tools/hol_outfit_play.py <game dir> <out dir> [names]   Each scene: June's date and time, room, love, extras."""
import asyncio, sys, os, functools, threading, http.server, json
from playwright.async_api import async_playwright
game, out = sys.argv[1:3]; only = sys.argv[3].split(",") if len(sys.argv) > 3 else None; os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=game)); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_port
SET = """([y,mo,d,h,mi,s,view,extra])=>{const j=__june,S=j.S;S.love=60;S.tier=2;S.intro=true;S.enh.name="Tom";S.money=600;const t=new Date(y,mo-1,d,h,mi,s).getTime()-S.shift*3600e3;S.debugOffset=t-Date.now();S.lastPay=t;S.lastSeen=t;S.mood=null;S.greeted='';S.called=null;S.fadeBed=null;S.brain.cur=null;S.brain.pos=null;S.brain.awayFrom=0;S.hol=null;j.dlg.queue=[];j.dlg.cur=null;if(extra==='tv'){S.home={};for(const k of ['tv','hifi','vanity','singer','mixer'])S.home[k]={bought:1,at:1,in:1,said:1}}else S.home={};__shop.shopApply();j.goTo(view==='HER'?j.planNow().view:view)}"""
SCENES = {  # each holiday outfit in the room she's in at that hour
 "o_nye": ((2026,12,31,18,30,0),"HER",1500,"Admire her outfit",1500), "o_newyear": ((2027,1,1,18,10,0),"HER",1500,"Admire her outfit",1500), "o_valentine": ((2027,2,14,18,30,0),"HER",1500,"Admire her outfit",1500),
 "o_patrick": ((2027,3,17,17,10,0),"HER",1500,"Admire her outfit",1500), "o_april": ((2027,4,1,18,10,0),"HER",1500,"Admire her outfit",1500), "o_easter": ((2027,3,28,14,0,0),"HER",1500,"Admire her outfit",1500),
 "o_memorial": ((2027,5,30,14,0,0),"HER",1500,"Admire her outfit",1500), "o_birthday": ((2027,6,9,18,10,0),"HER",1500,"Admire her outfit",1500), "o_july4": ((2027,7,4,18,10,0),"HER",1500,"Admire her outfit",1500),
 "o_anniversary": ((2027,11,10,19,30,0),"HER",1500,"Admire her outfit",1500), "o_veterans": ((2027,11,11,18,0,0),"HER",1500,"Admire her outfit",1500), "o_thanksgiving": ((2027,11,25,15,20,0),"HER",1500,"Admire her outfit",1500),
 "x_nye_noon": ((2026,12,31,12,0,0),"HER",500,None,0), "x_plain": ((2027,1,2,14,0,0),"HER",500,None,0), "x_night": ((2027,2,14,23,30,0),"HER",500,None,0), "x_nye_late": ((2027,1,1,0,20,0),"HER",500,None,0)}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); cx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="America/Chicago"); pg = await cx.new_page(); errs = []; pg.on("requestfailed", lambda r: None); pg.on("response", lambda r: errs.append("404 "+r.url.split("/",3)[3]) if r.status==404 and "/packs/" not in r.url else None); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text else None)
        await pg.goto(f"http://127.0.0.1:{port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage && window.__june.S")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        async def shot(n): await pg.evaluate("n=>0", n); d = await pg.evaluate("()=>{const c=document.querySelector('canvas');const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);return [o.toDataURL(),c.width,c.height]}"); import base64; open(f"{out}/{n}.png", "wb").write(base64.b64decode(d[0].split(",")[1]))
        for n, (t, view, w, act, w2) in SCENES.items():
            if only and n not in only: continue
            await pg.evaluate(SET, [*t, view, "tv" if n.endswith("_tv") else ""]); await pg.wait_for_timeout(w)
            for _ in range(60):          # her frames are drawn the first time: wait until she's really there
                if await pg.evaluate("()=>{const j=__june;return !j.vis||(j.vis.mode==='idle'&&!!j.stg&&!(j.held&&j.held()))}"): break
                await pg.wait_for_timeout(500)
            if n.startswith("o_"):          # a new outfit: until the moves for this spot are drawn she borrows the old sprite
                for _ in range(80):
                    if await pg.evaluate("()=>JuneStage.stats().queue===0"): break
                    await pg.wait_for_timeout(500)
            said = await pg.evaluate("()=>{const D=__june.dlg;return [D.cur&&D.cur.t].concat(D.queue.map(q=>q.t)).filter(Boolean)}")
            if act:
                r = await pg.evaluate("l=>{const j=__june;j.dlg.queue=[];j.dlg.cur=null;for(const b of ['talk','touch','give','act']){j.openMenu(b,true);const m=j.menu;const i=m&&m.items.find(i=>i.label===l);if(i){i.fn(Date.now()+j.S.debugOffset);return 'ok'}}return 'no action'}", act); said.append(act + ": " + r); await pg.wait_for_timeout(w2)
            await shot(n); print(n, await pg.evaluate("()=>[__june.vis&&__june.vis.act,__june.vis&&__june.vis.outfit,__june.holState().id]"), said, flush=True)
        if False:
            await pg.evaluate(SET, [2026,12,31,23,58,40,"living_couch",""]); await pg.wait_for_timeout(12000)
            await pg.evaluate("()=>{__june.dlg.queue=[];__june.dlg.cur=null;const n=new Date(Date.now()+__june.S.debugOffset+__june.S.shift*3600e3);__june.S.debugOffset+=(60-n.getSeconds()-15+(n.getMinutes()<59?60:0))*1000}")
            for k in range(26): await pg.wait_for_timeout(1000); await shot(f"midnight_{k:02d}"); print(k, await pg.evaluate("()=>[__june.dlg.cur&&__june.dlg.cur.t,__june.vis&&__june.vis.act,__june.stg&&__june.stg.d.move,new Date(Date.now()+__june.S.debugOffset+__june.S.shift*3600e3).toTimeString().slice(0,8)]"), flush=True); await pg.evaluate("()=>{const D=__june.dlg;if(D.doneAt&&D.queue.length){D.cur=null}}")
        print("errors:", errs[:8])
asyncio.run(main())
