import asyncio, subprocess, time
from playwright.async_api import async_playwright
DST = "/home/user/enh/game"
srv = subprocess.Popen(["python3", "-m", "http.server", "8766"], cwd=DST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.getElementById('settings').hidden=false"); await pg.wait_for_timeout(200)
        await pg.click("#openBody"); await pg.wait_for_timeout(300)
        for outfit, mv in [("housedress","idle"),("housedress","curtsy"),("sunday_navy","twirl"),("gingham","sit_down"),("nightgown","walk_toward"),("","curtsy")]:
            await pg.evaluate(f"__bodylab.set({{outfit:'{outfit}', move:'{mv}'}})")
            r = await pg.evaluate("""() => new Promise(r => { let n = 0, t0 = performance.now(), worst = 0, last = t0;
              function f(now){ n++; worst = Math.max(worst, now - last); last = now; const s = __bodylab.state;
                if ((s && s.done) || now - t0 > 90000) r({ n, secs: (now - t0) / 1000, worst, s }); else requestAnimationFrame(f); }
              requestAnimationFrame(f); })""")
            s = r["s"]; print(f"{outfit or 'underwear':12s} {mv:12s} ready {r['secs']:.1f}s ({s['frames']} fr, {s['bakeMs']/max(1,s['frames']):.0f} ms/fr) page fps {r['n']/r['secs']:.0f} stall {r['worst']:.0f}ms content {s['checks']}")
            await pg.wait_for_timeout(700); await pg.screenshot(path=f"/home/user/p5/lab_{outfit}_{mv}.png")
        print("errors:", errs)
        await b.close()
asyncio.run(main()); srv.terminate()
