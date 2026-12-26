import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8770", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
UP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = 90; S.money = 100; S.called = { view: "%s", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "%s"; S.fadeBed = null;
  S.dev.unlimited = true; S.mood = null; S.outfitReq = %s; J.skip(0); })()"""
async def shot(pg, name, wait=3500):
    await pg.wait_for_timeout(wait); await pg.locator("#screen").screenshot(path=f"{OUT}/{name}.png")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8770/index.html"); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        await pg.evaluate(UP % ("living_couch", "living_couch", "null")); await pg.wait_for_timeout(3000)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        # buy the black set through the shop menu
        await pg.evaluate("window.__june.doAction('lingerie')")
        items = await pg.evaluate("window.__june.menu.items.map(i => i.label)")
        print("shop:", items)
        await pg.evaluate("window.__june.menu.items[0].fn(Date.now() + window.__june.S.debugOffset)")
        for i in range(12):
            await pg.wait_for_timeout(1500); await pg.locator("#screen").click(position={"x": 180, "y": 560})
        await shot(pg, "lg_black_modeling", 2000)
        print("lg state:", await pg.evaluate("JSON.stringify(window.__june.lg())"), "outfit", await pg.evaluate("window.__june.vis && window.__june.vis.outfit"))
        for sid, oid, nm in (("red", "lingerie", "lg_red"), ("emerald", "robe", "lg_emerald_robe"), ("ivory", "chemise", "lg_ivory_chemise"), ("blue", "lingerie", "lg_blue_garterA"), ("black", "nightshirt", "nightshirt_black")):
            await pg.evaluate(f"""(() => {{ const L = window.__june.lg(); L.owned = ['black','red','ivory','blue','emerald']; L.negs = ['chemise','robe']; L.garters=['A','B'];
               L.wearing = '{sid}'; L.garter = '{'A' if 'garter' in nm else ''}' || null; }})()""")
            now = "Date.now() + window.__june.S.debugOffset + 3600e3"
            await pg.evaluate(UP % ("living_couch", "living_couch", "{ oid: '%s', until: %s }" % (oid, now)))
            await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
            await shot(pg, nm, 4500)
        # back view: walking in, at the stove
        await pg.evaluate("(() => { const L = window.__june.lg(); L.wearing='red'; L.garter=null; })()")
        await pg.evaluate(UP % ("kitchen_stove", "kitchen_stove", "{ oid: 'lingerie', until: Date.now() + window.__june.S.debugOffset + 3600e3 }"))
        await pg.wait_for_timeout(600); await pg.locator("#screen").screenshot(path=f"{OUT}/back_walkin.png")
        # bend scene in a dress with the blue set
        await pg.evaluate("(() => { const L = window.__june.lg(); L.wearing='blue'; })()")
        await pg.evaluate(UP % ("kitchen_sink", "kitchen_sink", "{ oid: 'housedress', until: Date.now() + window.__june.S.debugOffset + 3600e3 }")); await pg.wait_for_timeout(3500)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        await pg.evaluate("window.__june.doAction('counter')")
        for i in range(10):
            await pg.wait_for_timeout(1300)
            ps = await pg.evaluate("(() => { const p = window.__june.pose; return p ? p.pose : ''; })()")
            if ps.endswith("_up"):
                await pg.wait_for_timeout(500); await pg.locator("#screen").screenshot(path=f"{OUT}/bend_blue.png"); break
            await pg.locator("#screen").click(position={"x": 180, "y": 560})
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
