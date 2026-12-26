# Phase 4 browser check: the preview screen bakes and plays base moves in headless Chrome (phone size).
# Copies game/ to /home/user/enh4/game, serves it on :8766, prints bake times, fps and errors, saves screenshots.
import asyncio, subprocess, time, shutil, sys
from playwright.async_api import async_playwright
SRC = "/mnt/project-files/june-enhanced/game"; DST = "/home/user/enh4/game"
shutil.rmtree(DST, ignore_errors=True); shutil.copytree(SRC, DST)
srv = subprocess.Popen(["python3", "-m", "http.server", "8766"], cwd=DST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
OUT = sys.argv[1] if len(sys.argv) > 1 else "/home/user/p4/shots"
MOVES = ["idle", "walk_toward", "sit_down", "sway_dance", "lie_down", "wave", "pick_up"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('settings').hidden=false"); await pg.wait_for_timeout(200)
        await pg.click("#openBody"); await pg.wait_for_timeout(300)
        async def bake(mv, throttle=1):
            await pg.evaluate(f"__bodylab.set({{move:'{mv}'}})")
            t0 = time.time(); n = 0
            # count animation frames while it bakes (smoothness of the page meanwhile)
            res = await pg.evaluate("""() => new Promise(r => { let n = 0, t0 = performance.now(), worst = 0, last = t0;
              function f(now){ n++; worst = Math.max(worst, now - last); last = now; const s = __bodylab.state;
                if ((s && s.done) || now - t0 > 60000) r({ n, secs: (now - t0) / 1000, worst, s }); else requestAnimationFrame(f); }
              requestAnimationFrame(f); })""")
            return res
        for mv in MOVES:
            r = await bake(mv)
            s = r["s"]
            print(f"{mv:14s} ready in {r['secs']:.1f} s (solve {s['solveMs']:.0f} ms, draw {s['bakeMs']:.0f} ms, {s['frames']} frames), page fps while getting ready {r['n']/r['secs']:.0f}, longest stall {r['worst']:.0f} ms | ok {s['ok']} | content {s['checks']}")
            await pg.wait_for_timeout(900)
            await pg.screenshot(path=f"{OUT}/lab_{mv}.png")
        n = await pg.evaluate("""new Promise(r => { let n = 0, t0 = performance.now(); function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); } requestAnimationFrame(f); })""")
        print("playing fps", round(n, 1)); print("status:", await pg.evaluate("document.getElementById('blStatus').textContent"))
        # back to a cached move: instant
        t0 = time.time(); await pg.evaluate("__bodylab.set({move:'sway_dance'})"); print("cached sway_dance done:", await pg.evaluate("__bodylab.state.done"), round(time.time() - t0, 2), "s")
        # a slower phone: Chrome's CPU throttle x4
        cdp = await pg.context.new_cdp_session(pg); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        r = await bake("curtsy"); s = r["s"]
        print(f"curtsy (CPU x4 slower) ready in {r['secs']:.1f} s, page fps meanwhile {r['n']/r['secs']:.0f}, longest stall {r['worst']:.0f} ms")
        await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
        await pg.evaluate("__bodylab.set({move:'hop'})"); await pg.wait_for_timeout(800); await pg.screenshot(path=f"{OUT}/lab_demo_hop.png")
        await pg.click("#blClose")
        print("ERRORS", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
