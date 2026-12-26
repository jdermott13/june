# every room, every minute of the day, lamps off and on: the biggest change from one minute to the next, and noon = the approved art.
# also the moon coming out, as a strip. python3 tools/light_check.py out.png
import asyncio, sys, os, functools, threading, http.server, base64
from playwright.async_api import async_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../game")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8811), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """async (v) => { const man=await (await fetch('assets/manifest.json')).json(), J=JuneLight, r=man.rooms[v].bg;
 const im=await new Promise(k=>{const i=new Image();i.onload=()=>k(i);i.src='assets/'+man.sheets[r[0]]}); const o=[];
 const raw=document.createElement('canvas');raw.width=180;raw.height=236;const g=raw.getContext('2d');g.drawImage(im,r[1],r[2],180,236,0,0,180,236);const R=g.getImageData(0,0,180,236).data;
 for(const lamp of [0,1]) { let prev=null,worst=0,at=0,nsum=0,nat=0; for(let m=0;m<=1440;m++){ const a=J.piece(v,J.dayLight(m),lamp,im,r,0,0,true).getContext('2d').getImageData(0,0,180,236).data;
   if(prev&&prev!==a){let w=0,big=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-prev[i]);if(d>w)w=d;if(d>16)big++;} if(w>worst){worst=w;at=m} if(big>nsum){nsum=big;nat=m}} prev=a; }
   o.push({lamp,worst,at:(at/60|0)+':'+at%60,manyPixels:nsum,manyAt:(nat/60|0)+':'+nat%60}); }
 return [v,JSON.stringify(o)]; }"""
STRIP = """async () => { const man=await (await fetch('assets/manifest.json')).json(), r=man.rooms.living_couch.bg; const im=await new Promise(k=>{const i=new Image();i.onload=()=>k(i);i.src='assets/'+man.sheets[r[0]]});
 const T=[1185,1200,1215,1230,1245,1260], K=6, c=document.createElement('canvas'); c.width=T.length*(50*K+8)+8; c.height=66*K+34; const g=c.getContext('2d'); g.fillStyle='#fbf6ea'; g.fillRect(0,0,c.width,c.height); g.imageSmoothingEnabled=false; g.font='18px sans-serif';
 T.forEach((m,i)=>{ const x=8+i*(50*K+8); g.fillStyle='#46322c'; g.fillText((m/60-12|0)+':'+String(m%60).padStart(2,'0')+' PM',x,20); g.drawImage(JuneLight.piece('living_couch',JuneLight.dayLight(m),1,im,r,0,0,true),128,36,50,66,x,30,50*K,66*K); }); return c.toDataURL(); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")
        async def page():
            pg = await b.new_page(); await pg.goto("http://127.0.0.1:8811/sw.js"); await pg.set_content("<html></html>"); await pg.add_script_tag(url="http://127.0.0.1:8811/light.js")
            await pg.evaluate("async()=>{const man=await (await fetch('assets/manifest.json')).json();const i=await new Promise(k=>{const i=new Image();i.onload=()=>k(i);i.src='assets/light_masks.png'});JuneLight.setMasks(i,man.order);}"); return pg
        V = ["kitchen_stove", "kitchen_sink", "dining", "living_couch", "living_radio", "bedroom_bed", "bedroom_dresser"]
        async def lane(k):
            pg = await page()
            if k == 0: open(sys.argv[1], "wb").write(base64.b64decode((await pg.evaluate(STRIP)).split(",")[1]))
            for v in V[k::3]: print(await pg.evaluate(JS, v), flush=True)
        await asyncio.gather(*[lane(k) for k in range(3)]); await b.close()
asyncio.run(main())
