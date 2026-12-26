import asyncio, subprocess, time, json
from playwright.async_api import async_playwright
srv = subprocess.Popen(["python3", "-m", "http.server", "8766"], cwd="/home/user/enh/game", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
OUT = "/home/user/p3/shots"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(2000)
        await pg.evaluate("document.getElementById('settings').hidden=false")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/settings.png", full_page=False)
        print("phys setting", await pg.evaluate("[document.getElementById('physSet').value, document.getElementById('physSetVal').textContent]"))
        await pg.click("#openBody"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"{OUT}/lab_breathe.png")
        for mv, face in [("hop", "happy"), ("wave", "beaming"), ("turn3q", "flirty"), ("sit", "bashful"), ("bend", "kiss")]:
            await pg.evaluate(f"__bodylab.set({{move:'{mv}', face:'{face}'}})"); await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f"{OUT}/lab_{mv}.png")
        await pg.evaluate("__bodylab.set({move:'stand', bones:true})"); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{OUT}/lab_bones.png")
        # speed: frames per second over 3 s of the hop and the turn
        for mv in ["hop", "turn"]:
            await pg.evaluate(f"__bodylab.set({{move:'{mv}', bones:false}})")
            n = await pg.evaluate("""new Promise(r => { let n = 0, t0 = performance.now(); function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); } requestAnimationFrame(f); })""")
            print(mv, "fps", round(n, 1), await pg.evaluate("document.getElementById('blStatus').textContent"))
        await pg.click("#blClose")
        print("saved phys", await pg.evaluate("__june.S.enh.phys"))
        print("ERRORS", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
