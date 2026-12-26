"""proves each room check fires when its rule is broken (run from src/)"""
import rooms as R
import lint_rooms as L

fails = 0


def expect(code, bad, what):
    global fails
    hit = any(b.startswith(code) for b in bad)
    print(("ok   " if hit else "MISS ") + f"{code} fires: {what}")
    fails += not hit


# R-GROUND: the old mock bug, a stove whose oven door pokes below its floor line
sc = R.scene("kitchen_stove")
st = sc.piece("stove"); st.rect(20, st.front + 1, 40, st.front + 6, R.COMMON["enamel"][1])
expect("R-GROUND", L.check_scene(sc, "t"), "stove pokes through the floor")
sc = R.scene("kitchen_stove"); sc.piece("stove").front -= 30
expect("R-GROUND", L.check_scene(sc, "t"), "stove floating off its floor line")
# R-WALLART
sc = R.scene("living_couch"); sc.piece("picture").rect(60, R.WALL_Y + 2, 70, R.WALL_Y + 4, R.COMMON["brass"][1])
expect("R-WALLART", L.check_scene(sc, "t"), "picture frame on the floor")
# R-PAL
sc = R.scene("bedroom_bed"); sc.piece("bed").rect(50, 150, 52, 152, (1, 2, 3))
expect("R-PAL", L.check_scene(sc, "t"), "off-palette colour")
# R-STOVE: she stands too far in front, so the pot hangs below the stove top
sc = R.scene("kitchen_stove"); sp = dict(sc.spots["stove"], feet=sc.spots["stove"]["feet"] + 12)
expect("R-STOVE", L.check_spot(sc, "stove", sp, "t"), "pot below the stove top")
# R-SEAT
sc = R.scene("living_couch"); sp = dict(sc.spots["sit"], feet=sc.spots["sit"]["feet"] + 5)
expect("R-SEAT", L.check_spot(sc, "sit", sp, "t"), "sitting above the cushion")
# R-BED
sc = R.scene("bedroom_bed"); sp = dict(sc.spots["bed"], mattress=sc.spots["bed"]["mattress"] - 60)
expect("R-BED", L.check_spot(sc, "bed", sp, "t"), "floating over the bed")
# R-SOLID
sc = R.scene("kitchen_sink"); sp = dict(sc.spots["stand"], feet=178)
expect("R-SOLID", L.check_spot(sc, "stand", sp, "t"), "feet inside the counter")
# R-INVIEW
sc = R.scene("kitchen_sink"); sp = dict(sc.spots["stand"], x=176)
expect("R-INVIEW", L.check_spot(sc, "stand", sp, "t"), "off the side of the screen")
# R-HEIGHTS
R.SEAT_H += 3
expect("R-HEIGHTS", L.check_heights(), "seat height drifted from her locked pose")
R.SEAT_H -= 3
raise SystemExit(1 if fails else 0)
