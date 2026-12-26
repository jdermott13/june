"""Weather stills in the real game, no June needed. python3 tools/weather_shots.py out.png "view,HH:MM,kind,season[,MM-DD]" ...   (GAME=folder, COLS=n, SCALE=n)"""
import asyncio, sys, os, functools, threading, http.server, base64, io
from playwright.async_api import async_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.environ.get("GAME", "game"))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GRAB = "(()=>{const s=document.getElementById('screen'),c=document.createElement('canvas');c.width=180;c.height=320;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(s,0,0,s.width,s.height,0,0,180,320);return c.toDataURL()})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg = await b.new_page(viewport={"width": 390, "height": 844}); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.__june && window.JuneWeather && JuneWeather.on && JuneLight.on")
        ims = []
        for s in sys.argv[2:]:
            v, t, k, se, *md = s.split(","); h, m = map(int, t.split(":"))
            await pg.evaluate("""([v,h,m,k,se,md])=>{const S=__june.S;S.intro=true;S.greeted='x';S.shift=0;document.getElementById('namecard').hidden=true;const d=new Date();if(md){const [a,b]=md.split('-');d.setMonth(+a-1,+b)}d.setHours(h,m,30,0);S.debugOffset=d-Date.now();S.dev.wx=k||null;S.dev.season=se||null;S.view=v;__june.dlg.queue=[];__june.dlg.cur=null}""", [v, h, m, k, se, md[0] if md else None])
            await pg.wait_for_timeout(700); await pg.evaluate("__june.dlg.queue=[];__june.dlg.cur=null"); await pg.wait_for_timeout(120)
            ims.append(Image.open(io.BytesIO(base64.b64decode((await pg.evaluate(GRAB)).split(",")[1]))).convert("RGB").crop((0, 22, 180, 236)))
        n = int(os.environ.get("COLS", 4)); z = int(os.environ.get("SCALE", 3)); o = Image.new("RGB", (180 * n, 214 * -(-len(ims) // n)))
        for i, im in enumerate(ims): o.paste(im, (i % n * 180, i // n * 214))
        o.resize((o.width * z, o.height * z), 0).save(sys.argv[1]); print("errors:", errs); await b.close()
asyncio.run(main())
