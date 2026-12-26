"""The radio and house sounds in the real game. python3 play.py outDir part(radio|house|cpu)"""
import asyncio,sys,os,functools,threading,http.server,json,base64,subprocess,time
from playwright.async_api import async_playwright
OUT,PART=sys.argv[1:3]; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header("Cache-Control","no-store"); super().end_headers()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=os.environ.get("GAME","/home/user/enh/game"))); threading.Thread(target=srv.serve_forever,daemon=True).start()
SET="""([act,day,hh,view])=>{const j=__june,S=j.S;S.love=70;S.intro=true;S.enh=S.enh||{};S.enh.name="Tom";let a=0;for(;;a++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+a*60e3);if(d.getDay()===day&&d.getHours()===hh)break}S.debugOffset+=a*60e3;S.mood=null;S.called=null;S.date=null;const n=Date.now()+S.debugOffset;
 const B=j.brain();B.pos=null;B.cur=act?{act,view:ACTIVITIES[act].view,spot:ACTIVITIES[act].spot,from:n-1e3,until:n+36e5}:null;if(S.radio)S.radio.hold=0;j.goTo(view||j.plan().view)}"""
ST="(()=>{const j=__june,a=JuneAudio.state;return {act:j.plan().act,view:j.S.view,mode:j.vis&&j.vis.mode,mv:j.stg&&j.stg.d.move,radio:j.S.radio&&(j.S.radio.on?j.S.radio.at+'/'+j.S.radio.st+'/'+j.S.radio.song:'off'),ctx:a.ctx,song:a.song,where:a.where,loops:a.loops,log:JuneAudio.log.join(' ')}})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg=await (await b.new_context(viewport={"width":390,"height":844},timezone_id="America/Chicago")).new_page(); errs=[]
        pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && __june.S && window.JuneStage")
        ev=pg.evaluate
        async def shot(n): await pg.locator("#screen").screenshot(path=f"{OUT}/{n}.png")
        async def tap(x,y):
            bb=await pg.locator("#screen").bounding_box(); await pg.mouse.click(bb["x"]+x*bb["width"]/180,bb["y"]+y*bb["height"]/320); await pg.wait_for_timeout(250)
        async def quiet(): await ev("__june.dlg.queue=[],__june.dlg.cur=null")
        async def drawn(t=40):
            for i in range(t*4):
                await quiet()
                if await ev("!!(__june.vis&&__june.vis.mode==='idle'&&__june.stg&&__june.stg.idx>=__june.stg.chain.length&&!/walk/.test(__june.stg.d.move)&&__june.stageOn())"): return
                await pg.wait_for_timeout(250)
        async def washready():
            for i in range(800):
                await quiet()
                if await ev("/^wash_/.test((__june.stg||{d:{move:''}}).d.move)"): print("washing after",i/4); return
                await pg.wait_for_timeout(250)
        if PART=="radio":
            print("start",json.dumps(await ev("[JuneAudio.cfg,JuneAudio.state.ctx]")))
            await ev(SET,["evening",2,19,"living_radio"]); await pg.wait_for_timeout(1200); await quiet(); print("muted, evening",json.dumps(await ev(ST))); await shot("off")
            await tap(170,32); await pg.wait_for_timeout(800); print("sound on",json.dumps(await ev(ST)))
            for v in ("living_radio","living_couch","dining","kitchen_sink","bathroom","porch"): await ev("v=>__june.goTo(v)",v); await pg.wait_for_timeout(300); print(v,json.dumps((await ev(ST))["where"]))
            await ev("__june.goTo('living_radio')"); await quiet(); await tap(142,140); await shot("menu"); print("menu",await ev("__june.menu&&__june.menu.items.map(i=>i.label)"))
            await ev("__june.menu.items[1].fn()"); await pg.wait_for_timeout(700); print("picked",json.dumps(await ev(ST))); await shot("on")
            await ev("__june.goTo('kitchen_sink')"); await quiet(); await tap(135,106); await ev("__june.menu.items[0].fn()"); await pg.wait_for_timeout(600); print("kitchen set",json.dumps(await ev(ST))); await shot("kitchen")
            print(await ev("__june.radioText()")); print("in prompt",await ev("(()=>{const t=__june.chatPrompt('hi');return [t.includes(__june.radioText()),t.split('THE RADIO')[1].slice(0,420)]})()"))
            await ev(SET,["evening",2,19,None]); await drawn(); print("before ask",json.dumps(await ev(ST)))
            R=json.dumps(dict(beats=[dict(face="happy",gesture="none",say="Of course, darling.")],action="none",outfit="none",move="none",activity="none",radio="party",body="none",new_move="none",love=0))
            await ev("t=>{JuneAudio.log.length=0;__june.setSample(async p=>({text:t}));__june.chat('put on something to dance to')}",R)
            last=None; t0=time.time()
            while time.time()-t0<75:
                await pg.wait_for_timeout(200); await quiet()
                r=await ev("(()=>{const j=__june,e=j.radioErr;if(e&&j.S.view!==e.view&&!j.vis)j.goTo(e.view);return [e&&e.phase,j.S.view,j.vis&&j.vis.mode,j.vis&&j.vis.spot,j.stg&&(j.stg.idx<j.stg.chain.length?j.stg.chain[j.stg.idx].move:j.stg.d.move),j.S.radio.st,j.S.radio.at]})()")
                if r!=last: print(round(time.time()-t0,1),r); last=r
                if r[0]=="reach": await shot(f"reach{int((time.time()-t0)*5)%1000:03d}")
                if r[0] is None and time.time()-t0>8: break
            await pg.wait_for_timeout(4000); print("after",json.dumps(await ev(ST)))
            for i in range(4): print(await ev("(()=>{__june.S.uses={};__june.doAction('radio');return __june.dlg.queue.map(q=>q.t).concat(__june.dlg.cur?__june.dlg.cur.t:[])})()"))
            await ev(SET,[None,2,3,None]); await pg.wait_for_timeout(1500); print("asleep",json.dumps(await ev(ST)))
            await tap(170,32); await pg.wait_for_timeout(600); print("sound off",json.dumps(await ev(ST)))
        if PART=="house":
            await tap(170,32)
            for a,d,h in [x for x in (("breakfast",2,7),("dishes",2,9),("scrub",2,9),("baking",2,10),("dusting",2,10),("sewing",2,14),("knitting",2,14),("magazine",2,14),("hangwash",2,11),("porchsit",2,20),("yardsit",2,17)) if x[0] in sys.argv[3].split(",")]:
                await ev(SET,[a if a!="breakfast" else None,d,h,ACT.get(a)]); await (washready() if a=="hangwash" else drawn(110 if a=="sewing" else 45)); await ev("JuneAudio.log.length=0;0"); L={}
                for i in range(24 if a!="hangwash" else 110):
                    await quiet(); await pg.wait_for_timeout(250); r=await ev(ST); L.update({k:v for k,v in r["loops"].items() if v})
                await shot("h_"+a); print(a,await ev("__june.stageOn()"),r["view"],r["mode"],r["mv"],L,"|",r["log"],"| radio",r["radio"])
            await ev("JuneAudio.log.length=0;__june.S.date={id:'dance',phase:'at',t0:Date.now(),done:[]};0"); await pg.wait_for_timeout(800); print("date",json.dumps(await ev(ST))); await shot("date"); await ev("__june.S.date=null;0")
            print("record",await ev("JuneAudio.playRecord()")); await ev("__june.goTo('living_radio')"); await pg.wait_for_timeout(1600); print(json.dumps(await ev(ST)),await ev("__june.radioText()")); await ev("JuneAudio.stopRecord()"); await pg.wait_for_timeout(500); print(json.dumps(await ev(ST)))
        if PART=="cpu":
            await ev(SET,["evening",2,19,"living_radio"]); await drawn()
            def cpu(): return sum(float(x) for x in subprocess.run("ps -eo cputimes,args|grep '[c]hrome-linux64'|awk '{print $1}'",shell=True,capture_output=True,text=True).stdout.split())
            c=cpu(); await pg.wait_for_timeout(15000); print("cpu s in 15 s, sound off",cpu()-c)
            await tap(170,32); await ev("__june.radioSet(true,'party','living')"); await pg.wait_for_timeout(2000); c=cpu(); u=await ev("JuneAudio.state.i"); await pg.wait_for_timeout(15000); print("sound on",cpu()-c,"notes",await ev("JuneAudio.state.i")-u)
        print("errors",errs); await b.close()
ACT={}
asyncio.run(main())
