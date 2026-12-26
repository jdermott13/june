import sys, asyncio, subprocess, time, json, shutil
from playwright.async_api import async_playwright
OUT = "/home/user/enh/out"
shutil.rmtree("/home/user/enh/game", ignore_errors=True)
shutil.copytree("/mnt/project-files/june-enhanced/game", "/home/user/enh/game")
srv = subprocess.Popen(["python3", "-m", "http.server", "8766", "-d", "/home/user/enh/game"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
FAKE = r"""
window.__prompts = []; window.__chat = [];
window.__db = new Map();
const mkSnap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
const fakeDb = { collection: p => ({ path: p,
  get: async () => { const docs = [...__db.entries()].filter(([k]) => k.startsWith(p + '/')).map(([k, v]) => mkSnap(k.split('/').pop(), v)); return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }; },
  doc: id => ({ id, set: async d => { __db.set(p + '/' + id, JSON.parse(JSON.stringify(d))); }, delete: async () => { __db.delete(p + '/' + id); } }) }) };
function reply(input) {
  const t = typeof input === 'string' ? input : JSON.stringify(input);
  if (t.includes("Plan June's free time")) return JSON.stringify({ blocks: [{ from: "08:00", to: "09:30", do: "dishes" }, { from: "09:30", to: "11:00", do: "dusting" }, { from: "11:00", to: "12:00", do: "coffee" }, { from: "13:00", to: "14:30", do: "sewing" }, { from: "14:30", to: "15:30", do: "magazine" }, { from: "15:30", to: "16:30", do: "freshen" }, { from: "19:00", to: "20:30", do: "radio" }], note: "Chores this morning, then sewing, and pretty for him by four." });
  if (t.includes("The game was closed")) return JSON.stringify({ diary: [{ time: "10:00 AM", text: "I scrubbed the kitchen floor until it shone." }, { time: "1:30 PM", text: "I wrote to Mother about the new curtains." }], feeling: "I missed him so. Is he home yet?", now: "stay", greeting: "There you are! I kept wondering when you'd be home.", remember: [{ text: "I told Mother I'm happy here.", importance: 5 }] });
  if (t.includes("keep the diary")) return JSON.stringify({ diary: "A quiet day of chores; he hugged me after supper.", importance: 4 });
  if (t.includes("Decide what June does next")) {
    const m = t.match(/WHAT SHE CAN DO NOW[^\n]*\n- ([a-z_]+):/); const id = m ? m[1] : "stay";
    const quiet = t.includes("quiet for a while");
    return JSON.stringify({ thought: quiet ? "He's so quiet. I'll ask about his day." : "The radio would be nice right about now.", do: quiet ? "stay" : id, minutes: 40,
      say: t.includes("must be []") ? [] : [{ face: "happy", say: quiet ? "Penny for your thoughts, darling?" : "I'll just be a minute, dear." }], remember: quiet ? null : { text: "I like the mornings best.", importance: 3 } });
  }
  const r = window.__chat.shift();
  return r || JSON.stringify({ beats: [{ face: "happy", gesture: "none", say: "Hello, dear!" }], action: "none", outfit: "none", move: "none", activity: "none", love: 1, remember: null });
}
window.claude = { use: async n => n === 'sample' ? Object.assign(async (input, o) => { window.__prompts.push({ input, tier: o && o.modelTier }); await new Promise(r => setTimeout(r, 300)); return { text: reply(input) }; }, { limits: async () => ({}) })
  : n === 'db' ? fakeDb : n === 'user' ? { id: async () => 'u1', isOwner: async () => true } : null };
"""
async def tap(pg, n=1, wait=250):
    for i in range(n):
        await pg.locator("#screen").click(position={"x": 180, "y": 560}); await pg.wait_for_timeout(wait)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE)
        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1500)
        await pg.fill("#nameFirst", "Tom"); await pg.click("#nameSave"); await pg.wait_for_timeout(300)
        await tap(pg, 6)
        # jump to 9:00 AM on a weekday, free time
        await pg.evaluate("""(() => { const j=__june; const d=new Date(Date.now()+j.S.shift*3600e3); let add=(9*60+5 - (d.getHours()*60+d.getMinutes())); if (add<0) add+=1440; while(true){ const dd=new Date(Date.now()+j.S.shift*3600e3+(j.S.debugOffset+add*60e3)); if(dd.getDay()>=1&&dd.getDay()<=5) break; add+=1440;} j.S.debugOffset += add*60e3; j.S.love=50; })()""")
        await pg.wait_for_timeout(3000)
        st = await pg.evaluate("JSON.stringify({plan: __june.plan().act, view: __june.plan().view, cur: __june.brain().cur, pl: __june.brain().plan, mems: __june.mems().length, memState: __june.memState, opts: __june.opts()})")
        print("A", st)
        await pg.evaluate("__june.goTo(__june.plan().view)"); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f"{OUT}/p2_01_room.png")
        print("B", await pg.evaluate("JSON.stringify({thoughts: __june.brain().thoughts.map(t=>t.kind+': '+t.text), cur: __june.brain().cur, dlg: __june.dlg.cur && __june.dlg.cur.t, bubble: __june.bubble})"))
        await tap(pg, 4)
        # force activity end -> think while here
        await pg.evaluate("__june.brain().cur.until = Date.now() + __june.S.debugOffset - 1000"); await pg.wait_for_timeout(6000)
        print("C", await pg.evaluate("JSON.stringify({cur: __june.brain().cur, p: __june.plan().act, vis: __june.vis && __june.vis.mode, view: __june.plan().view, S_view: __june.S.view})"))
        await pg.screenshot(path=f"{OUT}/p2_02_after_think.png")
        await pg.wait_for_timeout(5000)
        await pg.evaluate("__june.goTo(__june.plan().view)"); await pg.wait_for_timeout(3500)
        await tap(pg, 4)
        # chat: move to couch
        await pg.evaluate("""__chat.push(JSON.stringify({beats:[{face:'happy',gesture:'none',say:'Sit with you? Of course, darling.'}],action:'none',outfit:'none',move:'living_couch.sit',activity:'none',love:1,remember:{text:'Tom likes it when I sit with him.',importance:6}}))""")
        await pg.evaluate("__june.openMenu('talk')"); await pg.fill("#chatIn", "Come sit on the couch with me"); await pg.press("#chatIn", "Enter")
        await pg.wait_for_timeout(1500)
        print("D", await pg.evaluate("JSON.stringify({pos: __june.brain().pos, p: __june.plan().act, view: __june.plan().view, spot: __june.plan().spot, vis: __june.vis && __june.vis.mode})"))
        await tap(pg, 3); await pg.wait_for_timeout(5000)
        await pg.evaluate("__june.goTo('living_couch')"); await pg.wait_for_timeout(4000); await tap(pg, 3)
        await pg.screenshot(path=f"{OUT}/p2_03_couch.png")
        print("D2", await pg.evaluate("JSON.stringify({p: __june.plan().act, spot: __june.plan().spot, vis: __june.vis && [__june.vis.mode, __june.vis.spot], doing: __june.plan().a.doing})"))
        # chat prompt sample
        cp = await pg.evaluate("__june.chatPrompt('What did you do today?')")
        open(f"{OUT}/p2_chat_prompt.txt", "w").write(cp)
        tp = await pg.evaluate("__june.thinkPrompt('activity_done')")
        open(f"{OUT}/p2_think_prompt.txt", "w").write(tp)
        # quiet initiation
        await pg.evaluate("__june.think('quiet')"); await pg.wait_for_timeout(1500)
        print("E", await pg.evaluate("JSON.stringify({dlg: __june.dlg.cur && __june.dlg.cur.t, chat: __june.S.enh.chat.slice(-2)})"))
        await pg.screenshot(path=f"{OUT}/p2_04_quiet.png")
        await tap(pg, 3)
        # away 6 hours -> catch-up
        await pg.evaluate("__june.S.lastSeen = Date.now() + __june.S.debugOffset - 6*3600e3; __june.arrive()")
        await pg.wait_for_timeout(2500)
        print("F", await pg.evaluate("JSON.stringify({dlg: __june.dlg.cur && __june.dlg.cur.t, here: __june.ctx().here, awayFrom: __june.brain().awayFrom, greet: __june.brain().greetLine, th: __june.brain().thoughts.slice(-4).map(t=>t.kind+': '+t.text)})"))
        await pg.evaluate("__june.goTo(__june.plan().view)"); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=f"{OUT}/p2_05_greet.png")
        print("G", await pg.evaluate("JSON.stringify({dlg: __june.dlg.cur && __june.dlg.cur.t})"))
        # memory screen
        await pg.evaluate("__june.openMind()"); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/p2_06_mind.png", full_page=True)
        await pg.click("#tabThought"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/p2_07_thoughts.png")
        await pg.click("#tabMem"); await pg.fill("#memNew", "My husband takes his coffee black."); await pg.click("#memAdd"); await pg.wait_for_timeout(300)
        print("H mems", await pg.evaluate("JSON.stringify(__june.mems().map(m=>[m.layer,m.pinned?1:0,m.text.slice(0,40)]))"))
        print("H db", await pg.evaluate("__db.size"))
        await pg.click("#memWipe"); await pg.click("#memWipe"); await pg.wait_for_timeout(300)
        print("I after wipe", await pg.evaluate("JSON.stringify(__june.mems().map(m=>[m.layer,m.pinned?1:0])) + ' db ' + __db.size"))
        await pg.click("#mindClose")
        # settings
        await pg.locator("#screen").click(position={"x": 340, "y": 20}); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/p2_08_settings.png", full_page=True)
        await pg.click("#close")
        sizes = await pg.evaluate("JSON.stringify(__prompts.map(p => [p.tier, (typeof p.input==='string'?p.input:JSON.stringify(p.input)).length, (typeof p.input==='string'?p.input:'').slice(0,60)]))")
        print("PROMPTS", sizes)
        print("USAGE", await pg.evaluate("JSON.stringify(__june.brain().usage)"))
        print("ERRORS:", errs)
        await b.close()
asyncio.run(main())
srv.terminate()
