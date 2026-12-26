"""Works out every tune and house sound in the browser and writes them as wav. python3 render.py outDir"""
import asyncio,sys,os,functools,threading,http.server,base64,wave
import numpy as np
from playwright.async_api import async_playwright
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header("Cache-Control","no-store"); super().end_headers()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory="/home/user/enh/game")); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""async([k,i])=>{const f=await JuneAudio.render(k,i),o=new Int16Array(f.length);let pk=0;for(let j=0;j<f.length;j++){pk=Math.max(pk,Math.abs(f[j]));o[j]=Math.max(-1,Math.min(1,f[j]))*32767}let s='';const u=new Uint8Array(o.buffer);for(let j=0;j<u.length;j+=32768)s+=String.fromCharCode.apply(null,u.subarray(j,j+32768));return [btoa(s),pk]}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"); pg=await b.new_page()
        await pg.goto(f"http://127.0.0.1:{srv.server_port}/manifest.webmanifest"); await pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?fast"); await pg.wait_for_function("window.JuneAudio&&window.JuneSongs")
        L=[("song",x) for x in await pg.evaluate("Object.keys(JuneSongs.SONGS)")]; n=await pg.evaluate("JuneAudio.names"); L+=[("sfx",x) for x in n["sfx"]]+[("loop",x) for x in n["loops"]]
        for k,i in L:
            s,pk=await pg.evaluate(JS,[k,i]); d=np.frombuffer(base64.b64decode(s),"<i2"); sr=32000 if k=="song" else 22050
            with wave.open(f"{OUT}/{k}_{i}.wav","wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(d.tobytes())
            x=d/32768.; F=np.abs(np.fft.rfft(x[:sr*20]))**2; f=np.fft.rfftfreq(len(x[:sr*20]),1/sr); print(k,i,f"{len(x)/sr:.1f}s peak {pk:.2f} rms {np.sqrt((x**2).mean()):.3f} centroid {(F*f).sum()/F.sum():.0f}Hz nan {np.isnan(pk)}")
        await b.close()
asyncio.run(main())
