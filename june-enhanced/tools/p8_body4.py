import asyncio, subprocess, time, json, sys
sys.path.insert(0,'/home/user/enh/tools')
from playwright.async_api import async_playwright
from PIL import Image
srv = subprocess.Popen(["python3","-m","http.server","8791","-d","/home/user/enh/game"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
OUT="/mnt/project-files/june-enhanced/phase8/review/round1e"; import os; os.makedirs(OUT,exist_ok=True)
async def settle(pg, lim=150):
    t0=time.time()
    while time.time()-t0<lim:
        s=json.loads(await pg.evaluate("JSON.stringify(JuneStage.stats())"))
        if s["queue"]==0 and all(e["state"] in ("ready","fail") for e in await pg.evaluate("JuneStage.entries()")): return
        await pg.wait_for_timeout(500)
async def record(pg, name, secs, step=100):
    frames=[]; t_end=time.time()+secs
    while time.time()<t_end:
        b=await (await pg.query_selector("#screen")).screenshot(); p="/tmp/p8/_b.png"; open(p,"wb").write(b)
        frames.append(Image.open(p).convert("RGB").resize((180,320),Image.NEAREST)); await pg.wait_for_timeout(step)
    big=[f.resize((360,640),Image.NEAREST) for f in frames]
    big[0].save(f"{OUT}/{name}.gif",save_all=True,append_images=big[1:],duration=step+30,loop=0)
    fr=[f.crop((0,30,180,210)) for f in frames][::max(1,len(frames)//10)][:10]
    sh=Image.new("RGB",(180*len(fr),180)); [sh.paste(f,(i*180,0)) for i,f in enumerate(fr)]; sh.save(f"/tmp/p8/{name}_sheet.png"); print(name,len(frames))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg=await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.goto("http://localhost:8791/index.html"); await pg.wait_for_timeout(1500)
        try: await pg.fill("#nameFirst","Tom",timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate("__june.S.enh.name='Tom'; document.getElementById('namecard').hidden=true")
        await pg.evaluate("window.__fake = ans => __june.setSample(async pr => /private mind/.test(pr) ? { text: '{}' } : { text: JSON.stringify(ans) })")
        for i in range(6): await pg.locator("#screen").click(position={"x":180,"y":530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        await pg.evaluate("__june.S.love = 85")
        await pg.evaluate(SET+"(['welcome','living_couch','stand'])"); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(1500); await settle(pg)
        await pg.evaluate("__fake(({beats:[{face:'bashful',gesture:'none',say:'Like this, darling?'}],body:'turn_around',love:0}))")
        await pg.evaluate("__june.chatSend('Turn around for me')"); await record(pg,"turn_and_stay",9)
        await pg.evaluate("__fake(({beats:[{face:'bashful',gesture:'none',say:'I will stay just like this, then.'}],body:'none',love:0}))")
        await pg.evaluate("__june.chatSend('Stay like that while we talk')"); await record(pg,"stay_turned",9)
        pr=await pg.evaluate("__june.prompts()[0]"); i=pr.index("YOUR BODY"); print(pr[i:i+200])
        await pg.evaluate("__fake(({beats:[{face:'happy',gesture:'none',say:'There you are again.'}],body:'face_him',love:0}))")
        await pg.evaluate("__june.chatSend('Ok, turn back')"); await pg.wait_for_timeout(4000)
        await pg.evaluate("__fake(({beats:[{face:'bashful',gesture:'none',say:'Like this, darling?'}],body:'kneel',love:0}))")
        await pg.evaluate("__june.chatSend('Kneel for me')"); await record(pg,"kneel",12)
        pr=await pg.evaluate("__june.prompts()[0]"); i=pr.index("YOUR BODY"); print(pr[i:i+200]); j=pr.index("BODY MOVES"); print(pr[j:j+300])
        await pg.evaluate("__fake(({beats:[{face:'happy',gesture:'none',say:'Up I get.'}],body:'get_up',love:0}))")
        await pg.evaluate("__june.chatSend('You can get up now')"); await record(pg,"get_up",6)
        await pg.evaluate("__june.S.money = 50")
        await pg.evaluate("__june.doAction('flowers')"); await pg.wait_for_timeout(2500)
        pr=await pg.evaluate("__june.prompts()[0]"); i=pr.index("Gifts from"); print(pr[i:i+250])
        await pg.evaluate("__june.addThought && 0")
        await pg.evaluate("(() => { const t='I keep thinking about the way he smiled at me this morning over his coffee, and wondering if he noticed my new ribbon. I do hope supper turns out nicely tonight.'; __june.thought(t); })()")
        await pg.wait_for_timeout(500)
        await pg.evaluate("(() => { __june.S.brain.bubble = true; const b = __june.bubble; b.open = true; b.until = Date.now() + 30000; })()")
        await pg.wait_for_timeout(600)
        b2 = await (await pg.query_selector("#screen")).screenshot(); open(OUT + "/thought_bubble.png", "wb").write(b2)
        print("ERR",errs); await b.close()
asyncio.run(main()); srv.terminate()
