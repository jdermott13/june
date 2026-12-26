import sys, asyncio, subprocess, time, json
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8767", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SETUP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = %d; S.tier = %d; S.called = { view: "%s", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "%s"; S.fadeBed = null; S.dev.unlimited = true; S.mood = null; J.skip(0); })()"""
SAY = "(() => { const d = window.__june.dlg; const q = [d.cur, ...d.queue].filter(Boolean); return q.map(x => x.t).join(' / '); })()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        async def setup(love, view):
            tier = 3 if love >= 80 else 2 if love >= 60 else 1 if love >= 40 else 0
            await pg.evaluate(SETUP % (love, tier, view, view)); await pg.wait_for_timeout(2500)
        async def run(aid, n):
            out = []
            for i in range(n):
                await pg.evaluate(f"window.__june.doAction('{aid}')"); out.append(await pg.evaluate(SAY))
                await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
            return out
        # 1. no repeats in a cycle, at tier 0 (hug: 10 lines + situ)
        await setup(10, "living_couch")
        r = await run("pretty", 10)
        print("pretty t0 unique of 10:", len(set(r)))
        # persistence across reload
        r1 = await run("joke", 5)
        await pg.evaluate("window.__june.save && 0"); await pg.wait_for_timeout(5600)
        await pg.reload(); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        await setup(10, "living_couch")
        r2 = await run("joke", 5)
        print("joke across reload unique of 10:", len(set(r1 + r2)), "| next cycle 10 more unique:", len(set(await run("joke", 10))))
        print("saved bag:", await pg.evaluate("JSON.stringify(window.__june.S.lines.joke)"))
        # 2. tier 3, kitchen: counter scene, stays in kitchen after fade
        await setup(90, "kitchen_stove")
        menus = {}
        for bt in ["talk", "touch", "give", "act"]:
            menus[bt] = await pg.evaluate(f"(() => {{ window.__june.openMenu('{bt}'); const m = window.__june.menu; const r = m ? m.items.map(i => i.label) : []; window.__june.openMenu('{bt}'); return r; }})()")
        print("kitchen HoH menus:", json.dumps(menus, indent=0))
        await pg.evaluate("window.__june.doAction('counter')")
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(6000)
        print("after counter: view", await pg.evaluate("window.__june.S.view"), "| plan", await pg.evaluate("JSON.stringify((({act, view}) => ({act, view}))(window.__june.plan()))"), "| says", await pg.evaluate(SAY))
        await pg.locator("#screen").screenshot(path=f"{OUT}/after_counter.png")
        # 3. zip only with the turquoise dress
        await setup(70, "bedroom_dresser")
        def has(lbls, x): return x in lbls
        for oid in ["housedress", "sunday_turquoise"]:
            await pg.evaluate(f"(() => {{ const S = window.__june.S; S.outfitReq = {{ oid: '{oid}', until: Date.now() + S.debugOffset + 3600e3 }}; }})()"); await pg.wait_for_timeout(300)
            lbl = await pg.evaluate("(() => { window.__june.openMenu('act'); const r = window.__june.menu.items.map(i => i.label); window.__june.openMenu('act'); return r; })()")
            print("zip offered in", oid, "->", "Zip up her dress" in lbl)
        # 4. every action, every tier: run 12 times, no crash
        for love in [10, 50, 70, 90]:
            await setup(love, "living_couch")
            ids = await pg.evaluate("ACTIONS.filter(a => !a.menu && !a.fade && !a.call && !a.goto).map(a => a.id)")
            for aid in ids: await run(aid, 12)
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
