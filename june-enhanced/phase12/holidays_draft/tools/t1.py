import sys, asyncio, subprocess, time, json
from playwright.async_api import async_playwright
OUT = "/home/user/enh/out"
srv = subprocess.Popen(["python3", "-m", "http.server", "8766", "-d", "/home/user/enh/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
FAKE = """
window.__replies = [];
window.__prompts = [];
window.claude = { use: async n => n === 'sample' ? Object.assign(async (input, o) => { window.__prompts.push(input); await new Promise(r=>setTimeout(r,600)); return { text: window.__replies.shift() || '{"beats":[{"face":"happy","gesture":"none","say":"Hello!"}],"action":"none","outfit":"none","love":0}' }; }, { limits: async () => ({}) }) : null };
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE)
        await pg.goto("http://localhost:8766/index.html")
        await pg.wait_for_timeout(2000)
        if await pg.locator("#namecard").is_visible(): await pg.click("#nameLater")
        for i in range(6):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(250)
        # put her here, awake, content
        await pg.evaluate("__june.S.love = 85; __june.S.dev.unlimited = true; __june.skip(9)")
        await pg.wait_for_timeout(1500)
        print(await pg.evaluate("JSON.stringify({p: __june.plan().act, view: __june.S.view, here: __june.ctx().here})"))
        await pg.evaluate("__june.goTo(__june.plan().view)"); await pg.wait_for_timeout(4000)
        print(await pg.evaluate("JSON.stringify({here: __june.ctx().here, vis: __june.vis && __june.vis.mode})"))
        await pg.evaluate("__june.openMenu('talk')"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/01_chat_open.png")
        await pg.fill("#chatIn", "Call me Tom"); await pg.press("#chatIn", "Enter"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f"{OUT}/02_named.png")
        await pg.evaluate("""__replies.push(JSON.stringify({beats:[{face:'bashful',gesture:'hand_to_mouth',say:'*blushes* Oh, Tom—you say the sweetest things! 😊'},{face:'happy',gesture:'hearts',say:'(twirls) I made your favorite.'}],action:'none',outfit:'none',love:1}))""")
        await pg.click("#chatIn"); await pg.fill("#chatIn", "You look lovely today, June."); await pg.press("#chatIn", "Enter")
        await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/03_thinking.png")
        await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{OUT}/04_reply.png")
        print("dlg:", await pg.evaluate("JSON.stringify([__june.dlg.cur, __june.dlg.queue])"))
        await pg.wait_for_timeout(3000)
        await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(200)
        await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f"{OUT}/05_beat2.png")
        # action: hug
        await pg.evaluate("""__replies.push(JSON.stringify({beats:[{face:'beaming',gesture:'none',say:'Come here, you!'}],action:'hug',outfit:'none',love:1}))""")
        await pg.evaluate("__june.openMenu('talk')"); await pg.fill("#chatIn", "Come give me a hug"); await pg.press("#chatIn", "Enter")
        await pg.wait_for_timeout(1300); await pg.screenshot(path=f"{OUT}/06_hug.png")
        print("pose:", await pg.evaluate("JSON.stringify(__june.pose)"), "chatOn", await pg.evaluate("__june.chatOn"))
        # outfit
        await pg.wait_for_timeout(3000)
        await pg.evaluate("""__replies.push(JSON.stringify({beats:[{face:'happy',gesture:'none',say:'The gingham? Give me two shakes.'}],action:'none',outfit:(__june.vis.outfit==='gingham'?'housedress':'gingham'),love:0}))""")
        await pg.evaluate("__june.openMenu('talk')"); await pg.fill("#chatIn", "Wear the gingham dress?"); await pg.press("#chatIn", "Enter")
        await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{OUT}/07_change.png")
        print("vis:", await pg.evaluate("JSON.stringify({m:__june.vis&&__june.vis.mode, why:__june.vis&&__june.vis.why})"))
        prompt = await pg.evaluate("__prompts[1]")
        open(f"{OUT}/prompt.txt","w").write(prompt)
        print("history:", await pg.evaluate("JSON.stringify(__june.S.enh)"))
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
