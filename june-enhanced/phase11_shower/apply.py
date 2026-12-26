"""Merges June's shower into a copy of the live game: python3 apply.py <game dir>. Every hook must match once, or it stops."""
import sys, os, re
d = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); out = {}
def sub(f, ps):
    t = open(os.path.join(d, f), encoding='utf8', newline='').read()
    for a, b in ps:
        assert t.count(a) == 1, (f, t.count(a), a); t = t.replace(a, b)
    out[f] = t
SH = '[H(15, 50), H(16, 10), "shower"], [H(16, 10), H(17), "freshen"]'
sub('data.js', [
 ('  freshen:   { view: "bathroom"', '  shower:    { view: "bathroom", spot: "shower", doing: "having a quick shower" },\n  freshen:   { view: "bathroom"'),
 ('[H(13), H(16), "sewing"], [H(16), H(17), "freshen"]', '[H(13), H(15, 50), "sewing"], ' + SH),
 ('[H(13), H(16), "playful"],\n  [H(16), H(17), "freshen"]', '[H(13), H(15, 50), "playful"],\n  ' + SH),
 ('[H(13), H(16), "knitting"],\n  [H(16), H(17), "freshen"]', '[H(13), H(15, 50), "knitting"],\n  ' + SH),
 ('  freshen:  { win:', '  shower:   { win: [[H(8), H(11)], [H(14), H(17)], [H(19), H(21)]], mins: [10, 20], sat: { bored: -8, tired: -8, sore: -25 } },\n  freshen:  { win:')])
sec = open(os.path.join(here, 'shower_section.js'), encoding='utf8').read()
sub('game.js', [
 ('  const sp = spotOf(view, spot);\n  if (sp.mattress !== undefined && (!OUTFITS', '  const sh = showerPlan(now, act, outfit, !!bs); if (sh) ({ act, a, view, spot } = sh);          // her shower (22 Dec)\n  const sp = spotOf(view, spot);\n  if (sp.mattress !== undefined && (!OUTFITS'),
 ('  thingSpots();\n', '  thingSpots(); showerSpots();\n'),
 ('  if (vis) greet(p);\n', '  showerSnap();\n  if (vis) greet(p);\n'),
 ('function greet(p) {\n', 'function greet(p) {\n  if (showerGreet(p)) return;\n'),
 ('[wx, wf] = bed ? [gx, gf] : roundTable(tableOf(vis.view), vis.at, gx, gf);', '[wx, wf] = bed ? [gx, gf] : tubWay(vis.view, vis.at, roundTable(tableOf(vis.view), vis.at, gx, gf));'),
 ('  dateTick(now);\n  if (!dlg.cur', '  dateTick(now); showerTick(now, dt);\n  if (!dlg.cur'),
 ('  const d = juneDraw(now);\n  const LT', '  let d = juneDraw(now); if (showerRoom() && showerBusy()) d = null;          // in the shower: never drawn\n  const LT'),
 ('  giftProps(now, LT);\n', '  giftProps(now, LT); showerBack(now, LT);\n'),
 ('  // little effects: hearts, music notes', '  showerFront(now, LT);\n  // little effects: hearts, music notes'),
 ('  drawOverlay(now);\n', '  drawDoor(now);\n  drawOverlay(now);\n'),
 ('Tap here to go to her.`;\n', 'Tap here to go to her.`;\n    t = showerCaption() || t;\n'),
 ('function openMenu(b, old) {\n', 'function openMenu(b, old) {\n  if (showerMenu()) return;\n'),
 ('(id !== "find_him" || himElsewhere(now)));', '(id !== "find_him" || himElsewhere(now)) && (id !== "shower" || showerOK(now)));'),
 ('  const end = Math.min(now + m * MIN, freeEnd(now));\n', '  const end = Math.min(now + m * MIN, freeEnd(now));\n  if (act === "shower") S.showerDay = dayOf(now);\n'),
 ('  return !!(S.date || fade || held(now)', '  return !!(S.date || SH.ph || fade || held(now)'),
 ('\nboot().catch(', '\n' + sec + '\nboot().catch('),
 ('window.__june = { ', 'window.__june = { get SH() { return SH; }, get showering() { return SH.water && showerRoom(); }, ')])
t = open(os.path.join(d, 'sw.js')).read(); out['sw.js'] = re.sub(r'const C = "[^"]*"', 'const C = "june-enh-shower1"', t)
for f, t in out.items(): open(os.path.join(d, f), 'w', encoding='utf8', newline='').write(t)
print("merged")
