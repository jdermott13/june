"""Playwright check of the fade-scene lead-ups and after looks (8 Dec): screenshots each beat.
python3 playtest_scenes.py GAME_DIR OUT_DIR"""
import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8768", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SETUP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = 90; S.called = { view: "%s", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "%s"; S.fadeBed = null;
  S.dev.unlimited = true; S.mood = null; S.outfitReq = { oid: "%s", until: now + 3600e3 }; J.skip(0); })()"""
SAY = "(() => { const d = window.__june.dlg; return d.cur ? d.cur.t : ''; })()"
POSE = "(() => { const p = window.__june.pose; return p ? p.pose : ''; })()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8768/index.html"); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        for (aid, view, oid) in [("counter", "kitchen_sink", "housedress"), ("table", "dining", "gingham"),
                                 ("counter", "kitchen_stove", "sunday_turquoise"), ("oral", "living_couch", "sunday_navy")]:
            await pg.evaluate(SETUP % (view, view, oid)); await pg.wait_for_timeout(3500)
            await pg.evaluate(f"window.__june.doAction('{aid}')")
            seen = []
            for i in range(40):
                await pg.wait_for_timeout(900)
                t, ps = await pg.evaluate(SAY), await pg.evaluate(POSE)
                if (t, ps) not in seen:
                    seen.append((t, ps)); n = len(seen)
                    print(f"{aid}/{view} beat {n}: pose={ps!r} | {t}")
                    await pg.locator("#screen").screenshot(path=f"{OUT}/{aid}_{view}_{n:02d}.png")
                if "freshen" in str(await pg.evaluate("window.__june.dlg.cur && window.__june.dlg.cur.fx")) or i == 39:
                    break
                await pg.locator("#screen").click(position={"x": 180, "y": 560})
            await pg.locator("#screen").click(position={"x": 180, "y": 560})
            await pg.wait_for_timeout(1500)
            await pg.locator("#screen").screenshot(path=f"{OUT}/{aid}_{view}_walk.png")
            await pg.wait_for_timeout(22000)
            print(f"{aid}/{view} back:", await pg.evaluate(SAY), "| vis", await pg.evaluate("window.__june.vis && window.__june.vis.mode"))
            await pg.locator("#screen").screenshot(path=f"{OUT}/{aid}_{view}_back.png")
            await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
