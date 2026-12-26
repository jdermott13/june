# Phase 8: reactions in the game (runFx) on her 3D body: a frame mid-move and at the hold. python3 tools/p8_react.py outDir
import asyncio, subprocess, time, sys, os, json
from playwright.async_api import async_playwright
from PIL import Image
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
FX = (sys.argv[2] if len(sys.argv) > 2 else "kiss,hug,jump,gasp,pout,flowers,choc,model,hips,dance").split(",")
srv = subprocess.Popen(["python3", "-m", "http.server", "8784", "-d", "/home/user/enh/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+90*60e3,by:'test'}; })"""
async def settle(pg, lim=150):
    t0 = time.time()
    while time.time() - t0 < lim:
        if all(e["state"] in ("ready", "fail") for e in await pg.evaluate("JuneStage.entries()")): return
        await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8784/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst", "Tom", timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        for i in range(6): await pg.locator("#screen").click(position={"x": 180, "y": 530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        await pg.evaluate(SET + "(['welcome','living_couch','stand'])"); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(1500); await settle(pg)
        rows = []
        for f in FX:
            await pg.evaluate(f"__june.fx('{f}')"); await pg.wait_for_timeout(300); await settle(pg); 
            await pg.evaluate("__june.dlg.queue=[]; __june.dlg.cur=null")
            await pg.evaluate(f"__june.fx('{f}')")
            shots = []
            for k in range(4):
                await pg.wait_for_timeout(450)
                bts = await (await pg.query_selector("#screen")).screenshot(); pth = f"{OUT}/_t.png"; open(pth, "wb").write(bts)
                shots.append(Image.open(pth).convert("RGB").resize((180, 320), Image.NEAREST).crop((20, 45, 160, 235)))
            row = Image.new("RGB", (140 * 4, 190)); [row.paste(s, (i * 140, 0)) for i, s in enumerate(shots)]
            row.save(f"{OUT}/fx_{f}.png"); rows.append(row); print(f, await pg.evaluate("JSON.stringify(__june.pose)"))
            await pg.wait_for_timeout(4500)
        W = Image.new("RGB", (560, 190 * len(rows))); [W.paste(r, (0, i * 190)) for i, r in enumerate(rows)]
        W.resize((1120, 380 * len(rows)), Image.NEAREST).save(f"{OUT}/fx_sheet.png")
        print("ERRORS", errs); await b.close()
asyncio.run(main()); srv.terminate()
