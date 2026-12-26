"""Proves R-NONIP and R-REVEAL fire: drop the undress neckline below her bust and the
nipple points are bare (R-NONIP); drop it to her waist (a dress with a natural waist) and R-REVEAL fires too."""
import june_react as RX
import lint_react as LR

old = dict(RX.REVEAL_LINE)
try:
    RX.REVEAL_LINE["undress_A"] = 57.0
    _, issues, _ = LR.lint("nightgown", "undress_A")
    assert any(i.rule == "R-NONIP" for i in issues), "R-NONIP did not fire"
    RX.REVEAL_LINE["undress_A"] = 70.0
    _, issues, _ = LR.lint("housedress", "undress_A")
    assert any(i.rule == "R-REVEAL" for i in issues), "R-REVEAL did not fire"
finally:
    RX.REVEAL_LINE.update(old)
_, issues, _ = LR.lint("nightgown", "undress_A")
assert not [i for i in issues if i.rule in ("R-NONIP", "R-REVEAL")]
print("OK: R-NONIP and R-REVEAL fire when broken, pass when fixed")
