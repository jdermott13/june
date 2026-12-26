exec(open('t3.py').read().split('async def tap')[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE.replace("setTimeout(r, 300)", "setTimeout(r, 4000)"))
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1500)
        await pg.fill("#nameFirst", "Tom"); await pg.click("#nameSave")
        for i in range(6): await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(150)
        await pg.evaluate("__june.brain().off = true; __june.goTo(__june.plan().view)"); await pg.wait_for_timeout(3500)
        for i in range(4): await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(100)
        await pg.evaluate("__june.openMenu('talk')"); await pg.fill("#chatIn", "Hi June"); await pg.press("#chatIn", "Enter")
        counts = []
        for i in range(12):
            await pg.wait_for_timeout(300)
            counts.append(await pg.evaluate("__june.dots"))
            if i == 6: await pg.screenshot(path=f"{OUT}/p2_dots.png")
        print("DOTS", counts); print("ERRORS", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
