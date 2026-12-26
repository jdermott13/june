# Phase 8: record the game canvas while June walks in, turns and sits / walks off. python3 tools/p8_gif.py outDir
import asyncio, subprocess, time, sys, os, json
from playwright.async_api import async_playwright
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(["python3", "-m", "http.server", "8783", "-d", "/home/user/enh/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
async def settle(pg, lim=120):
    t0 = time.time()
    while time.time() - t0 < lim:
        s = json.loads(await pg.evaluate("JSON.stringify(JuneStage.stats())"))
        if s["queue"] == 0 and all(e["state"] in ("ready", "fail") for e in await pg.evaluate("JuneStage.entries()")): return
        await pg.wait_for_timeout(500)
async def record(pg, name, secs, step=100):
    frames = []
    t_end = time.time() + secs
    while time.time() < t_end:
        b = await (await pg.query_selector("#screen")).screenshot()
        p = f"/tmp/p8/_f{len(frames)}.png"; open(p, "wb").write(b); frames.append(Image.open(p).convert("RGB").resize((180, 320), Image.NEAREST))
        await pg.wait_for_timeout(step)
    big = [f.resize((360, 640), Image.NEAREST) for f in frames]
    big[0].save(f"{OUT}/{name}.gif", save_all=True, append_images=big[1:], duration=step + 30, loop=0)
    print(name, len(frames))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8783/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        for i in range(6): await pg.locator("#screen").click(position={"x": 180, "y": 530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        mode = sys.argv[2] if len(sys.argv) > 2 else "room"
        await pg.evaluate(SET + "(['welcome','living_couch','stand'])"); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(1500); await settle(pg)
        await pg.evaluate(SET + "(['evening','living_couch','sit'])"); await pg.wait_for_timeout(300); await settle(pg)
        await pg.evaluate(SET + "(['welcome','living_couch','stand'])"); await pg.wait_for_timeout(300); await settle(pg); await pg.wait_for_timeout(6000)
        await pg.evaluate(SET + "(['evening','living_couch','sit'])")
        await record(pg, "room_stand_to_couch", 7)
        await pg.evaluate(SET + "(['welcome','living_couch','stand'])")
        await record(pg, "room_couch_to_stand", 6)
        await pg.evaluate(SET + "(['lunch','kitchen_stove','bowl'])"); await pg.evaluate("__june.goTo('kitchen_stove')"); await pg.wait_for_timeout(1500); await settle(pg)
        await pg.evaluate(SET + "(['breakfast','kitchen_stove','stove'])"); await pg.wait_for_timeout(300); await settle(pg)
        await pg.evaluate(SET + "(['lunch','kitchen_stove','bowl'])"); await pg.wait_for_timeout(300); await settle(pg); await pg.wait_for_timeout(5000)
        await pg.evaluate(SET + "(['breakfast','kitchen_stove','stove'])")
        await record(pg, "room_bowl_to_stove", 7)
        print("ERRORS", errs); await b.close()
asyncio.run(main()); srv.terminate()
