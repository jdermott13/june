# speed of the lighting and the lamp fade when she leaves a room. python3 tools/light_perf.py outDir
import asyncio, sys, os, functools, threading, http.server, base64
from playwright.async_api import async_playwright
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../game")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8792), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8792/index.html?fast"); await pg.wait_for_function("window.__june && JuneLight.on")
        print(await pg.evaluate("""async () => {
          const man=await (await fetch('assets/manifest.json')).json(), im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='assets/'+man.sheets[man.rooms.living_couch.bg[0]]});
          const J=JuneLight, r=man.rooms.living_couch.bg, res={};
          let t=performance.now(); for(let i=0;i<40;i++) J.piece('living_couch',J.dayLight(300+i*17),(i%2),im,r,0,0,true); res.relight_ms=(performance.now()-t)/40;
          const c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');
          t=performance.now(); for(let i=0;i<300;i++) J.drawHer(g,k=>k.drawImage(im,0,0,80,150,40,40,80,150),[.8,.7,.6],{dir:1,c:'#ffdc96',a:.4}); g.getImageData(0,0,1,1); res.her_ms=(performance.now()-t)/300;
          // every minute of the day in every room: no bad numbers, noon = the approved colours exactly
          let bad=0; for(const v of man.order) for(let m=0;m<1440;m+=7) for(const l of [0,.5,1]) { const L=J.dayLight(m), h=J.onHer(v,L,l,90,120); if(h.some(x=>!(x>.3&&x<=1.0001))) bad++; }
          res.bad=bad; res.noon=J.onHer('dining',J.dayLight(720),0,90,120);
          let jump=0,prev=null; for(let m=0;m<=1440;m++){const L=J.dayLight(m); if(prev) jump=Math.max(jump,...L.amb.map((x,i)=>Math.abs(x-prev[i]))); prev=L.amb;} res.biggest_step_per_minute=jump; return res; }"""))
        # evening: she walks out of the living room and the lamp goes off behind her
        await pg.evaluate("""() => { const j=__june,S=j.S; S.love=50;S.tier=2;S.intro=true;S.greeted='x'; const n=document.getElementById('nameFirst'); if(n){n.value='Tom';document.getElementById('nameSave').click();}
          let add=0; for(;;add++){const d=new Date(Date.now()+S.shift*3600e3+S.debugOffset+add*60e3); if(d.getDay()===1&&d.getHours()===20&&d.getMinutes()===5)break;} S.debugOffset+=add*60e3;
          S.enh.sprites=true; const now=Date.now()+S.debugOffset,B=j.brain(); B.cur={act:'evening',view:'living_couch',spot:'sit',from:now,until:now+40*60e3,by:'test'}; j.goTo('living_couch'); }""")
        await pg.wait_for_timeout(1500)
        await pg.evaluate("""() => { const j=__june,now=Date.now()+j.S.debugOffset; j.dlg.queue=[];j.dlg.cur=null; j.brain().cur={act:'sewing',view:'living_radio',spot:'sew',from:now,until:now+40*60e3,by:'test'}; }""")
        last = None
        for i in range(44):
            u, st = await pg.evaluate("(()=>{__june.dlg.queue=[];__june.dlg.cur=null;const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);const p=g.getImageData(100,30,1,1).data;return [c.toDataURL(),(__june.vis?__june.vis.mode:'gone')+' wall '+[...p].slice(0,3)]})()")
            open(f"{OUT}/w{i:02d}.png", "wb").write(base64.b64decode(u.split(",")[1]))
            if st != last: print(i, st); last = st
            await pg.wait_for_timeout(180)
        print("errors", errs); await b.close()
asyncio.run(main())
