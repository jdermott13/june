"""Playwright check of the v3.5 scenes (8 Dec): whisper, fantasy confession, kiss her awake ->
morning wake-up (mouth-open frames, fade), she makes the first move. Screenshots each beat.
python3 playtest_v35.py GAME_DIR OUT_DIR"""
import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
GAME, OUT = sys.argv[1], sys.argv[2]
srv = subprocess.Popen(["python3", "-m", "http.server", "8769", "-d", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
UP = """(() => { const J = window.__june, S = J.S, now = Date.now() + S.debugOffset;
  S.intro = true; S.love = 90; S.called = { view: "%s", until: now + 3600e3 }; S.awakeUntil = now + 3600e3; S.view = "%s"; S.fadeBed = null;
  S.dev.unlimited = true; S.mood = null; S.outfitReq = null; J.skip(0); })()"""
ASLEEP = """(() => { const J = window.__june, S = J.S;
  S.intro = true; S.love = 90; S.called = null; S.awakeUntil = 0; S.fadeBed = null; S.outfitReq = null; S.dev.unlimited = true; S.mood = null;
  const m = J.plan().min; S.debugOffset += (((180 - m) % 1440 + 1440) % 1440) * 60000; S.view = "bedroom_bed"; J.skip(0); })()"""
SAY = "(() => { const d = window.__june.dlg; return d.cur ? d.cur.t : ''; })()"
POSE = "(() => { const p = window.__june.pose; if (!p) return ''; if (!p.frames) return p.pose; const n = Date.now(); return p.frames.join(',') ; })()"


async def beats(pg, tag, n=25):
    seen = []
    for i in range(n):
        await pg.wait_for_timeout(1700)
        t, ps = await pg.evaluate(SAY), await pg.evaluate(POSE)
        if not t and i > 0:
            break
        if t not in [s[0] for s in seen]:
            seen.append((t, ps)); k = len(seen)
            print(f"{tag} beat {k}: pose={ps!r} | {t}")
            await pg.locator("#screen").screenshot(path=f"{OUT}/{tag}_{k:02d}.png")
        await pg.locator("#screen").click(position={"x": 180, "y": 560})
    await pg.wait_for_timeout(2500)
    await pg.locator("#screen").screenshot(path=f"{OUT}/{tag}_end.png")


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8769/index.html"); await pg.wait_for_timeout(1500)
        for i in range(8):
            await pg.locator("#screen").click(position={"x": 180, "y": 600}); await pg.wait_for_timeout(120)
        # whisper + fantasy confession in the living room
        await pg.evaluate(UP % ("living_couch", "living_couch")); await pg.wait_for_timeout(3000)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        for aid in ("whisper", "fantasy"):
            await pg.evaluate(f"window.__june.doAction('{aid}')"); await beats(pg, aid)
        print("seen.fantasy:", await pg.evaluate("window.__june.S.seen.fantasy"))
        # asleep in bed: wake-up unavailable before the kiss
        await pg.evaluate(ASLEEP); await pg.wait_for_timeout(3000)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        c = await pg.evaluate("(() => { const c = window.__june.ctx(); return [c.awake, c.act, c.kissWoke, c.here]; })()")
        print("asleep ctx [awake, act, kissWoke, here]:", c)
        await pg.locator("#screen").screenshot(path=f"{OUT}/asleep.png")
        await pg.evaluate("window.__june.doAction('kisswake')"); await beats(pg, "kisswake")
        c = await pg.evaluate("(() => { const c = window.__june.ctx(); return [c.awake, c.inBed, c.kissWoke, c.min]; })()")
        print("after kiss [awake, inBed, kissWoke, min]:", c)
        ok = await pg.evaluate("(() => { const c = window.__june.ctx(); return ACTIONS.find(a => a.id === 'wakeup').when(c); })()")
        print("wakeup available:", ok)
        await pg.evaluate("window.__june.doAction('wakeup')")
        # frame screenshots during the lead-up
        for i in range(30):
            await pg.wait_for_timeout(500)
            p_ = await pg.evaluate("(() => { const p = window.__june.pose; return p && p.frames ? 1 : 0; })()")
            if p_:
                for k in range(4):
                    await pg.locator("#screen").screenshot(path=f"{OUT}/wakeopen_frame{k}.png"); await pg.wait_for_timeout(700)
                break
            await pg.locator("#screen").click(position={"x": 180, "y": 560})
        await beats(pg, "wakeup")
        print("kissWoke cleared:", await pg.evaluate("window.__june.S.kissWoke"))
        # she makes the first move
        await pg.evaluate(UP % ("living_couch", "living_couch")); await pg.wait_for_timeout(3000)
        await pg.evaluate("(() => { const d = window.__june.dlg; d.queue = []; d.cur = null; })()")
        print("initiate:", await pg.evaluate("window.__june.initiate()"))
        await beats(pg, "initiate")
        print("invite in ctx:", await pg.evaluate("window.__june.ctx().invite"))
        await pg.evaluate("window.__june.doAction('firstmove')"); await beats(pg, "firstmove")
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
