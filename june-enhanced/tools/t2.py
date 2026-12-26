exec(open('t1.py').read().split('async def main')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE)
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(2000)
        if await pg.locator("#namecard").is_visible(): await pg.click("#nameLater")
        for i in range(6):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(250)
        await pg.evaluate("__june.S.love = 85; __june.S.dev.unlimited = true; __june.S.enh={name:'Tom',chat:[]}; __june.skip(9)")
        await pg.evaluate("__june.goTo(__june.plan().view)"); await pg.wait_for_timeout(4000)
        await pg.evaluate("__replies.push(JSON.stringify({beats:[{face:'bashful',gesture:'none',say:'Here? On the couch? Oh my... yes. Yes, alright.'}],action:'couch',outfit:'none',love:1}))")
        await pg.evaluate("__june.openMenu('talk')"); await pg.fill("#chatIn", "Come sit with me on the couch, I want you"); await pg.press("#chatIn", "Enter")
        await pg.wait_for_timeout(1500)
        print(await pg.evaluate("JSON.stringify([__june.dlg.cur, __june.dlg.queue])"))
        for i in range(12):
            await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f"{OUT}/10_after_fade.png")
        print("fades", await pg.evaluate("JSON.stringify(__june.S.fades)"))
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
