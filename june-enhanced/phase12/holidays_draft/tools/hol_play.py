"""Plays the holidays in the real game. python3 tools/hol_play.py <game dir> <out dir> [names]   Each scene: June's date and time, room, love, extras."""
import asyncio, sys, os, functools, threading, http.server, json
from playwright.async_api import async_playwright
game, out = sys.argv[1:3]; only = sys.argv[3].split(",") if len(sys.argv) > 3 else None; os.makedirs(out, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=game)); threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_port
SET = """([y,mo,d,h,mi,s,view,extra])=>{const j=__june,S=j.S;S.love=60;S.tier=2;S.intro=true;S.enh.name="Tom";S.money=600;const t=new Date(y,mo-1,d,h,mi,s).getTime()-S.shift*3600e3;S.debugOffset=t-Date.now();S.lastPay=t;S.lastSeen=t;S.mood=null;S.greeted='';S.called=null;S.fadeBed=null;S.brain.cur=null;S.brain.pos=null;S.brain.awayFrom=0;S.hol=null;j.dlg.queue=[];j.dlg.cur=null;if(extra==='tv'){S.home={};for(const k of ['tv','hifi','vanity','singer','mixer'])S.home[k]={bought:1,at:1,in:1,said:1}}else S.home={};__shop.shopApply();j.goTo(view==='HER'?j.planNow().view:view)}"""
SCENES = {  # name: (date time, view, wait ms, action label, wait after)
 "nye_couch": ((2026,12,31,21,30,0),"living_couch",9000,None,0), "nye_tv": ((2026,12,31,21,30,0),"living_couch",9000,None,0), "nye_radio": ((2026,12,31,10,30,0),"living_radio",3000,None,0), "nye_table": ((2026,12,31,18,10,0),"dining",12000,None,0),
 "val_couch": ((2027,2,14,18,30,0),"living_couch",1000,None,0), "val_table": ((2027,2,14,18,30,0),"dining",12000,None,0), "val_bed": ((2027,2,14,21,10,0),"bedroom_dresser",9000,None,0), "val_porch": ((2027,2,14,14,0,0),"porch",1000,None,0),
 "bday_table": ((2027,6,9,18,10,0),"dining",12000,"Light her birthday candles",2500), "bday_couch": ((2027,6,9,19,30,0),"living_couch",9000,None,0),
 "ann_table": ((2027,11,10,18,30,0),"dining",12000,None,0), "ann_couch": ((2027,11,10,19,30,0),"living_couch",9000,None,0),
 "easter_yard": ((2027,3,28,15,0,0),"backyard",1500,None,0), "easter_table": ((2027,3,28,18,10,0),"dining",12000,None,0),
 "july_night": ((2027,7,4,21,0,0),"backyard",12000,None,0), "july_a": ((2027,7,4,21,5,0),"backyard",7000,None,0), "july_b": ((2027,7,4,21,10,0),"backyard",8300,None,0), "july_porch": ((2027,7,4,14,0,0),"porch",1000,None,0),
 "hall_porch": ((2027,10,31,19,40,0),"porch",10000,"Give out candy together",3000), "hall_table": ((2027,10,31,20,40,0),"dining",1000,None,0), "hall_couch": ((2027,10,31,20,45,0),"living_couch",9000,None,0),
 **{f"cos_{y}": ((y,10,31,19,40+y%5,0),"porch",9000,"Admire her costume",2500) for y in range(2027,2032)}, "cos_hint": ((2027,10,28,17,0,0),"HER",3000,"Ask what she'll be for Halloween",2000), "cos_noon": ((2027,10,31,12,0,0),"HER",3000,None,0), "cos_sit": ((2028,10,31,21,0,0),"HER",12000,None,0),
 "thanks_table": ((2027,11,25,15,20,0),"dining",12000,None,0), "thanks_porch": ((2027,11,25,12,0,0),"porch",1000,None,0), "patrick": ((2027,3,17,17,10,0),"kitchen_stove",8000,None,0), "veterans": ((2027,11,11,12,0,0),"porch",1000,None,0)}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); cx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, timezone_id="America/Chicago"); pg = await cx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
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
            if n.startswith("cos_"):          # a new outfit: until the moves for this spot are drawn she borrows the old sprite
                for _ in range(80):
                    if await pg.evaluate("()=>JuneStage.stats().queue===0"): break
                    await pg.wait_for_timeout(500)
            said = await pg.evaluate("()=>{const D=__june.dlg;return [D.cur&&D.cur.t].concat(D.queue.map(q=>q.t)).filter(Boolean)}")
            if act:
                r = await pg.evaluate("l=>{const j=__june;j.dlg.queue=[];j.dlg.cur=null;for(const b of ['talk','touch','give','act']){j.openMenu(b,true);const m=j.menu;const i=m&&m.items.find(i=>i.label===l);if(i){i.fn(Date.now()+j.S.debugOffset);return 'ok'}}return 'no action'}", act); said.append(act + ": " + r); await pg.wait_for_timeout(w2)
            await shot(n); print(n, await pg.evaluate("()=>[__june.vis&&__june.vis.act,__june.vis&&__june.vis.outfit,__june.holState().id]"), said, flush=True)
        if not only or "midnight" in only:
            await pg.evaluate(SET, [2026,12,31,23,58,40,"living_couch",""]); await pg.wait_for_timeout(12000)
            await pg.evaluate("()=>{__june.dlg.queue=[];__june.dlg.cur=null;const n=new Date(Date.now()+__june.S.debugOffset+__june.S.shift*3600e3);__june.S.debugOffset+=(60-n.getSeconds()-15+(n.getMinutes()<59?60:0))*1000}")
            for k in range(26): await pg.wait_for_timeout(1000); await shot(f"midnight_{k:02d}"); print(k, await pg.evaluate("()=>[__june.dlg.cur&&__june.dlg.cur.t,__june.vis&&__june.vis.act,__june.stg&&__june.stg.d.move,new Date(Date.now()+__june.S.debugOffset+__june.S.shift*3600e3).toTimeString().slice(0,8)]"), flush=True); await pg.evaluate("()=>{const D=__june.dlg;if(D.doneAt&&D.queue.length){D.cur=null}}")
        print("errors:", errs[:8])
asyncio.run(main())
