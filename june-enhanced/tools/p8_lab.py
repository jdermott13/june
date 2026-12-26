# Phase 8 browser check: the real game drawing her 3D body at spots/activities. python3 tools/p8_lab.py outDir [acts]
import asyncio, subprocess, time, sys, os, json
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ACTS = (sys.argv[2] if len(sys.argv) > 2 else "lunch,sewing,evening,dinner,breakfast,dishes,asleep,bedtime,mirror,dusting,playful,soup").split(",")
SPOT = {"nap": ["bedroom_bed", "sleep"], "asleep": ["bedroom_bed", "sleep"], "bedtime": ["bedroom_bed", "bed"], "mirror": ["bedroom_dresser", "model"], "dance": ["living_radio", "stand"],
  "letter": ["dining", "sit"], "dinner": ["dining", "sit"], "liedown": ["bedroom_bed", "bed"], "lunch": ["kitchen_stove", "bowl"], "sewing": ["living_radio", "sew"], "knitting": ["living_radio", "sew_B"],
  "evening": ["living_couch", "sit"], "playful": ["living_couch", "sit_B"], "breakfast": ["kitchen_stove", "stove"], "soup": ["kitchen_stove", "stove_B"], "dishes": ["kitchen_sink", "sink"],
  "dusting": ["living_radio", "stand"], "tidying": ["bedroom_dresser", "stand"], "welcome": ["living_couch", "stand"]}
srv = subprocess.Popen(["python3", "-m", "http.server", "8780", "-d", "/home/user/enh/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto("http://localhost:8780/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst", "Tom", timeout=2000); await pg.click("#nameSave")
        except Exception: pass
        for i in range(6): await pg.locator("#screen").click(position={"x": 180, "y": 530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        for act in ACTS:
            v, s = SPOT[act]
            await pg.evaluate(f"""(() => {{ const B=__june.brain(), a=__june.S; B.pos=null; const now=Date.now()+a.debugOffset; B.cur={{act:'{act}',view:'{v}',spot:'{s}',from:now,until:now+40*60e3,by:'test'}}; __june.goTo('{v}'); }})()""")
            t0 = time.time()
            while time.time() - t0 < 90:
                st = await pg.evaluate("JSON.stringify([JuneStage.stats(), __june.vis && __june.vis.mode, __june.stageOn()])")
                s3 = json.loads(st)
                if s3[1] == "idle" and s3[2] and s3[0]["queue"] == 0 and time.time() - t0 > 3: break
                await pg.wait_for_timeout(500)
            await pg.wait_for_timeout(700)
            for i in range(5): await pg.locator("#screen").click(position={"x": 180, "y": 530}); await pg.wait_for_timeout(100)
            await pg.wait_for_timeout(400)
            await (await pg.query_selector("#screen")).screenshot(path=f"{OUT}/act_{act}.png")
            print(act, round(time.time() - t0, 1), st)
        print("entries", json.dumps(await pg.evaluate("JuneStage.entries()"))[:1500])
        print("ERRORS", errs)
        await b.close()
asyncio.run(main()); srv.terminate()
