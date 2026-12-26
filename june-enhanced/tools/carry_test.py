# usage: carry_test.py port outDir name thing view spot when(hold|bring|use|asleep) action [follow]
import asyncio, subprocess, time, json, sys, os
from playwright.async_api import async_playwright
from PIL import Image
port,OUT,name,thing,view,spot,when,action=sys.argv[1:9]; follow=len(sys.argv)>9
G=os.environ.get("GAME","/home/user/enh/game")
srv=subprocess.Popen(["python3","-m","http.server",port,"-d",G],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs(OUT,exist_ok=True)
SET="""(a => { const B=__june.brain(), S=__june.S; B.pos=null; const now=Date.now()+S.debugOffset; B.cur={act:a[0],view:a[1],spot:a[2],from:now,until:now+40*60e3,by:'test'}; })"""
ST="JSON.stringify([__june.carry&&__june.carry.phase,!!(__june.carry&&__june.carry.hidden),!!__june.carryAfter,__june.S.view,(__june.vis||{}).view,(__june.vis||{}).spot,(__june.vis||{}).mode,__june.stg&&__june.stg.d&&__june.stg.d.move,__june.dlg.cur&&__june.dlg.cur.t.slice(0,60),!!__june.pose])"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg=await b.new_page(viewport={"width":390,"height":844}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:(m.type=="error" or "carry" in m.text) and errs.append(m.text))
    await pg.goto(f"http://localhost:{port}/index.html?fast"); await pg.wait_for_timeout(1500)
    try: await pg.fill("#nameFirst","Tom",timeout=1500); await pg.click("#nameSave")
    except Exception: pass
    await pg.evaluate("__june.S.enh.name='Tom'; document.getElementById('namecard').hidden=true")
    await pg.evaluate("window.__fake=ans=>__june.setSample(async pr=>/private mind/.test(pr)?{text:'{}'}:{text:JSON.stringify(ans)})")
    for i in range(6): await pg.locator("#screen").click(position={"x":180,"y":530}); await pg.wait_for_timeout(120)
    hr=14
    await pg.evaluate("(h=>{const j=__june;let add=0;for(;;add+=10){const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset+add*60e3);if(d.getDay()===1&&d.getHours()===h)break;}j.S.debugOffset+=add*60e3;})(%d)"%hr)
    await pg.evaluate("(()=>{const S=__june.S,n=Date.now()+S.debugOffset;S.love=70;S.gifts=Object.assign(S.gifts||{},{flowers:1,chocolates:1,record:2,perfume:1});S.giftAt={flowers:n,chocolates:n};})()")
    if when=="asleep": await pg.evaluate("(()=>{const n=Date.now()+__june.S.debugOffset;__june.brain().pos={view:'dining',spot:'stand',until:n+9*3600e3,doing:'with you'};})()"); await pg.evaluate(f"__june.goTo('{view}')"); await pg.wait_for_timeout(5000)
    else: await pg.evaluate(SET+f"(['welcome','{view}','{spot}'])"); await pg.evaluate(f"__june.goTo('{view}')"); await pg.wait_for_timeout(6000)
    await pg.evaluate("__fake("+json.dumps({"beats":[{"face":"happy","gesture":"none","say":"Of course, darling."}],"body":"fetch_"+thing,"love":0})+")")
    await pg.evaluate("__june.chatSend('Can you show me?')")
    frames=[];last=None;t0=time.time();asked=0;done=0
    while time.time()-t0<(88 if when=="asleep" else 85):
      c=json.loads(await pg.evaluate(ST)); el=round(time.time()-t0,1)
      if json.dumps(c)!=last: print(name,el,c,flush=True); last=json.dumps(c)
      if not asked and c[0]==("hold" if when=="asleep" else when) and c[1]:
        asked=time.time()
        if when=="asleep": await pg.evaluate("(()=>{const j=__june,d0=j.S.debugOffset;for(;;){const d=new Date(Date.now()+j.S.shift*3600e3+j.S.debugOffset);if(d.getHours()===23&&d.getMinutes()>=40)break;j.S.debugOffset+=1000*60;}const D=j.S.debugOffset-d0;j.brain().pos.until+=D;j.carry.start+=D;j.carry.until+=D-35000;j.carry.at+=D;})()")
        else:
          await pg.evaluate("__fake("+json.dumps({"beats":[{"face":"happy","gesture":"none","say":"Come here, you."}],"action":action,"love":0})+")")
          await pg.evaluate("__june.chatSend('Come here')")
      if asked and follow and c[0]=="ret" and c[4]!=c[3] and not done: await pg.evaluate("__june.goTo('living_radio')")
      if asked:
        await (await pg.query_selector("#screen")).screenshot(path=f"/tmp/r4/{name}.png"); frames.append((time.time(),Image.open(f"/tmp/r4/{name}.png").convert("RGB")))
      if asked and c[9]: done=done or time.time()
      if when=='asleep' and asked and c[0] is None and time.time()-asked>4: done=done or time.time()
      if done and time.time()-done>3: break
      await pg.wait_for_timeout(120)
    print(name,"ERR",errs,"scene played" if done else "NO SCENE")
    if frames:
      d=[max(40,int((frames[i+1][0]-frames[i][0])*1000)) if i+1<len(frames) else 800 for i in range(len(frames))]
      fs=[f.resize((f.width,f.height)) for _,f in frames]; fs[0].save(f"{OUT}/{name}.gif",save_all=True,append_images=fs[1:],duration=d,loop=0)
    await b.close()
asyncio.run(main()); srv.terminate()
