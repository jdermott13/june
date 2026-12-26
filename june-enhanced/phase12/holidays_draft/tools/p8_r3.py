# Phase 8 round 3: record tease dance, undress beats and strip rummy in the game. python3 tools/p8_r3.py outDir [which,...]
import asyncio, subprocess, time, sys, os, json
from playwright.async_api import async_playwright
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); os.makedirs("/tmp/p8", exist_ok=True)
WHICH = sys.argv[2].split(",") if len(sys.argv) > 2 else ["tease", "undressA", "undressB", "rummy"]
OUTFIT = os.environ.get("OUTFIT", "housedress"); ROOT = os.environ.get("ROOT", "/home/user/r3/game")
srv = subprocess.Popen(["python3", "-m", "http.server", "8785", "-d", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
async def settle(pg, lim=180):
    t0 = time.time()
    while time.time() - t0 < lim:
        s = json.loads(await pg.evaluate("JSON.stringify(JuneStage.stats())"))
        if s["queue"] == 0 and all(e["state"] in ("ready", "fail") for e in await pg.evaluate("JuneStage.entries()")): return
        await pg.wait_for_timeout(500)
    print("settle timeout")
async def record(pg, name, secs, step=100, crop=None):
    frames = []; t_end = time.time() + secs
    while time.time() < t_end:
        b = await (await pg.query_selector("#screen")).screenshot()
        p = f"/tmp/p8/_f{len(frames)}.png"; open(p, "wb").write(b); im = Image.open(p).convert("RGB").resize((180, 320), Image.NEAREST)
        if crop: im = im.crop(crop)
        frames.append(im); await pg.wait_for_timeout(step)
    S = 3 if crop else 2
    big = [f.resize((f.width * S, f.height * S), Image.NEAREST) for f in frames]
    big[0].save(f"{OUT}/{name}.gif", save_all=True, append_images=big[1:], duration=step + 30, loop=0)
    big[-1].save(f"{OUT}/{name}_end.png")
    print(name, len(frames))
async def drawn(pg, lim=120):
    for i in range(lim):
        await pg.wait_for_timeout(1000)
        if await pg.evaluate("!!(__june.stg && JuneStage.want(__june.stg.d) && __june.stg.idx >= __june.stg.chain.length)"): return
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8785/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        for i in range(6): await pg.locator("#screen").click(position={"x": 180, "y": 530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; j.S.love = 95; })()""")
        async def setup(act, view, spot):
            await pg.evaluate(SET + f"(['{act}','{view}','{spot}'])"); await pg.evaluate(f"__june.goTo('{view}')")
            await pg.evaluate(f"(() => {{ const v=__june.vis; if (v) v.outfit='{OUTFIT}'; }})()")
            await pg.wait_for_timeout(1500); await settle(pg); await pg.wait_for_timeout(4000)
            await pg.evaluate("(() => { const d=__june.dlg; d.queue.length=0; d.cur=null; })()")
        async def scene(name, view, spot, steps, crop=None, act="welcome"):
            await setup(act, view, spot)
            for f, w in steps:
                await pg.evaluate(f"__june.fx('{f}')"); await drawn(pg); await settle(pg); await pg.wait_for_timeout(w * 1000)
            await pg.evaluate("__june.clearPose()"); await pg.wait_for_timeout(6000); await settle(pg)
            await pg.evaluate("(() => { const d=__june.dlg; d.queue.length=0; d.cur=null; })()")
            for k, (f, w) in enumerate(steps):
                await pg.evaluate(f"__june.fx('{f}')")
                await record(pg, f"{name}_{k + 1}_{f}", w, crop=crop)
        CROP = (40, 60, 140, 250)
        if "tease" in WHICH: await scene("tease", "living_couch", "stand", [("tsway", 6), ("hem", 5), ("kiss", 3)], crop=CROP)
        if "undressA" in WHICH: await scene("undressA", "bedroom_dresser", "stand", [("slip", 5), ("undressA", 4)], crop=CROP)
        if "undressB" in WHICH: await scene("undressB", "bedroom_dresser", "stand", [("slip", 5), ("undressB", 4)], crop=CROP)
        if "rummy" in WHICH:
            await pg.evaluate(f"(() => {{ __june.rummyStart(); const R=__june.rummy(); R.outfit='{OUTFIT}'; }})()")
            await pg.wait_for_timeout(3000); await settle(pg); await drawn(pg); await settle(pg); await pg.wait_for_timeout(6000)
            await pg.evaluate("(() => { const d=__june.dlg; d.queue.length=0; d.cur=null; })()")
            await record(pg, "rummy_1_cards", 4, crop=CROP)
            pieces = await pg.evaluate("__june.rummy().pieces")
            for k, pc in enumerate(pieces):
                await pg.evaluate(f"(() => {{ const R=__june.rummy(); R.pending='{pc}'; R.until=Date.now()+3600e3+__june.S.debugOffset; }})()"); await pg.evaluate("__june.fx('strip')")
                await drawn(pg); await settle(pg)
                await pg.evaluate("(() => { const d=__june.dlg; d.queue.length=0; d.cur=null; })()")
                await record(pg, f"rummy_{k + 2}_{pc}", 5, crop=CROP)
            await pg.evaluate("__june.fx('bare')"); await drawn(pg); await settle(pg)
            await pg.evaluate("(() => { const R=__june.rummy(); R.bare=false; })()"); await pg.wait_for_timeout(2500)
            await pg.evaluate("__june.fx('bare')"); await record(pg, f"rummy_{len(pieces) + 2}_last", 4, crop=CROP)
        print("ERRORS", errs[:5]); await b.close()
asyncio.run(main()); srv.terminate()
