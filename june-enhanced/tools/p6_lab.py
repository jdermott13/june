# Phase 6 browser check: gallery + ask (with a stand-in brain) in headless Chrome, phone size.
# python3 tools/p6_lab.py gameDir outDir
import asyncio, subprocess, time, sys, json
from playwright.async_api import async_playwright
SRC, OUT = sys.argv[1], sys.argv[2]
import os; os.makedirs(OUT, exist_ok=True)
srv = subprocess.Popen(["python3", "-m", "http.server", "8767"], cwd=SRC, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
FAKE = """window.claude = { use: async (cap) => async (prompt) => {
  window.__asks = (window.__asks || 0) + 1; window.__lastPrompt = prompt;
  if (/twirl please/.test(prompt)) return { text: '{"existing":"twirl"}' };
  if (/broken/.test(prompt)) return { text: '{"name":"bad","label":"Bad","steps":[{"move":"fly"}],"gestures":[{"g":"backflip"}]}' };
  return { text: 'Here you go: {"name":"shy_greeting","label":"Shy greeting","says":"a shy wave and a hand to her cheek","face":"bashful","speed":1,"steps":[{"move":"stand_B","seconds":4}],"gestures":[{"g":"wave_small","hand":"right","at":0.3,"repeat":2},{"g":"hand_to_cheek","hand":"left","at":2.2}]}' };
} };"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.add_init_script(FAKE)
        await pg.goto("http://localhost:8767/index.html"); await pg.wait_for_timeout(2500)
        await pg.evaluate("localStorage.removeItem('juneEnhMoves1')")
        await pg.evaluate("document.getElementById('namecard').hidden=true; document.getElementById('settings').hidden=false"); await pg.wait_for_timeout(200)
        await pg.click("#openBody"); await pg.wait_for_timeout(300)
        groups = await pg.evaluate("[...document.querySelectorAll('#blMove optgroup')].map(g => g.label + ' (' + g.children.length + ')')")
        print("groups:", groups)
        async def wait_done(limit=90000):
            return await pg.evaluate("""(lim) => new Promise(r => { const t0 = performance.now(); let worst = 0, last = t0;
              function f(now){ worst = Math.max(worst, now - last); last = now; const s = __bodylab.state;
                if ((s && s.done) || now - t0 > lim) r({ secs: (now - t0) / 1000, worst, s }); else requestAnimationFrame(f); } requestAnimationFrame(f); })""", limit)
        await pg.evaluate("__bodylab.set({move:'own_little_dance'})"); r = await wait_done()
        print("little_dance baked", round(r["secs"], 1), "s, worst frame gap", round(r["worst"]), "ms", json.dumps(r["s"]["checks"]))
        await pg.wait_for_timeout(1500)
        print("draft row:", await pg.inner_text("#blDraftState"), "|", (await pg.inner_text("#blDraftNotes"))[:160])
        await pg.click("#blReject"); await pg.wait_for_timeout(200)
        print("after reject:", await pg.inner_text("#blDraftState"))
        await pg.click("#blApprove"); await pg.wait_for_timeout(200)
        print("after approve:", await pg.inner_text("#blDraftState"), await pg.evaluate("localStorage.getItem('juneEnhMoves1')"))
        await pg.locator("#blNew").scroll_into_view_if_needed(); await pg.screenshot(path=f"{OUT}/gallery_draft.png")
        for q in ["a shy hello", "twirl please", "something broken"]:
            await pg.fill("#blAskIn", q); await pg.click("#blAsk")
            await pg.wait_for_function("!document.getElementById('blAsk').disabled", timeout=120000)
            print("ask", repr(q), "->", await pg.inner_text("#blAskStatus"))
        r = await wait_done(); print("asked move baked", r["s"]["move"], round(r["secs"], 1), "s", json.dumps(r["s"]["checks"]))
        await pg.wait_for_timeout(1200)
        await pg.locator("#blNew").scroll_into_view_if_needed(); await pg.screenshot(path=f"{OUT}/gallery_asked.png")
        print("prompt size chars:", await pg.evaluate("(window.__lastPrompt||'').length"))
        # reload: approvals and her own drafts survive
        await pg.reload(); await pg.wait_for_timeout(2500)
        print("after reload:", await pg.evaluate("[JuneMotion.byName.own_little_dance.status, Object.keys(JuneMotion.byName).filter(n => n.startsWith('own_shy_greeting'))]"))
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main()); srv.terminate()
