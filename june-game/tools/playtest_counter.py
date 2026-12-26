"""Playwright check of the counter sit, ask what's underneath, strap slip (8 Dec): screenshots each beat.
python3 playtest_counter.py GAME_DIR OUT_DIR"""
import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8771", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SETUP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = %d; S.called = { view: "%s", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "%s"; S.fadeBed = null;
  S.dev.unlimited = true; S.mood = null; S.outfitReq = { oid: "%s", until: now + 3600e3 }; J.skip(0);
  const L = J.lg(); L.owned = ['black','red','ivory','blue','emerald']; L.negs = ['chemise','robe']; L.garters = ['A','B'];
  L.wearing = %s; L.garter = %s; })()"""
SAY = "(() => { const d = window.__june.dlg; return d.cur ? d.cur.t : ''; })()"
POSE = "(() => { const p = window.__june.pose; return p ? p.pose : ''; })()"
CASES = [("countersit", 90, "kitchen_sink", "housedress", "null", "null"), ("countersit", 90, "kitchen_stove", "gingham", "'red'", "'A'"),
         ("countersit", 90, "kitchen_stove", "sunday_turquoise", "'black'", "null"), ("countersit", 90, "kitchen_sink", "nightgown", "'ivory'", "'B'"),
         ("countersit", 90, "kitchen_sink", "lingerie", "'emerald'", "'A'"), ("countersit", 90, "kitchen_stove", "chemise", "'red'", "null"),
         ("underneath", 65, "living_radio", "sunday_navy", "null", "'B'"), ("underneath", 90, "kitchen_sink", "housedress", "'blue'", "null"),
         ("strap", 65, "living_radio", "housedress", "null", "null"), ("strap", 90, "bedroom_dresser", "nightgown", "'red'", "null"),
         ("strap", 90, "living_radio", "gingham", "'black'", "null")]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8771/index.html"); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        for (act, love, view, oid, sid, g) in CASES:
            await pg.evaluate(SETUP % (love, view, view, oid, sid, g)); await pg.wait_for_timeout(3500)
            await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
            await pg.evaluate("window.__june.doAction('%s')" % act + "")
            for n in range(1, 9):
                await pg.wait_for_timeout(700)
                t, ps = await pg.evaluate(SAY), await pg.evaluate(POSE)
                print(f"{act}/{oid}/{love} beat {n}: pose={ps!r} | {t}")
                await pg.locator("#screen").screenshot(path=f"{OUT}/{act}_{oid}_{love}_{n:02d}a.png")
                await pg.wait_for_timeout(700)
                await pg.locator("#screen").screenshot(path=f"{OUT}/{act}_{oid}_{love}_{n:02d}b.png")
                if not t: break
                await pg.locator("#screen").click(position={"x": 180, "y": 560})
            await pg.wait_for_timeout(6000)
            await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
