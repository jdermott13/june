"""merges the dates engine into a game folder. python3 patch.py <game dir>: every anchor must match exactly once"""
import sys, os
G = sys.argv[1]
def sub(f, pairs):
    p = os.path.join(G, f); s = open(p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90]); s = s.replace(a, b)
    open(p, "w").write(s)
sec = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "engine.js")).read()
sub("game.js", [
 ("  const bs = brainSlot(now, act);  ", "  if (S.ateOut && now < S.ateOut && (act === \"supper\" || act === \"dinner\")) act = \"evening\";      // they ate on their date\n  const bs = brainSlot(now, act);  "),
 ("function snapJune(now) {\n", "function snapJune(now) {\n  if (dating()) { vis = null; return; }          // out on a date: nobody's home\n"),
 ("function arrive(now) {\n", "function arrive(now) {\n  if (S.date && now - S.lastSeen > 3 * HOUR) dateHome(now, true);        // left in the middle of a date a long time ago: they're home\n"),
 ("  thingSpots();\n  fontImg", "  await loadDates(img, retry);\n  thingSpots();\n  fontImg"),
 ("  updateJune(now, dt);\n", "  if (!S.date || (S.date.phase === \"out\" && vis)) updateJune(now, dt);\n  dateTick(now);\n"),
 ("function burst(kind, n, now, gap) {\n", "function burst(kind, n, now, gap) {\n  if (dating()) { for (let i = 0; i < n; i++) parts.push({ kind, t0: now + i * gap, life: 1400 }); return; }\n"),
 ("  hits = [];\n  rect(0, 0, W, HGT, CREAM);\n  const room", "  hits = [];\n  rect(0, 0, W, HGT, CREAM);\n  if (dating()) { drawDate(now); return; }\n  const room"),
 ("  if (a.menu === \"outfits\") {", "  if (a.menu === \"dates\") { openDates(c); return; }\n  if (a.menu === \"outfits\") {"),
 ("k >= 2200 && !fade.done) { fade.done = true; fadeMid(now); }", "k >= 2200 && !fade.done) { fade.done = true; if (fade.mid) fade.mid(now); else fadeMid(now); }"),
 ("if (k > 2400 && k < 4300) text(\"Later...\", W / 2 - textW(\"Later...\") / 2, 150, \"#f0b0b8\");", "const later = fade.label || \"Later...\";\n  if (k > (fade.label ? 1000 : 2400) && k < 4300) text(later, Math.round(W / 2 - textW(later) / 2), 150, \"#f0b0b8\");"),
 ("  } else {\n    const here = vis && vis.view === S.view;\n    const where", "  } else if (dating()) {\n    wrap(`(You're ${DATES[S.date.id].at} with June.)`, 166).forEach((l, i) => text(l, 7, BOX + 8 + i * 11, \"#8a7066\"));\n  } else {\n    const here = vis && vis.view === S.view;\n    const where"),
 ("  let bx = 2;\n  BTN.forEach", "  if (dating()) { dateButtons(now); return; }\n  let bx = 2;\n  BTN.forEach"),
 ("  if (!c.here) { const p = plan(clock()); menu = { b: \"talk\"", "  if (!c.here && !dating()) { const p = plan(clock()); menu = { b: \"talk\""),
 ("  turnRound(clock(), null);\n  bodyAhead();\n", "  if (!dating()) { turnRound(clock(), null); bodyAhead(); }\n"),
 ("  $(\"chatIn\").placeholder = c.awake ?", "  $(\"chatIn\").placeholder = c.awake || dating() ?"),
 ("  if (!E.name) { closeChat(); askName(openChat); return; }\n  const now = clock(), c = ctxFor(now);\n", "  if (!E.name) { closeChat(); askName(openChat); return; }\n  if (dating()) { dateChat(msg); return; }\n  const now = clock(), c = ctxFor(now);\n"),
 ("  if (!chatOn) return;\n  const c = vis", "  if (!chatOn) return;\n  if (dating()) { if (fade) closeChat(); else placeChat(); return; }\n  const c = vis"),
 ("  return !!(fade || held(now)", "  return !!(S.date || fade || held(now)"),
 ("  if (!sampleChecked) return;                // wait", "  if (S.date) return;                        // out on a date\n  if (!sampleChecked) return;                // wait"),
 ("cooking new things, or going out past the garden (your own front porch and backyard are fine).", "cooking new things, or going out past the garden (your own front porch and backyard are fine), except on one of the dates below."),
 ("OUTFITS YOU COULD CHANGE INTO IF HE ASKS", "${datesText(c, now)}\n\nOUTFITS YOU COULD CHANGE INTO IF HE ASKS"),
 ("\"outfit\":\"an outfit id or none\",\"move\"", "\"outfit\":\"an outfit id or none\",\"date\":\"a date id or none\",\"move\""),
 ("  const act = acts.find(a => a.id === j.action);\n  const out = outs", "  if (j.date && DATES[j.date] && !dateWhy(j.date, later) && S.money >= DATES[j.date].cost && later < bedBy(later)) { closeChat(); startDate(j.date, later, beats); return; }\n  const act = acts.find(a => a.id === j.action);\n  const out = outs"),
 ("// ---------------------------------------------------------------- June (Enhanced) phase 2: her brain (12 Dec 2026)\n// Her day:", sec + "\n// ---------------------------------------------------------------- June (Enhanced) phase 2: her brain (12 Dec 2026)\n// Her day:"),
 ("window.__june = { changeInto,", "window.__june = { startDate: id => startDate(id, clock()), dateWhy: id => dateWhy(id, clock()), dateChat: m => dateChat(m), datePrompt: m => datePrompt(m, clock()), get fade() { return fade; }, tapAt: (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) { h.fn(clock()); return true; } } return false; }, changeInto,"),
 ("function openMenu(b, old) {\n", "function openMenu(b, old) {\n  if (dating()) { dateSmall(); return; }          // (\"...\" in the text bar on a date)\n"),
 ("  $(\"shiftUp\").onclick", "  $(\"dayOff\").onchange = () => { datesS().dayOff = +$(\"dayOff\").value; save(); };\n  $(\"shiftUp\").onclick"),
 ("  $(\"jtime\").textContent =", "  $(\"dayOff\").value = String(datesS().dayOff);\n  $(\"jtime\").textContent ="),
])
sub("index.html", [
 ("<button id=\"shiftUp\" aria-label=\"Later\">+ 1 hour</button></div>\n", "<button id=\"shiftUp\" aria-label=\"Later\">+ 1 hour</button></div>\n    <div><b>Your day off</b> <select id=\"dayOff\" aria-label=\"Your day off\"><option value=\"1\">Monday</option><option value=\"2\">Tuesday</option><option value=\"3\">Wednesday</option><option value=\"4\">Thursday</option><option value=\"5\">Friday</option></select><small>Weekend dates are open on this day too (June's calendar).</small></div>\n"),
 ("<script src=\"data.js\"></script>\n", "<script src=\"data.js\"></script>\n<script src=\"dates.js\"></script>\n"),
])
s = open(os.path.join(G, "sw.js")).read()
assert s.count('"data.js", ') == 1 and s.count('"assets/font.png", ') == 1
s = s.replace('"data.js", ', '"data.js", "dates.js", ').replace('"assets/font.png", ', '"assets/font.png", "assets/sheet_dates.png", "assets/dates.json", ')
open(os.path.join(G, "sw.js"), "w").write(s)
