exec(open('t3.py').read().split('async def tap')[0])
import collections
NOCLAUDE = FAKE.replace("window.claude = {", "window.claude0 = {") + "\nwindow.claude = { use: async n => null };"
async def run(script, label, follow):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(script)
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1500)
        if await pg.locator("#namecard").is_visible():
            await pg.fill("#nameFirst", "Tom"); await pg.click("#nameSave")
        for i in range(6):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(150)
        await pg.evaluate("__june.S.love = 65")
        if label == "noclaude": await pg.wait_for_timeout(26000)   # let it give up on Claude
        seen = []; shots = 0
        for step in range(150):        # 10-minute steps = 25 hours
            await pg.evaluate("__june.S.debugOffset += 10*60e3")
            await pg.wait_for_timeout(250)
            if follow: await pg.evaluate("{ const v = __june.plan().view; if (__june.S.view !== v) __june.goTo(v); }")
            await pg.wait_for_timeout(350)
            r = await pg.evaluate("JSON.stringify([__june.plan().act, __june.plan().view, __june.plan().spot, __june.plan().awake, (__june.brain().cur||{}).by || '-', new Date(Date.now()+__june.S.debugOffset+__june.S.shift*3600e3).toTimeString().slice(0,5)])")
            seen.append(json.loads(r))
            if follow and shots < 8 and seen[-1][0] in ("dance","mirror","nap","liedown","coffee","letter","radio","magazine") and seen[-1][0] not in [x[0] for x in seen[:-1]]:
                await pg.wait_for_timeout(1500)
                await pg.screenshot(path=f"{OUT}/p2_day_{seen[-1][0]}.png"); shots += 1
            for i in range(2): await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(60)
        acts = collections.Counter(x[0] for x in seen)
        print(label, "ACTS", dict(acts))
        print(label, "BY", dict(collections.Counter(x[4] for x in seen)))
        print(label, "TIMELINE", " ".join(f"{x[5]}:{x[0]}" for x in seen[::3]))
        print(label, "USAGE", await pg.evaluate("JSON.stringify(__june.brain().usage)"))
        print(label, "THOUGHTS", await pg.evaluate("JSON.stringify(__june.brain().thoughts.slice(-6).map(t=>t.kind+': '+t.text))"))
        print(label, "ERRORS", errs)
        await b.close()
async def main():
    await run(NOCLAUDE, "noclaude", False)
    await run(FAKE, "fake", True)
asyncio.run(main())
srv.terminate()
