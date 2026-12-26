"""python dates_frames.py <game dir> <place> <move,move,...>   plays her moves on a date and logs EVERY drawn frame; reports any single frame whose posture jumps and comes straight back (flickers)"""
import asyncio, functools, http.server, os, sys, threading
from playwright.async_api import async_playwright
G, ID, MOVES = sys.argv[1:4]; SET = open(os.path.dirname(os.path.abspath(__file__)) + "/dates_test.py").read().split('SET = """')[1].split('"""')[0]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=G)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HOOK = """()=>{const o=JuneStage.draw;window.__log=[];JuneStage.draw=function(c,en,i,x,y,f){
 // the top of her head in this frame, read from the picture (cached)
 en.__top=en.__top||{};if(en.__top[i]===undefined){const k=document.createElement('canvas');k.width=en.w;k.height=en.h;const g=k.getContext('2d');g.drawImage(en.img,(i%en.cols)*en.w,Math.floor(i/en.cols)*en.h,en.w,en.h,0,0,en.w,en.h);const a=g.getImageData(0,0,en.w,en.h).data;let q=3;while(q<a.length&&!a[q])q+=4;en.__top[i]=Math.floor((q>>2)/en.w)}
 window.__log.push([en.key.split('|')[1],i,Math.round(y+en.__top[i]),Math.round(performance.now())]);return o.apply(this,arguments)}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); c = await b.new_context(viewport={"width": 390, "height": 844}, timezone_id="America/Chicago", service_workers="block"); pg = await c.new_page()
        pg.on("pageerror", lambda e: print("PAGEERROR", e))
        await pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html?fast"); await pg.wait_for_function("window.__june&&__june.S&&__june.vis!==undefined"); await pg.wait_for_timeout(1200)
        try: await pg.fill("#nameFirst", "Tom", timeout=800); await pg.click("#nameSave")
        except Exception: pass
        await pg.evaluate(SET, [5, 20, 85]); await pg.wait_for_function("__june.dateWhy('drivein')===null", timeout=8000)
        await pg.evaluate("n=>{const j=__june;j.vis=null;j.S.date={id:n,phase:'at',t0:Date.now(),at:1,done:[]};j.dlg.cur=null;j.dlg.queue=[]}", ID)
        await pg.wait_for_function("!!__june.dateBody", timeout=60000); await pg.evaluate(HOOK)
        for m in MOVES.split(","):
            await pg.evaluate("m=>{__june.setSample(async q=>({text:JSON.stringify({beats:[{face:'happy',say:'Like this?'}],body:m,love:0})}));__june.dateChat('do it')}", m)
            try: await pg.wait_for_function("__june.dateBody&&__june.dateBody.mode==='act'", timeout=25000, polling=30); await pg.wait_for_function("__june.dateBody.mode!=='act'&&!__june.dateLine.length", timeout=20000, polling=30)
            except Exception: print(m, "NOT PLAYED")
            await pg.wait_for_timeout(500); await pg.evaluate("__june.dlg.cur=null;__june.dlg.queue=[]")
        L = await pg.evaluate("__log"); await b.close()
        runs = []
        for n, i, top, t in L:
            if runs and runs[-1][0] == n: runs[-1][2] = i; runs[-1][3] += 1; runs[-1][5] = top
            else: runs.append([n, i, i, 1, top, top])
        bad = [(L[k - 1], L[k], L[k + 1]) for k in range(1, len(L) - 1) if abs(L[k][2] - L[k - 1][2]) > 6 and abs(L[k][2] - L[k + 1][2]) > 6]
        jump = [(L[k - 1], L[k]) for k in range(1, len(L)) if abs(L[k][2] - L[k - 1][2]) > 14]
        print(ID, len(L), "frames; move: first frame, last frame, how many drawn, head top at start and end"); [print("  ", *r) for r in runs]
        print("FLICKERS", len(bad), *bad, sep="\n  "); print("JUMPS", len(jump), *jump, sep="\n  ")
asyncio.run(main())
