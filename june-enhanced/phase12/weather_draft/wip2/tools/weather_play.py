"""June and the weather in the real game, with made-up chat replies. python3 tools/weather_play.py <game dir> <out dir>"""
import asyncio, sys, os, functools, threading, http.server, json
from playwright.async_api import async_playwright
G, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=G)); threading.Thread(target=srv.serve_forever, daemon=True).start()
SET = """([view,day,hh,kind,season])=>{const j=__june,S=j.S;S.love=95;S.tier=3;S.intro=true;S.enh.name='Tom';S.money=50;S.season=season;S.dev.wx=kind;S.debugOffset=0;let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+a*60e3);if(d.getDay()===day&&d.getHours()===hh&&d.getMinutes()===5)break}S.debugOffset=a*60e3;S.lastPay=Date.now()+S.debugOffset;S.mood=null;S.greeted='x';S.wx={};S.called=null;j.dlg.queue=[];j.dlg.cur=null;const B=j.brain();B.cur=null;B.pos=null;B.off=false;S.view=view}"""
bad = []
def check(ok, what): print("ok  " if ok else "FAIL", what); ok or bad.append(what)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        async def page():
            pg = await (await br.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago")).new_page()
            pg.on("pageerror", lambda e: bad.append(str(e))); pg.on("console", lambda m: bad.append(m.text) if m.type == "error" else None)
            await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage && __june.S"); await pg.wait_for_timeout(1200)
            try: await pg.fill("#nameFirst", "Tom", timeout=800); await pg.click("#nameSave")
            except Exception: pass
            return pg
        async def shot(pg, n): await (await pg.query_selector("#screen")).screenshot(path=f"{OUT}/{n}.png")
        async def rules():
            pg = await page(); E = pg.evaluate
            async def opts(*a): await E(SET, ["living_couch", *a]); return await E("__june.opts()")
            o = await opts(1, 14, "clear", "summer"); check("yardsit" in o and "porchsit" in o and "hangwash" in o and not {"rainsit", "snowwatch", "snowcatch"} & set(o), f"summer sun: outdoors open {o}")
            o = await opts(1, 14, "rain", "summer"); check("rainsit" in o and not {"yardsit", "porchsit", "hangwash", "snowcatch"} & set(o), "rain: only the porch")
            o = await opts(1, 14, "snow", "winter"); check({"snowwatch", "snowcatch"} <= set(o) and not {"yardsit", "porchsit", "hangwash", "rainsit"} & set(o), "snow: watch and catch")
            o = await opts(1, 14, "clear", "winter"); check(not {"yardsit", "porchsit", "rainsit", "snowwatch"} & set(o), f"cold and dry {o}")
            for kind, sea, want in (("rain", "summer", dict(walk=0, drive=0, picnic=0, drivein=0)), ("clear", "summer", dict(walk=1, drive=1, picnic=1, drivein=1)), ("snow", "winter", dict(walk=1, drive=0, picnic=0, drivein=0)), ("clear", "winter", dict(walk=1, drive=0, picnic=0, drivein=1)), ("storm", "spring", dict(diner=1, dinner=1, icecream=1))):
                for d, w in want.items():
                    await E(SET, ["living_couch", 6, {"walk": 18, "drive": 10, "picnic": 12, "drivein": 20, "icecream": 14}.get(d, 18), kind, sea]); r = await E(f"__june.dateWhy('{d}')"); check((r is None) == bool(w), f"{kind} {sea} {d}: {r}")
            for kind, sea in (("rain", "spring"), ("snow", "winter"), ("clear", "autumn"), ("storm", "summer")):
                await E(SET, ["living_couch", 1, 14, kind, sea]); t = await E("__june.chatPrompt('hello')"); print("   ", [l for l in t.split("\n") if l.startswith("- OUTSIDE")]); th = await E("__june.thinkPrompt('x')"); print("   ", [l for l in th.split("\n") if l.startswith("OUTSIDE")]); check(("- backyard." in t) == (kind not in ("rain", "storm")), f"{kind} places in chat")
            for v in ("audio",): print("    sounds", await E("(()=>{const r=[];for(const n of ['rain','thunder','step_snow'])r.push(n);return r})()"))
            await E(SET, ["living_couch", 1, 14, "clear", None]); check(await E("(()=>{const s=document.getElementById('season');s.value='autumn';s.onchange();const a=__june.S.season;s.value='';s.onchange();return a==='autumn'&&__june.S.season===null})()"), "Season setting"); check(await E("(()=>{const s=document.getElementById('dWx');s.value='storm';s.onchange();const a=__june.S.dev.wx;s.value='';s.onchange();return a==='storm'&&__june.S.dev.wx===null})()"), "Dev weather setting")
        async def place(name, view, spot, hh, kind, sea, act, n=0):
            pg = await page(); E = pg.evaluate; await E(SET, [view, 1, hh, kind, sea])
            await E("([act,view,spot])=>{const j=__june,n=Date.now()+j.S.debugOffset;j.brain().cur={act,view,spot,from:n,until:n+9e6,by:'test'};j.goTo(view)}", [act, view, spot]); await pg.wait_for_timeout(500)
            for i in range(400):
                await E("__june.dlg.queue=[],__june.dlg.cur=null")
                s = await E("(()=>{const j=__june,v=j.vis;return v&&[v.mode,v.act,v.view,j.stg&&j.stg.d.move,j.stg&&j.stg.idx>=j.stg.chain.length,JuneStage.stats().queue]})()")
                if s and s[0] == "idle" and s[2] == view and s[4] and s[5] == 0: break
                await pg.wait_for_timeout(250)
            print("   ", name, s); check(bool(s) and s[1] == act and s[2] == view, name + " she does it"); mv = set()
            await pg.wait_for_timeout(2000)
            for i in range(24):
                await pg.wait_for_timeout(500); mv.add(await E("__june.stg&&__june.stg.d.move"))
                if i in (4, 12): await shot(pg, f"{name}_{i}")
            print("    moves", mv)
            return pg
        async def coat():          # called out to the snowy porch: coat on; back in the living room: her dress again
            pg = await page(); E = pg.evaluate; await E(SET, ["porch", 1, 14, "snow", "winter"])
            async def at(view, want, n):
                await E("([v])=>{const j=__june,S=j.S,t=Date.now()+S.debugOffset;S.called=null;j.brain().pos={view:v,spot:'stand',until:t+9e6,doing:'with you'};j.goTo(v)}", [view]); o = None
                for i in range(400):
                    o = await E("__june.vis&&__june.vis.mode==='idle'&&__june.vis.view===__june.S.view&&__june.stg&&__june.stg.idx>=__june.stg.chain.length?__june.vis.outfit:null")
                    if o: break
                    await pg.wait_for_timeout(200)
                await pg.wait_for_timeout(900); print("    ", view, o, await E("__june.dlg.cur&&__june.dlg.cur.t")); check((o == "wintercoat") == want, f"{view} coat {want}"); await shot(pg, n)
            await at("porch", True, "coat_porch"); q = await E("__june.chatPrompt('nice hat')"); check("red knit hat" in q and "no coat" not in q, "chat knows the coat")
            print("    menus", await E("['talk','touch','give','interact'].length")); await at("living_couch", False, "coat_off")
        async def start():          # she's in the yard, the rain begins
            pg = await place("wash", "backyard", "line", 10, "clear", "summer", "hangwash"); E = pg.evaluate
            await E("__june.S.dev.wx='rain'"); await pg.wait_for_timeout(1200); check(await E("!!__june.dlg.cur") , "she says something when it starts"); print("   ", await E("__june.dlg.cur&&__june.dlg.cur.t")); await shot(pg, "wash_rain"); prev = None; jump = 0
            seen = set()
            for i in range(900):
                s = await E("(()=>{const j=__june;if(j.dlg.cur){j.dlg.shown=j.dlg.cur.t.length;j.tapAt(90,260)}const v=j.vis;return v&&v.view==='backyard'?[v.mode,v.mode==='idle'?(v.at?v.at.x:-1):v.x,j.stg&&j.stg.d.move]:null})()")
                if s is None: break
                if s[2] == "wash_unpin" and "wash_unpin" not in seen: await pg.wait_for_timeout(1500); await shot(pg, "wash_saving")
                seen.add(s[2])
                if prev and s[1] >= 0 and prev[1] >= 0 and abs(s[1] - prev[1]) > 12 and s[2] != "wash_unpin": jump += 1
                prev = s; await pg.wait_for_timeout(100)
            check("wash_unpin" in seen and "wash_drop" in seen, f"she takes it down first {seen}")
            check(s is None and not jump, f"walks in, no jump ({i} looks, {jump} jumps)"); await pg.wait_for_timeout(300); await shot(pg, "wash_after")
        async def start2():
            pg = await page(); E = pg.evaluate; await E(SET, ["living_couch", 1, 14, "clear", "summer"]); await E("(()=>{const n=Date.now()+__june.S.debugOffset;__june.brain().pos={view:'living_couch',spot:'sit',until:n+9e6,doing:'x'}})()"); await pg.wait_for_timeout(6000); await E("__june.dlg.queue=[],__june.dlg.cur=null"); await pg.wait_for_timeout(300)
            await E("__june.S.dev.wx='storm'"); await pg.wait_for_timeout(1200); l = await E("__june.dlg.cur&&__june.dlg.cur.t"); check(bool(l), f"storm begins while together: {l}"); await shot(pg, "storm_together")
            await E(SET, ["living_couch", 1, 14, "snow", "winter"])
        async def date(id, dow, hh, kind, sea):
            pg = await page(); E = pg.evaluate; await E(SET, ["living_couch", dow, hh, kind, sea]); await E(f"(()=>{{const j=__june,S=j.S;S.called={{view:'living_couch',until:Date.now()+S.debugOffset+36e5}};j.goTo('living_couch');j.startDate('{id}')}})()")
            async def until(c):
                for _ in range(500):
                    if await E(c): return True
                    await E("(()=>{const j=__june,d=j.dlg;if(d.cur){d.shown=d.cur.t.length;j.tapAt(90,260)}})()"); await pg.wait_for_timeout(150)
                return False
            check(await until("__june.S.date&&__june.S.date.phase==='at'&&!__june.fade"), f"{id} {kind} {sea} arrives"); await pg.wait_for_timeout(2500); n = f"date_{id}_{sea}_{kind}"; await shot(pg, n)
            print("   ", [l for l in (await E("__june.datePrompt('hi')")).split("\n") if l.startswith("- Around")])
            if id == "walk" and kind == "snow":
                await pg.wait_for_timeout(5200); await pg.reload(); await pg.wait_for_function("window.__june && __june.S"); await pg.wait_for_timeout(2500); check(await E("!!(__june.S.date&&__june.S.date.wx.snow)"), "snowy date kept over a reload"); await shot(pg, n + "_reload")
        A = [rules(), coat(), start(), start2(), place("rainsit", "porch", "sit", 14, "rain", "autumn", "rainsit"), place("snowcatch", "backyard", "stand", 14, "snow", "winter", "snowcatch"), place("snowwatch", "porch", "stand", 14, "snow", "winter", "snowwatch")]
        B = [date("walk", 1, 18, "snow", "winter"), date("walk", 1, 18, "clear", "winter"), date("walk", 1, 18, "clear", "autumn"), date("walk", 1, 18, "clear", "spring"), date("drive", 6, 10, "clear", "autumn"), date("picnic", 6, 12, "clear", "autumn")]
        if len(sys.argv) > 3: B = []
        if len(sys.argv) > 3 and sys.argv[3] == 'wash': A = [start()]
        if len(sys.argv) > 3 and sys.argv[3] == 'coat': A = [coat(), place('snowcatch', 'backyard', 'stand', 14, 'snow', 'winter', 'snowcatch'), date('walk', 1, 18, 'snow', 'winter'), date('drivein', 6, 20, 'clear', 'winter')]
        if len(sys.argv) > 4: A = A[int(sys.argv[4])::2]
        for r in ([A[:4], A[4:], B[:3], B[3:]]):
            if r: await asyncio.gather(*r)
        await br.close()
    print("ALL PASS" if not bad else f"{len(bad)} problems: {bad}")
asyncio.run(main())
