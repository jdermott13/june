"""Plays the shop in the real game: buy an outfit, order everything, deliveries, each "together" activity, a sewn dress, the cake.
python3 tools/shop_play.py <part> ; LIGHTGAME = game folder. Prints ok / FAIL lines and page errors."""
import asyncio, sys, os, functools, threading, http.server, time
from playwright.async_api import async_playwright
part = sys.argv[1]; port = 8840 + ['clothes','home','tv','records','vanity','mixing'].index(part)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Q, directory=os.environ["LIGHTGAME"])); threading.Thread(target=srv.serve_forever, daemon=True).start()
SET = """([hh,view,day])=>{const j=__june,S=j.S;S.love=60;S.intro=true;S.enh.name="Tom";S.money=600;let a=0;for(;;a+=5){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===day&&d.getHours()===hh)break}S.debugOffset+=a*60e3;S.lastPay=Date.now()+S.debugOffset;S.mood=null;S.greeted='x';S.called={view,until:Date.now()+S.debugOffset+40*60e3};j.goTo(view)}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(f"http://127.0.0.1:{port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneStage")
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        ev = pg.evaluate; said = []
        async def go(h, v, d=1): await ev(SET, [h, v, d]); await pg.wait_for_timeout(600)
        async def pick(btn, label):        # the real menus: open the button's list and tap the row
            await clear(); await ev("b=>__june.openMenu(b)", btn)
            r = await ev("l=>{const m=__june.menu;if(!m)return 'no menu';const i=m.items.find(i=>i.label===l);if(!i)return m.items.map(i=>i.label).join('/');i.fn(Date.now()+__june.S.debugOffset);return 'ok'}", label); return r
        async def row(label):
            return await ev("l=>{const m=__june.menu;if(!m)return 'no menu';const i=m.items.find(i=>i.label===l);if(!i)return m.items.map(i=>i.label).join('/');i.fn(Date.now()+__june.S.debugOffset);return 'ok'}", label)
        async def clear():
            for _ in range(12):
                t = await ev("()=>{const D=__june.dlg;const t=[D.cur&&D.cur.t].concat(D.queue.map(q=>q.t)).filter(Boolean);D.queue=[];D.cur=null;return t}"); said.extend(t)
                if not t: break
                await pg.wait_for_timeout(120)
        async def until(js, s=20):
            t = time.time()
            while time.time() - t < s:
                if await ev(js): return True
                await clear(); await pg.wait_for_timeout(250)
            return False
        def ok(n, v): print(("ok   " if v is True else "FAIL ") + n, "" if v is True else v, flush=True)
        await go(14, "living_couch", 2)
        if part == "clothes":
            ok("Everyday clothes in Give", (await pick("give", "Everyday clothes...")) == "ok")
            m0 = await ev("__june.S.money"); r = await row("Mint shirtwaist dress"); ok("buy", r == "ok" or r)
            ok("paid $10.95", abs(m0 - await ev("__june.S.money") - 10.95) < .02 or m0 - await ev("__june.S.money"))
            ok("still in her old dress as he pays", await ev("__june.vis.outfit!=='shirtwaist'")); 
            ok("walks out and comes back in it", await until("()=>__june.vis&&__june.vis.mode==='idle'&&__june.vis.outfit==='shirtwaist'", 45))
            await clear(); print("said:", said[-4:])
            acts = await ev("()=>['talk','touch','give','act'].flatMap(b=>{__june.openMenu(b);const r=__june.menu?__june.menu.items.map(i=>i.label):[];return r})"); ok("no private scenes on the list in it", not any(("strip" in a or "tease dance" in a.lower() or "slap" in a or "underneath" in a or "love to her" in a) for a in acts) or acts)
            await clear(); await pick("talk", "Ask her to wear..."); ws = await ev("__june.menu.items.map(i=>i.label)"); ok("only owned outfits offered", ("Red polka-dot dress" not in ws and "Floral house dress" in ws) or ws)
        if part == "home":
            await ev("()=>{const j=__june;j.S.money=600}"); ok("For the house", (await pick("give", "For the house...")) == "ok")
            for l in ["Television set", "Hi-fi record player", "Vanity with mirror", "New Singer machine", "Electric stand mixer"]:
                await pick("give", "For the house..."); r = await row(l); ok("order " + l, r == "ok" or r)
            ok("$431.45 spent", abs(600 - await ev("__june.S.money") - 431.45) < .1 or 600 - await ev("__june.S.money")); await clear()
            ok("nothing in the room yet", await ev("!JuneShop.has('tv')")); await pg.wait_for_timeout(1500); ok("still not after a moment", await ev("!JuneShop.has('tv')"))
            await ev("__june.S.debugOffset+=61*60e3"); ok("the truck comes behind a fade (he's in the room)", await until("()=>JuneShop.has('tv')", 15)); ok("all five are in", await ev("['tv','hifi','vanity','singer','mixer'].every(k=>JuneShop.has(k))"))
            await ev("()=>{const S=__june.S;S.called={view:S.view,until:Date.now()+S.debugOffset+40*60e3}}")
            n = len(said); ok("she says something about each", await until("()=>Object.values(__june.S.home).filter(h=>h.said).length===5", 40)); print("said:", said[n:][-6:])
            ok("her prompt knows them", await ev("()=>/Television set for the house/.test(__june.chatPrompt('hi'))&&/hi-fi/.test(__june.chatPrompt('hi'))&&!/no record player yet/.test(__june.chatPrompt('hi'))")); ok("she can pick them herself", await ev("()=>['tv','records'].every(k=>__june.opts().includes(k))"))
            ok("patterns appear with the Singer", (await pick("give", "Sewing pattern...")) == "ok"); r = await row("Butter yellow sundress"); ok("pattern bought", r == "ok" or r); await clear()
            ok("being sewn", await ev("__june.S.sewing&&__june.S.sewing.id==='sundress'&&!JuneShop.owns('sundress')")); await ev("__shop.shopNow()")
            await ev("()=>{const S=__june.S;S.called={view:S.view,until:Date.now()+S.debugOffset+40*60e3}}"); ok("finished: hers", await until("()=>JuneShop.owns('sundress')", 25))
        if part in ("tv", "records", "vanity", "mixing"):
            await ev("()=>{const S=__june.S;S.home={};for(const k of ['tv','hifi','vanity','singer','mixer'])S.home[k]={bought:1,at:1,in:1,said:1};__shop.shopApply()}")
            v, lab, mv = {"tv": ("living_couch", "Watch television together", "watch_tv"), "records": ("living_couch", "Play a record and dance", "play_record"), "vanity": ("bedroom_bed", "Sit by her at the vanity", "brush_hair"), "mixing": ("kitchen_sink", "Ask her to bake a cake", "use_mixer")}[part]
            await go(14, v, 2); await until("()=>__june.vis&&__june.vis.mode==='idle'", 15); r = await pick("act", lab); ok(lab, r == "ok" or r); await clear()
            await ev("()=>{window.__tr=[];const j=__june;let l=null;setInterval(()=>{const v=j.vis;if(!v||!v.at){l=null;return}if(l&&l.view===v.view&&l.mode==='idle'&&v.mode==='idle'){const d=Math.hypot(v.at.x-l.x,v.at.f-l.f);if(d>9)__tr.push([v.view,l.x,l.f,v.at.x,v.at.f].map(q=>typeof q==='number'?Math.round(q):q).join(' '))}l={view:v.view,mode:v.mode,x:v.at.x,f:v.at.f}},100)}")
            ok("she's doing it: " + mv, await until(f"()=>__june.stg&&__june.stg.d.move==='{mv}'&&__june.stg.idx>=__june.stg.chain.length", 70) or await ev("JSON.stringify([__june.vis,__june.S.view,__june.stg&&__june.stg.d.move])"))
            if part == "records": ok("then the record turns and she dances", await until("()=>__shop.record&&__shop.record.on&&__june.stg.d.move==='sway_dance'", 40) or await ev("JSON.stringify([__june.vis,__shop.record,__june.stg&&__june.stg.d.move])"))
            if part == "mixing":
                await ev("()=>{const S=__june.S;S.baking=Date.now()+S.debugOffset-21*60e3}"); ok("a cake", await until("()=>!!__june.S.cake", 10)); r = await pick("act", "Have a slice of cake"); ok("a slice", r == "ok" and await ev("__june.S.cake.left===3") or r)
            ok("no jumps", (await ev("__tr.length")) == 0 or await ev("__tr")); await pg.wait_for_timeout(1500); await pg.locator("#screen").screenshot(path=f"/tmp/f/play_{part}.png")
        ok("no page errors", not errs or errs); await b.close()
asyncio.run(main())
