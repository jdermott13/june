# Phase 7 browser check: the preview screen with props (item picker), phone size. python3 tools/p7_lab.py gameDir outDir
import asyncio, subprocess, time, sys, os
from playwright.async_api import async_playwright
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(["python3", "-m", "http.server", "8771"], cwd=SRC, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8771/index.html"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('namecard').hidden=true; document.getElementById('settings').hidden=false"); await pg.wait_for_timeout(200)
        await pg.click("#openBody"); await pg.wait_for_timeout(300)
        items = await pg.evaluate("[...document.querySelectorAll('#blItem option')].map(o => o.textContent)")
        print("items:", items)
        async def wait_done(limit=60000):
            return await pg.evaluate("""(lim) => new Promise(r => { const t0 = performance.now(); function f(now){ const s = __bodylab.state;
                if ((s && s.done) || now - t0 > lim) r({ secs: (now - t0) / 1000 }); else requestAnimationFrame(f); } requestAnimationFrame(f); })""", limit)
        for mv, it, yw in [("pick_up", "record", 0), ("hand_over", "record", 0), ("stir_pot", None, 90), ("stir_pot", None, 0)]:
            await pg.evaluate(f"(() => {{ const e = document.getElementById('blYaw'); e.value = {yw}; e.oninput(); }})()")
            if it: await pg.select_option("#blItem", it)
            await pg.select_option("#blMove", "m:" + mv); r = await wait_done(); await pg.wait_for_timeout(600)
            await (await pg.query_selector("#blCanvas")).screenshot(path=f"{OUT}/lab_{mv}_y{yw}.png"); print(mv, it, r)
        await pg.screenshot(path=f"{OUT}/lab_screen.png")
        print("errors:", errs); await b.close()
asyncio.run(main()); srv.terminate()
