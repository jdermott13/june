"""Wires the holiday outfits (holiday_outfits.js) into a copy of the game: python3 tools/apply_holiday_outfits.py <game dir>.  Stops if any place it edits has changed; running it twice changes nothing."""
import sys, os
G = sys.argv[1]
LINES = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "holiday_outfit_lines.js")).read()
def edit(name, pairs):
    p = os.path.join(G, name); s = open(p).read()
    for old, new in pairs:
        if new in s: continue
        assert s.count(old) == 1, (name, s.count(old), old[:90]); s = s.replace(old, new)
    open(p, "w").write(s)
edit("clothes.js", [('const liftLimit = (oid, tier) => OUTFITS[oid] && tier >= LIFT_TIER ? "waist" : "thigh";', 'const liftLimit = (oid, tier) => OUTFITS[oid] && !OUTFITS[oid].holiday && tier >= LIFT_TIER ? "waist" : "thigh";'),          # (holiday outfits stay below mid-thigh however fond she is)
  ("      return bib || halter;", "      return bib || (halter && !o.straps);          // (straps: over her shoulders instead, holiday_outfits.js)"),
  ('  if (sk.kind === "pencil") return sk.hem - 0.6 * g.u * g.u;', '  if (sk.hemFn) return sk.hemFn(g.u);                                             // (holiday outfits) a hem of its own: points, a flat edge\n  if (sk.kind === "pencil") return sk.hem - 0.6 * g.u * g.u;'),
  ("opt.pattern(Math.floor(X), Math.floor(Y)); if", "opt.pattern(Math.floor(X), Math.floor(Y), X, cv.side[i]); if")])
edit("motion.js", [('const close = JCl && (this.opts.tier || 0) >= JCl.LIFT_TIER;', 'const close = JCl && (this.opts.tier || 0) >= JCl.LIFT_TIER && !(JCl.OUTFITS[this.opts.outfit] || {}).holiday;          // (never in her holiday outfits)')])
edit("stage.js", [('"costumes.js", "lingerie.js"', '"costumes.js", "holiday_outfits.js", "lingerie.js"')])
edit("sw.js", [('"costumes.js", "lingerie.js"', '"costumes.js", "holiday_outfits.js", "lingerie.js"')])
edit("index.html", [('<script src="costumes.js"></script>', '<script src="costumes.js"></script>\n<script src="holiday_outfits.js"></script>')])
edit("holidays.js", [("const HOL_COSTUME_FROM = H(15);", LINES + "const HOL_COSTUME_FROM = H(15);"),
  ("lines: { 0: o.admire } }]),", "lines: { 0: o.admire } }]),\n  ...Object.entries(HOL_OUTFITS).map(([id, o]) => ({ id: \"hol_admire_\" + id, b: \"talk\", label: \"Admire her outfit\", tier: 0, love: 4, when: c => c.awake && c.worn === id, lines: { 0: o.admire } })),")])
edit("game.js", [
  ("return holCostumeOf(now);\n", "return holCostumeOf(now);\n  const own = holOutfit(id), m = juneInfo(now).min; if (own && !(OUTFITS[o] || {}).night && (m >= (HOL_OUTFITS[own].from || 0) || m < H(4))) return own;          // the outfit she keeps for this day (23 Dec)\n"),
  ('  if (h.id === "easter") out.push(`He has found', '  const own = !holPast12(now) && holOutfit(h.id); if (own) out.push(`You have a special outfit that you only wear on this day${HOL_OUTFITS[own].from ? ", from four o\'clock on" : ""}, and you\'re proud of it: ${HOL_OUTFITS[own].short}.`);\n  if (h.id === "easter") out.push(`He has found'),
  ("  if (o.shop) return wardrobe().includes(id);", "  if (o.holiday) return holToday(clock()) === o.holiday;          // each holiday outfit comes out on its own day\n  if (o.shop) return wardrobe().includes(id);"),
  ('...Object.keys(HOL_COSTUMES), "wintercoat"]', '...Object.keys(HOL_COSTUMES), ...Object.keys(HOL_OUTFITS), "wintercoat"]')])
