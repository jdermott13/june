import asyncio, subprocess, time, json, sys, os
from playwright.async_api import async_playwright
from PIL import Image
srv = subprocess.Popen(["python3","-m","http.server","8793","-d","/home/user/enh/game"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
SET = """(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
async def settle(pg, lim=150):
    t0=time.time()
    while time.time()-t0<lim:
        s=json.loads(await pg.evaluate("JSON.stringify(JuneStage.stats())"))
        if s["queue"]==0 and all(e["state"] in ("ready","fail") for e in await pg.evaluate("JuneStage.entries()")): return
        await pg.wait_for_timeout(500)
async def record(pg, name, secs, step=120):
    frames=[]; t_end=time.time()+secs
    while time.time()<t_end:
        b=await (await pg.query_selector("#screen")).screenshot(); p="/tmp/r4/_b.png"; open(p,"wb").write(b)
        frames.append(Image.open(p).convert("RGB")); await pg.wait_for_timeout(step)
    w,h=frames[0].size
    frames[0].save(f"{OUT}/{name}.gif",save_all=True,append_images=frames[1:],duration=step+40,loop=0)
    print(name,len(frames),w,h)
PLAN = {"name":"bow_wave","label":"Bow and wave","says":"a little bob of her head, then a wave with both hands","face":"happy","speed":1,
  "steps":[{"move":"curtsy"},{"move":"idle","seconds":3}],"gestures":[{"g":"wave_small","hand":"right","at":2.6,"repeat":2},{"g":"wave_small","hand":"left","at":2.8,"repeat":2}]}
SEATED = {"name":"seated_clap","label":"Clap from her seat","says":"sitting, she claps her hands and laughs","face":"beaming","speed":1,
  "steps":[{"move":"sit_idle","seconds":3.5}],"gestures":[{"g":"clap","at":0.3,"repeat":4}]}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg=await b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror",lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type=="error" and errs.append("console:"+m.text))
        await pg.goto("http://localhost:8793/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("localStorage.removeItem('juneEnhMoves1')")
        try: await pg.fill("#nameFirst","Tom",timeout=1500); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate("__june.S.enh.name='Tom'; document.getElementById('namecard').hidden=true")
        await pg.evaluate("""window.__fake = (ans, plan) => __june.setSample(async pr => { window.__lastPr = pr; return /private mind/.test(pr) ? { text: '{}' } : /motion planner/.test(pr) ? { text: JSON.stringify(plan) } : { text: JSON.stringify(ans) }; })""")
        for i in range(6): await pg.locator("#screen").click(position={"x":180,"y":530}); await pg.wait_for_timeout(120)
        await pg.evaluate("""(() => { const j=__june; let add=0; for(;;add+=10){ const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3); if(d.getDay()===1 && d.getHours()===14) break; } j.S.debugOffset += add*60e3; })()""")
        await pg.evaluate("__june.S.love = 70")
        await pg.evaluate(SET+"(['welcome','living_couch','stand'])"); await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(1500); await settle(pg)
        pr=await pg.evaluate("__june.prompts()[0]"); i=pr.index("If he asks you to do"); print(pr[i:i+200]); print('new_move' in pr[-900:])
        # 1 new standing move
        await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'happy','gesture':'none','say':'A bow and a wave? Well, how is this, darling?'}],'body':'none','new_move':'a little bow, then a wave with both hands','love':0})}, {json.dumps(PLAN)})")
        await pg.evaluate("__june.chatSend('Do a little bow and wave at me with both hands')")
        await record(pg,"new_bow_wave",26)
        print("INV", await pg.evaluate("JSON.stringify(__june.invented)"))
        print("STORE", await pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('juneEnhMoves1')).own.map(o=>[o.recipe.name,o.asked]))"))
        print("STATUS", await pg.evaluate("JSON.stringify(JuneMotion.byName['own_bow_wave'] && [JuneMotion.byName['own_bow_wave'].status, JuneMotion.byName['own_bow_wave'].notes])"))
        # 2 asked again: planner says existing draft
        await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'happy','gesture':'none','say':'Again? Alright, just for you.'}],'body':'none','new_move':'the little bow and two-handed wave again','love':0})}, {{'existing':'own_bow_wave'}})")
        await pg.evaluate("__june.chatSend('Do that bow and wave again')")
        await pg.wait_for_timeout(3000)
        print("INV2", await pg.evaluate("JSON.stringify(__june.invented)"), "planner saw draft:", await pg.evaluate("/own_bow_wave/.test(window.__lastPr||'')"))
        await pg.wait_for_timeout(6000)
        # draft must not be in her own picks
        pr=await pg.evaluate("__june.prompts()[0]"); j=pr.index("BODY MOVES"); print("draft listed for her own picks:", "own_bow_wave" in pr[j:j+3000])
        # 3 seated
        await pg.evaluate(SET+"(['welcome','living_couch','sit'])"); await pg.evaluate("__june.goTo('living_couch')")
        await pg.evaluate("__fake({beats:[{face:'happy',gesture:'none',say:'Sit with me, then.'}],move:'living_couch.couch',body:'none',love:0},{})"); await pg.evaluate("__june.chatSend('Sit down on the couch')")
        await pg.wait_for_timeout(9000); await settle(pg)
        await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'beaming','gesture':'none','say':'Oh, bravo! That was wonderful news.'}],'body':'none','new_move':'clap her hands from her seat','love':1})}, {json.dumps(SEATED)})")
        await pg.evaluate("__june.chatSend('I got the promotion! Give me a round of applause')")
        await record(pg,"new_seated_clap",24)
        print("INV3", await pg.evaluate("JSON.stringify(__june.invented)"))
        # 4 planner returns junk -> closest approved
        await pg.evaluate(f"__fake({json.dumps({'beats':[{'face':'happy','gesture':'none','say':'Like this?'}],'body':'none','new_move':'blow you a kiss from the couch','love':0})}, 'zzz')")
        await pg.evaluate("__june.chatSend('blow me a kiss from there')"); await pg.wait_for_timeout(2500)
        print("INV4", await pg.evaluate("JSON.stringify(__june.invented)"))
        print("ERR",errs); await b.close()
asyncio.run(main()); srv.terminate()
