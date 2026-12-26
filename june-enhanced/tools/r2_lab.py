# Round 2 browser check: the lab with lingerie pickers, in headless Chrome (phone size)
import asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
DST = "/home/user/r2/game"
srv = subprocess.Popen(["python3", "-m", "http.server", "8771"], cwd=DST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
OUT = "/home/user/r2/shots"
CASES = [("idle", "", "black", "A"), ("twirl", "chemise", "blue", ""), ("sit_down", "robe", "red", "B"), ("walk_toward", "housedress", "emerald", "")]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8771/index.html"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('settings').hidden=false"); await pg.wait_for_timeout(200)
        await pg.click("#openBody"); await pg.wait_for_timeout(300)
        print("set options", await pg.evaluate("[...document.getElementById('blSet').options].map(o=>o.textContent).join(' | ')"))
        print("outfit options", await pg.evaluate("[...document.getElementById('blOutfit').options].map(o=>o.textContent).join(' | ')"))
        for mv, oid, st, ho in CASES:
            await pg.evaluate(f"__bodylab.set({{outfit:'{oid}', lingerie:{{set:'{st}',hose:'{ho}'}}, move:'{mv}'}})")
            t0 = time.time()
            for _ in range(600):
                d = await pg.evaluate("__bodylab.state && __bodylab.state.done")
                if d: break
                await pg.wait_for_timeout(100)
            s = await pg.evaluate("__bodylab.state")
            print(mv, oid, st, ho, "ready", round(time.time() - t0, 1), "s", s and s.get("checks"))
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f"{OUT}/lab_{mv}_{oid or 'none'}_{st}.png")
        print("ERRORS", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
