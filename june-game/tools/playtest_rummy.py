"""Playwright check of strip rummy (8 Dec): start, the how-to, real taps (deck, discard), then forced hand
results through every piece she takes off, to the last hand (bra off, fade). Screenshots each state.
python3 playtest_rummy.py GAME_DIR OUT_DIR [outfit] [set] [garter]"""
import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
OUTFIT = sys.argv[3] if len(sys.argv) > 3 else "housedress"
SET = sys.argv[4] if len(sys.argv) > 4 else "black"
GARTER = sys.argv[5] if len(sys.argv) > 5 else "A"
srv = subprocess.Popen(["python3", "-m", "http.server", "8771", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SETUP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = %d; S.tier = 3; S.called = { view: "living_couch", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "living_couch"; S.fadeBed = null;
  S.dev.unlimited = true; S.mood = null; S.outfitReq = { oid: "%s", until: now + 24 * 3600e3 }; S.money = 50;
  const L = J.lg(); L.owned = %s; L.wearing = %s; L.garters = %s; L.garter = %s; J.skip(0); })()"""
SAY = "(() => { const d = window.__june.dlg; return d.cur ? d.cur.t : ''; })()"
R = "(() => { const r = window.__june.rummy(); return r ? [r.phase, r.off.join(','), r.youOff, r.you.length, r.her.length, r.pieces.join(','), window.__june.rummyLook && window.__june.vis && window.__june.vis.act === 'rummy' ? window.__june.rummyLook().key : ''] : null; })()"


async def talk(pg, tag, n=12):
    k = 0
    for i in range(n):
        await pg.wait_for_timeout(900)
        t = await pg.evaluate(SAY)
        if not t:
            break
        k += 1
        await pg.locator("#screen").screenshot(path=f"{OUT}/{tag}_{k:02d}.png")
        print(f"  {tag} {k}: {t}")
        await pg.locator("#screen").click(position={"x": 180, "y": 560})
        await pg.wait_for_timeout(150)
        if await pg.evaluate(SAY) == t:
            await pg.locator("#screen").click(position={"x": 180, "y": 560})


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8771/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1500)
        js = lambda v: "null" if v in (None, "none") else f'"{v}"'
        lst = lambda v: "[]" if v in (None, "none") else f'["{v}"]'
        await pg.evaluate(SETUP % (90, OUTFIT, lst(SET), js(SET), lst(GARTER), js(GARTER)))
        await pg.wait_for_timeout(1500)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        await pg.evaluate("window.__june.doAction('rummy')")
        await talk(pg, "start")
        await pg.wait_for_timeout(2500)
        print("state:", await pg.evaluate(R))
        await pg.locator("#screen").screenshot(path=f"{OUT}/table_01.png")
        # real taps: take from the deck, select the first card, throw it away
        await pg.locator("#screen").click(position={"x": 28, "y": 508}); await pg.wait_for_timeout(400)
        print("after deck tap:", await pg.evaluate(R))
        await pg.locator("#screen").screenshot(path=f"{OUT}/table_02_drew.png")
        await pg.locator("#screen").click(position={"x": 32, "y": 590}); await pg.wait_for_timeout(300)
        await pg.locator("#screen").screenshot(path=f"{OUT}/table_03_sel.png")
        await pg.locator("#screen").click(position={"x": 32, "y": 590}); await pg.wait_for_timeout(300)
        print("after discard:", await pg.evaluate(R))
        await pg.wait_for_timeout(1500)
        await pg.locator("#screen").screenshot(path=f"{OUT}/table_04_her.png")
        await pg.wait_for_timeout(2500)
        print("after her turn:", await pg.evaluate(R))
        await pg.locator("#screen").screenshot(path=f"{OUT}/table_05_back.png")
        # you lose one hand
        await pg.evaluate("window.__june.rummyEnd('her')"); await talk(pg, "youlose")
        # she loses hands until the end
        for h in range(8):
            st = await pg.evaluate(R)
            if not st:
                break
            print("state:", st)
            await pg.wait_for_timeout(1800)
            await pg.locator("#screen").screenshot(path=f"{OUT}/hand_{h:02d}_table.png")
            await pg.evaluate("window.__june.rummyEnd('you')"); await talk(pg, f"herlose{h:02d}")
        await pg.wait_for_timeout(5500)
        await pg.locator("#screen").screenshot(path=f"{OUT}/after.png")
        print("after:", await pg.evaluate(R), await pg.evaluate(SAY))
        print("errors:", errs)
        await b.close()
    srv.terminate()

asyncio.run(main())
