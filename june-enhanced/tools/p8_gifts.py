import asyncio, subprocess, time
from playwright.async_api import async_playwright
srv = subprocess.Popen(["python3","-m","http.server","8794","-d","/home/user/enh/game"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg=await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8794/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("__june.S.enh.name='Tom'; document.getElementById('namecard').hidden=true; __june.S.money=100; __june.S.love=50")
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        await pg.evaluate(SET+"(['welcome','living_couch','stand'])"); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(1500)
        for g in ["ribbon","note","record","bracelet","bracelet"]:
            await pg.evaluate(f"__june.doAction('{g}')"); await pg.wait_for_timeout(300)
        print("\n".join(await pg.evaluate("__june.S.mems.map(m=>m.text)")))
        pr=await pg.evaluate("__june.prompts()[0]"); i=pr.index("Gifts from"); print(pr[i:i+1100])
        print("ERR",errs); await b.close()
asyncio.run(main()); srv.terminate()
