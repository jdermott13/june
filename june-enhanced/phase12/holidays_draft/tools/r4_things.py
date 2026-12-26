import asyncio, subprocess, time, json, sys, os
from playwright.async_api import async_playwright
from PIL import Image
srv = subprocess.Popen(["python3","-m","http.server","8795","-d","/home/user/enh/game"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); WHICH=sys.argv[2].split(",")
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
async def watch(pg, name, until_none, lim=150, step=150):
    frames=[]; log=[]; t0=time.time(); last=None
    while time.time()-t0<lim:
        b=await (await pg.query_selector("#screen")).screenshot(); p="/tmp/r4/_c.png"; open(p,"wb").write(b)
        frames.append(Image.open(p).convert("RGB"))
        st=await pg.evaluate("JSON.stringify([__june.carry && __june.carry.phase, __june.carry && __june.carry.hidden, __june.S.view, (__june.vis||{}).view, (__june.vis||{}).spot, (__june.vis||{}).mode, __june.stg && __june.stg.d && __june.stg.d.move])")
        if st!=last: log.append((round(time.time()-t0,1),st)); last=st
        if until_none and json.loads(st)[0] is None and len(log)>2: 
            for k in range(15):
                b=await (await pg.query_selector("#screen")).screenshot(); open(p,"wb").write(b); frames.append(Image.open(p).convert("RGB")); await pg.wait_for_timeout(step)
            break
        await pg.wait_for_timeout(step)
    for l in log: print(name, *l)
    frames[0].save(f"{OUT}/{name}.gif",save_all=True,append_images=frames[1:],duration=step+60,loop=0)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg=await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
        pg.on("console", lambda m: (m.type=="error" or "carry" in m.text) and errs.append("console:"+m.text))
        await pg.goto("http://localhost:8795/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst","Tom",timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate("__june.S.enh.name='Tom'; document.getElementById('namecard').hidden=true")
        await pg.evaluate("""window.__fake = ans => __june.setSample(async pr => /private mind/.test(pr) ? { text: '{}' } : { text: JSON.stringify(ans) })""")
        for i in range(6): await pg.locator("#screen").click(position={"x":180,"y":530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        await pg.evaluate("__june.S.love = 70")
        await pg.evaluate("(()=>{const S=__june.S, n=Date.now()+S.debugOffset; S.gifts=Object.assign(S.gifts||{},{flowers:1,chocolates:1,record:2,perfume:1}); S.giftAt={flowers:n,chocolates:n};})()")
        async def place(view, spot):
            await pg.evaluate(SET+f"(['welcome','{view}','{spot}'])"); await pg.evaluate(f"__june.goTo('{view}')"); await pg.wait_for_timeout(6000)
        if "list" in WHICH:
            await place("living_couch","stand")
            pr=await pg.evaluate("__june.prompts()[0]"); j=pr.index("BODY MOVES"); print(pr[j:j+2600])
        for w in WHICH:
            if w=="list": continue
            thing, view, spot = w.split(":")
            await place(view, spot)
            await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'happy','gesture':'none','say':'Of course, darling, one moment.'}],'body':'fetch_'+thing,'love':0})})")
            await pg.evaluate("__june.chatSend('Can you show me?')")
            if thing=="coffee": await watch(pg, "fetch_"+thing, True, 160)
            else:
                await watch(pg, "fetch_"+thing, False, int(os.environ.get("HOLDW","40")))
                pr=await pg.evaluate("__june.prompts()[0]"); i=pr.find("YOUR BODY"); print(pr[i:i+260]); j=pr.find("BODY MOVES"); print(pr[j:j+300])
                await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'happy','gesture':'none','say':'I will put it back, then.'}],'body':'put_it_back','love':0})})")
                await pg.evaluate("__june.chatSend('You can put it back now')")
                await watch(pg, "return_"+thing, True, 120)
        print("ERR",errs); await b.close()
asyncio.run(main()); srv.terminate()
