import sys, asyncio, subprocess, time
from playwright.async_api import async_playwright
OUT = sys.argv[1]
srv = subprocess.Popen(["python3", "-m", "http.server", "8765", "-d", "/home/user/jg/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=3)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8765/index.html")
        await pg.wait_for_timeout(1500)
        async def shot(n):
            await (pg.screenshot(path=f"{OUT}/{n}.png") if n.endswith("page") else pg.locator("#screen").screenshot(path=f"{OUT}/{n}.png"))
        await shot("00_intro")
        for i in range(3):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(200)
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(200)
        await shot("01_start")
        script = sys.argv[2] if len(sys.argv) > 2 else ""
        if script:
            await pg.evaluate(script)
        n = 2
        for step in sys.argv[3:]:
            if step.startswith("wait"):
                await pg.wait_for_timeout(int(step[4:])); continue
            if step.startswith("js:"):
                r = await pg.evaluate(step[3:]); print("js->", r); continue
            await pg.wait_for_timeout(300)
            await shot(f"{n:02d}_{step}"); n += 1
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
