"""Proves the content checks fire on June: with the base underwear removed,
R-COVER must fail; with a chibi-sized head, R-ADULT must fail."""
import lint_june as LJ, june_front as J, sprite_lint as L

look = dict(J.DEFAULT)
cv = J.build(look)
saved = J._under_pieces
J._under_pieces = lambda look: []          # break it: no base layer
px = J.render(cv)
J._under_pieces = saved
iss, _ = L.run(LJ.to_sprite("no base", cv, px), LJ.checks(look))
assert any(i.rule == "R-COVER" for i in iss), "R-COVER did not fire without the base layer"

spr, iss, _, _ = LJ.lint({})
short = {p: c for p, c in spr.pixels.items() if p[1] < 60}       # cut her to 60 rows tall
s2 = L.Sprite("chibi", J.W, J.H, short, {p: n for p, n in spr.parts.items() if p[1] < 60}, J.RAMPS, J.LINES)
assert L.proportions(s2, head_parts={"face"}, min_heads=5.5), "R-ADULT did not fire on a chibi body"
print("catch tests pass: R-COVER, R-ADULT")
