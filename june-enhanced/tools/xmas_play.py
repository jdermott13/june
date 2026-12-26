"""Plays Christmas in the real game: LIGHTGAME=<game folder> python3 tools/xmas_play.py <part> <out dir>
parts: trim | trimtv | gifts | giftstv | rooms | roomstv | season | santa | alone. Prints ok / FAIL lines and page errors; saves pictures, and films (gif) of trim and gifts."""
import asyncio, sys, os, functools, threading, http.server, time, base64, io
from playwright.async_api import async_playwright
from PIL import Image
PARTS = "tvin trim trimtv gifts giftstv rooms roomstv season santa alone".split(); part, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); port = 8860 + PARTS.index(part)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
SET = """([mo,da,hh,view,tv])=>{const j=__june,S=j.S;S.love=60;S.tier=2;S.intro=true;S.enh.name="Tom";S.money=600;S.home=tv?{tv:{bought:1,at:1,in:1,said:1},hifi:{bought:1,at:1,in:1,said:1},vanity:{bought:1,at:1,in:1,said:1}}:{};
 const n=new Date(Date.now()+S.debugOffset+S.shift*3600e3),to=new Date(n.getFullYear(),mo-1,da,hh,5);S.debugOffset+=to-n;S.lastPay=S.lastSeen=Date.now()+S.debugOffset;S.mood=null;S.greeted='x';JuneDecor.refresh();__shop.shopApply();
 if(view){S.called={view,until:Date.now()+S.debugOffset+40*60e3};j.goTo(view)}}"""
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium"); cx = await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago"); pg = await cx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{port}/index.html?fast"); 
        try: await pg.wait_for_function("window.__june && window.JuneStage && JuneLight.on", timeout=15000)
        except Exception: print("FAIL didn't start", errs, await pg.evaluate("[!!window.__june,!!window.JuneStage,typeof JuneLight!=='undefined'&&JuneLight.on,typeof JuneXmas]")); return
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        ev = pg.evaluate; said = []; frames = []; film = [False]
        def ok(n, v): print(("ok   " if v is True else "FAIL ") + n, "" if v is True else v, flush=True)
        async def shot(): return Image.open(io.BytesIO(base64.b64decode((await ev(GRAB)).split(",")[1]))).convert("RGB")
        async def roll():
            t = await ev("()=>{const D=__june.dlg;return D.cur?D.cur.t:null}")
            if t and (not said or said[-1] != t): said.append(t)
            if film[0]: frames.append(await shot())
        async def until(js, s=30, talk=1.6):          # lets her finish each line, then goes on
            t = time.time(); since = None; last = None
            while time.time() - t < s:
                await roll()
                if await ev(js): return True
                cur = await ev("()=>{const D=__june.dlg;return D.cur&&D.doneAt?D.cur.t:null}")
                if cur != last: last, since = cur, time.time()
                if cur and time.time() - since > talk: await ev("()=>{__june.dlg.cur=null}"); last = None
                await pg.wait_for_timeout(120)
            return False
        async def pick(btn, label):
            await ev("()=>{const D=__june.dlg;D.queue=[];D.cur=null}"); await ev("b=>__june.openMenu(b)", btn); return await row(label)
        async def row(label): return await ev("l=>{const m=__june.menu;if(!m)return 'no menu';const i=m.items.find(i=>i.label===l);if(!i)return m.items.map(i=>i.label).join('/');i.fn(Date.now()+__june.S.debugOffset);return 'ok'}", label)
        X = lambda: ev("()=>JSON.parse(JSON.stringify(__june.S.xmas||null))")
        async def watch(): await ev("()=>{window.__tr=[];const j=__june;let l=null;setInterval(()=>{const v=j.vis;if(!v||!v.at){l=null;return}if(l&&l.view===v.view&&l.mode==='idle'&&v.mode==='idle'){const d=Math.hypot(v.at.x-l.x,v.at.f-l.f);if(d>9)__tr.push([v.view,l.x,l.f,v.at.x,v.at.f].map(q=>typeof q==='number'?Math.round(q):q).join(' '))}l={view:v.view,mode:v.mode,x:v.at.x,f:v.at.f}},100)}")
        def gif(name):
            if frames: f = frames[::2]; f[0].save(f"{out}/{name}.gif", save_all=True, append_images=f[1:], duration=260, loop=0); n = 12; pick_ = frames[::max(1, len(frames) // 35)][:36]; o = Image.new("RGB", (180 * n, 320 * -(-len(pick_) // n))); [o.paste(m, (i % n * 180, i // n * 320)) for i, m in enumerate(pick_)]; o.save(f"{out}/{name}_strip.png")
        tv = part.endswith("tv"); R = "()=>__june.vis&&__june.vis.mode==='idle'"
        if part in ("trim", "trimtv"):
            await ev(SET, [12, 23, 16, "living_couch", tv]); await watch(); ok("she's there", await until(R, 20)); ok("bare tree", (await X())["trim"] == 0)
            ok("prompt knows it's bare", await ev("()=>/still bare/.test(__june.chatPrompt('hi'))")); await until("()=>JuneStage.entries().every(e=>e.state==='ready'||e.state==='fail')", 50); film[0] = True
            r = await pick("act", "Trim the tree together"); ok("Trim the tree together", r == "ok" or r); ok("lights on", await until("()=>__june.S.xmas.trim>=1", 60) or await ev("JSON.stringify([__june.vis,__june.stg&&__june.stg.d.move,JuneXmas.seq])"))
            ok("ornaments", await until("()=>__june.S.xmas.trim>=2", 40)); ok("star or angel?", await until("()=>!!__june.menu&&/top/.test(__june.menu.title)", 40)); await roll(); r = await row("The angel" if tv else "The star"); ok("picked", r == "ok" or r)
            ok("done", await until("()=>__june.S.xmas.trim===3", 40)); await until("()=>!__june.dlg.cur&&!__june.dlg.queue.length", 20); await until("()=>false", 5); film[0] = False
            ok("top", (await X())["top"] == ("angel" if tv else "star")); gif(part)
        if part in ("gifts", "giftstv"):
            await ev(SET, [12, 24, 17, "living_couch", tv]); await ev("()=>{const X=JuneXmas.xm();X.trim=3;X.top='star';X.hello.eve=1}"); await watch(); await until(R, 20)
            r = await pick("give", "A Christmas present..."); ok("Give > A Christmas present", r == "ok" or r); r = await row("A music box" if tv else "A snow globe"); ok("bought", r == "ok" or r); await until("()=>!__june.dlg.cur&&!__june.dlg.queue.length", 20)
            ok("she doesn't know what it is", await ev("()=>/don.t know what it is/.test(__june.chatPrompt('hi'))&&!/globe|music box/.test(__june.chatPrompt('hi'))"))
            await ev("()=>{window.__cap=[];setInterval(()=>{const G=JuneDecor.G,c=G.errandCaption&&G.errandCaption();if(c&&__cap[__cap.length-1]!==c)__cap.push(c)},50)}")
            if not tv: r = await pick("act", "Let her shake her present"); ok("shake", r == "ok" or r); ok("she picks it up", await until("()=>!!(JuneDecor.G.carry&&JuneDecor.G.carry.hidden)", 60) or await ev("JSON.stringify([JuneXmas.seq,JuneDecor.G.carry,__june.vis,__june.S.view])")); (await shot()).save(f"{out}/shake.png"); ok("and puts it back", await until("()=>!JuneDecor.G.carry&&!JuneXmas.seq", 80)); ok("still wrapped", (await X())["hers"] == 0)
            await until("()=>false", 3); await until(R, 20); film[0] = True; r = await pick("act", "Open presents together"); ok("Open presents together", r == "ok" or r); ok("his opened", await until("()=>__june.S.xmas.his===1", 80) or await ev("JSON.stringify([__june.vis,JuneXmas.seq,__june.stg&&__june.stg.d.move])"))
            CAP = True; ok("hers opened", await until("()=>__june.S.xmas.hers===1", 90) or await ev("JSON.stringify([__june.vis,JuneXmas.seq,__june.stg&&__june.stg.d.move])")); await until("()=>!__june.dlg.cur&&!__june.dlg.queue.length", 25); (await shot()).save(f"{out}/{part}_open.png"); await until("()=>false", 3); film[0] = False
            await ev("()=>{__june.goTo('living_radio')}"); ok("she carries it to the radio", await until("()=>!JuneDecor.G.carry", 110)); await until(R, 10); (await shot()).save(f"{out}/{part}_radio.png"); ok("she can fetch it later", await ev("()=>/fetch_xmas_(snow|music)/.test(__june.chatPrompt('hi'))")); gif(part)
        if part in ("rooms", "roomstv"):
            views = await ev("()=>['living_couch','living_radio','bedroom_bed','bedroom_dresser','kitchen_stove','kitchen_sink','study','dining','porch']"); o = Image.new("RGB", (180 * len(views), 236 * 4))
            for j, h in enumerate((9, 16, 19, 23)):
                await ev(SET, [12, 24, h, None, tv]); await ev("()=>{const X=JuneXmas.xm();X.trim=3;X.top='star';X.gift='snow_globe';__june.S.xmasKeep=['photo_frame'];X.hello={eve:1,day:1,bare:1}}"); await ev("JuneDecor.apply()")
                for i, v in enumerate(views): await ev("v=>{const S=__june.S;S.called={view:v,until:Date.now()+S.debugOffset+40*60e3};if(S.view!==v)__june.goTo(v)}", v) if v in ("dining", "living_couch") else await ev("v=>{const S=__june.S;S.called=null;if(S.view!==v)__june.goTo(v)}", v); await pg.wait_for_timeout(900 if v not in ("dining", "living_couch") else 3500); await ev("()=>{const D=__june.dlg;D.queue=[];D.cur=null}"); await pg.wait_for_timeout(120); o.paste((await shot()).crop((0, 0, 180, 236)), (i * 180, j * 236))
            o.save(f"{out}/{part}.png")
        if part == "tvin":
            await ev(SET, [12, 24, 14, "living_couch", False]); await ev("()=>{const X=JuneXmas.xm();X.trim=3;X.top='star'}"); await until(R, 20); a = await shot()
            await ev("()=>{__june.S.home.tv={bought:1,at:1,in:1,said:1};JuneDecor.G.shopApply()}"); await until("()=>false", 4); b2 = await shot(); o = Image.new("RGB", (a.width*2, a.height)); o.paste(a,(0,0)); o.paste(b2,(a.width,0)); o.save(f"{out}/tvin.png")
        if part == "season":
            async def bgs(): return await ev("()=>JSON.stringify([__june.man.rooms.living_couch.bg,__june.man.rooms.living_couch.spots.sit,JuneLight.VIEWS.living_couch.lamps])")
            for t in (False, True):
                await ev(SET, [11, 20, 14, "living_couch", t]); a = await bgs(); ok("November: no set", await ev("JuneDecor.now()===null")); ok("nothing Christmas in her prompt", await ev("()=>!/THE SEASON|Christmas tree/.test(__june.chatPrompt('hi'))"))
                await ev(SET, [12, 27, 18, "living_couch", t]); c = await bgs(); ok("27 Dec: up", await ev("JuneDecor.now().id==='christmas'") and a != c); ok("no trimming or presents on the menu", await ev("()=>{__june.openMenu('give');const g=__june.menu.items.map(i=>i.label).join();__june.openMenu('act');return !/Christmas present|Santa/.test(g)&&!/Trim/.test(__june.menu.items.map(i=>i.label).join())}"))
                await ev("()=>{__june.menu=null}"); await ev(SET, [1, 2, 3, "living_couch", t]); ok("New Year's night, 3 AM on the 2nd: still up", await ev("JuneDecor.now()!==null")); await ev(SET, [1, 2, 9, "living_couch", t]); ok("2 January: down, room as it was", await bgs() == a or [await bgs(), a])
        if part == "alone":
            await ev(SET, [12, 24, 13, "dining", False]); await until("()=>__june.S.xmas&&__june.S.xmas.trim===3", 10); ok("she trims it herself on Christmas Eve", (await X())["trim"] == 3)
            await ev("()=>{__june.S.greeted='';__june.S.xmas.hello.eve=1}"); await ev(SET, [12, 24, 13, "living_couch", False]); await ev("()=>{__june.S.greeted=''}"); await until("()=>__june.S.xmas.hello.alone===2", 25); await until("()=>false", 3); print("said:", said[-3:])
        if part == "santa":
            await ev(SET, [12, 24, 15, "living_couch", False]); await watch(); await until(R, 20); r = await pick("give", "Everyday clothes..."); ok("store", r == "ok" or r); r = await row("Santa dress"); ok("Santa dress", r == "ok" or r)
            ok("comes back in it", await until("()=>__june.vis&&__june.vis.mode==='idle'&&__june.vis.outfit==='santa'", 60)); await until("()=>{const g=__june.stg;return !!g&&g.d.outfit==='santa'&&!!JuneStage.want(g.d,true)&&JuneStage.entries().every(e=>e.state==='ready'||e.state==='fail')}", 70); film[0] = True; await until("()=>false", 7); film[0] = False; (await shot()).save(f"{out}/santa.png"); print("said:", said[-4:]); gif("santa")
            await ev(SET, [12, 24, 18, "living_couch", False]); ok("she picks it herself on Christmas Eve", await ev("()=>__june.plan(Date.now()+__june.S.debugOffset).outfit==='santa'"))
            acts = await ev("()=>['talk','touch','give','act'].flatMap(b=>{__june.openMenu(b);const r=__june.menu?__june.menu.items.map(i=>i.label):[];return r})"); ok("no private scenes in it", not any(k in " ".join(acts).lower() for k in ("strip", "tease dance", "slap", "underneath", "love to her")) or acts)
        if await ev("()=>!!window.__tr"): print("captions:", await ev("()=>window.__cap||[]")); ok("no jumps", (await ev("__tr.length")) == 0 or await ev("__tr"))
        if said and part[:4] in ("trim", "gift"): print("said:", said)
        ok("no page errors", not errs or errs); await b.close()
asyncio.run(main())
