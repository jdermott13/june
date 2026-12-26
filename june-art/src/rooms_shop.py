"""Home upgrades he can buy (shop, 22 Dec): television, hi-fi, vanity, new Singer, stand mixer.
Drawn with the rooms.py tools, one Piece each, in room coordinates. The game lays them over the room once they're delivered
(tools/export_shop.py). Period looks: 1956 console television on splayed legs, a table hi-fi with the lid up, a skirted
vanity with a round mirror, Singer's seafoam-green machine, a streamlined white stand mixer with a glass bowl."""
from rooms import *
import rooms as R, rooms_m2 as M

SCREEN = [(142, 144), (157, 152), (157, 181), (142, 172)]      # television glass (left face), top-left clockwise


TV_DY = -10         # against the wall under the window
def television(S, C):
    """turned toward the couch: its front looks to your left, the side panel to your right"""
    wd, br, cr = C["wood"], COMMON["brass"], COMMON["cream"]
    p = Piece("tv", "furniture", front=208, depth=10, x=(136, 178), height=80)
    x0, xm, x1 = 137, 163, 177                    # far left edge, near corner, far right edge
    ytl, ytm, ytr = 135, 148, 140                 # top edge at each
    ybl, ybm, ybr = 184, 197, 189                 # bottom edge
    p.d.polygon([(x0, ytl), (150, 128), (x1, ytr), (xm, ytm)], fill=wd[0])                 # top
    p.d.polygon([(x0, ytl), (xm, ytm), (xm, ybm), (x0, ybl)], fill=wd[1])                  # front
    p.d.polygon([(xm, ytm), (x1, ytr), (x1, ybr), (xm, ybm)], fill=wd[2])                  # side
    p.d.polygon([(x0 + 2, ybl + 1), (x0 + 5, ybl + 2), (x0 + 3, ybl + 12), (x0 + 1, ybl + 12)], fill=wd[2])
    p.d.polygon([(xm - 2, ybm), (xm + 2, ybm), (xm + 1, ybm + 11), (xm - 1, ybm + 11)], fill=wd[2])
    p.d.polygon([(x1 - 4, ybr + 1), (x1 - 1, ybr), (x1, ybr + 11), (x1 - 2, ybr + 11)], fill=wd[2])
    # mask round the glass, then the dark glass (the game draws the picture over it)
    sx = [(140, 141), (159, 150), (159, 184), (140, 174)]
    p.d.polygon(sx, fill=cr[2])
    p.d.polygon(SCREEN, fill=(52, 62, 66))
    p.lines.append((SCREEN + [SCREEN[0]], (38, 42, 48)))
    if S:
        p.lines.append(([(145, 149), (145, 158)], (96, 112, 114)))
        p.lines.append(([(x0 + 1, ytl + 1), (xm, ytm + 1)], wd[0]))
    p.lines.append(([(xm, ytm), (xm, ybm)], wd[3])); p.lines.append(([(x0, ytl), (xm, ytm), (x1, ytr)], wd[3]))
    for x, y in ((144, 178), (150, 181), (156, 184)):                                      # knobs under the glass
        p.lines.append(([(x, y), (x + 1, y)], br[1])); p.lines.append(([(x, y + 1), (x + 1, y + 1)], br[2]))
    p.lines.append(([(141, 182), (159, 191)], wd[3])); p.lines.append(([(141, 184), (159, 193)], wd[3]))
    # rabbit ears on top
    p.rect(153, 130, 160, 134, COMMON["black"][1])
    p.lines.append(([(155, 130), (150, 119)], COMMON["chrome"][2])); p.lines.append(([(158, 130), (166, 120)], COMMON["chrome"][2]))
    p.lines.append(([(150, 118), (150, 119)], COMMON["chrome"][3])); p.lines.append(([(166, 119), (166, 120)], COMMON["chrome"][3]))
    return shifted(p, 0, TV_DY)


def tv_rows():
    """the glass, column by column: x, top, bottom (the game slides the picture into this shape)"""
    out = []
    for x in range(143, 157):
        t = (x - 142) / 15
        out.append([x, int(round(144 + 8 * t)) + 1 + TV_DY, int(round(172 + 9 * t)) - 1 + TV_DY])
    return out


HF_X, HF_Y = 5, 104         # left edge, and the row it stands on
def hifi(S, C, f=None):
    """a table-model hi-fi on top of the console radio, lid up; f = 0..3: a record going round"""
    wd, br, bk = C["wood"], COMMON["brass"], COMMON["black"]
    y = HF_Y
    p = Piece("hifi", "furniture", front=185)
    p.rect(122, y - 34, 162, y - 16, wd[2])                                                # lid, leaning back
    p.rect(124, y - 32, 160, y - 18, C["couch"][1])
    if S: p.rect(124, y - 32, 160, y - 32, C["couch"][2])
    p.rect(120, y - 17, 164, y - 12, wd[0])                                                # deck, seen from just above
    p.rect(120, y - 11, 164, y, wd[1])                                                     # front
    p.rect(123, y - 9, 147, y - 2, COMMON["cream"][1])
    for yy in range(y - 8, y - 2, 2): p.lines.append(([(124, yy), (146, yy)], COMMON["cream"][3]))
    for x in (151, 156, 161): p.lines.append(([(x - 1, y - 6), (x, y - 6)], br[1])); p.lines.append(([(x - 1, y - 5), (x, y - 5)], br[2]))
    p.lines.append(([(120, y - 11), (164, y - 11)], wd[3]))
    p.d.ellipse([129, y - 17, 151, y - 12], fill=COMMON["chrome"][2])                      # turntable
    p.lines.append(([(157, y - 17), (157, y - 15), (153, y - 14)], COMMON["cream"][0]))    # tone arm, resting
    return shifted(p, HF_X - 120)


def hifi_disc(f):
    """the record on the turntable: a black disc, its label and a shine that goes round"""
    p = Piece("disc", "walldeco", outline=False); y = HF_Y; bk = COMMON["black"]
    p.d.ellipse([130, y - 17, 150, y - 13], fill=bk[2]); p.rect(138, y - 15, 142, y - 15, COMMON["red"][1])
    for x, yy in (((133, y - 15), (147, y - 15)), ((136, y - 14), (144, y - 16)), ((140, y - 14), (140, y - 17)), ((144, y - 14), (136, y - 16)))[f]:
        p.rect(x, yy, x + 1, yy, bk[0])
    p.lines.append(([(157, y - 17), (155, y - 16), (147, y - 15)], COMMON["cream"][0]))    # tone arm over the record
    return shifted(p, HF_X - 120)


VAN = dict(x0=115, x1=173, front=184, h=60, cx=144)
def vanity(S, C):
    """a kidney-shaped table with a gathered skirt and a big round mirror, on its own stretch of bedroom wall"""
    wd, pk, br, gl = C["wood"], C["drape"], COMMON["brass"], COMMON["glass"]
    x0, x1, front, cx = VAN["x0"], VAN["x1"], VAN["front"], VAN["cx"]; yt = front - VAN["h"]
    p = Piece("vanity", "furniture", front=front, depth=10, x=(x0, x1), height=VAN["h"])
    p.d.ellipse([cx - 23, yt - 64, cx + 23, yt - 14], fill=wd[1]); p.d.ellipse([cx - 20, yt - 61, cx + 20, yt - 17], fill=gl[1])     # mirror, white frame like her wardrobe
    if S:
        for d in (0, 5): p.lines.append(([(cx - 14, yt - 41 + d), (cx - 4 + d // 2, yt - 53 + d // 2)], gl[0]))
    p.rect(cx - 8, yt - 15, cx + 8, yt - 9, wd[1])                                                       # its foot
    p.d.polygon([(x0 + 1, yt + 1), (x1 - 1, yt + 1), (x1 + 1, front), (x0 - 1, front)], fill=pk[1])      # skirt
    p.d.rounded_rectangle([x0 - 1, yt - 10, x1 + 1, yt + 2], 5, fill=wd[0]); p.rect(x0 + 2, yt + 1, x1 - 2, yt + 3, wd[1])
    for x in range(x0 + 5, x1 - 1, 6):
        p.lines.append(([(x, yt + 10), (x, front - 2)], pk[2])); p.lines.append(([(x + 1, yt + 8), (x + 1, front - 2)], pk[0]))
    p.rect(x0, yt + 4, x1, yt + 6, COMMON["white"][1])                                                   # lace edge
    for x in range(x0 + 1, x1, 3): p.lines.append(([(x, yt + 7), (x, yt + 7)], COMMON["white"][1]))
    p.rect(x0 + 4, yt - 12, x0 + 7, yt - 5, pk[1]); p.rect(x0 + 5, yt - 14, x0 + 6, yt - 13, br[1]); p.rect(x0 + 10, yt - 9, x0 + 13, yt - 5, gl[2])      # her scent bottles
    p.d.ellipse([x1 - 16, yt - 12, x1 - 5, yt - 5], fill=COMMON["cream"][1]); p.d.ellipse([x1 - 13, yt - 15, x1 - 8, yt - 10], fill=pk[0])     # powder and puff
    return p


def stool(S, C):
    """the vanity stool she sits on, back to you: drawn over her legs, her seat on the cushion"""
    wd, pk = C["wood"], C["drape"]; cx = VAN["cx"]; front = 206; ys = front - SEAT_H
    p = Piece("stool", "furniture", front=front, depth=8, x=(cx - 15, cx + 15), height=SEAT_H)
    legs(p, (cx - 15, cx + 13), ys + 8, front, wd)
    p.d.rounded_rectangle([cx - 18, ys - 3, cx + 18, ys + 9], 4, fill=pk[1])
    if S: p.d.rounded_rectangle([cx - 16, ys - 2, cx + 16, ys + 1], 2, fill=pk[0]); p.rect(cx - 16, ys + 6, cx + 16, ys + 7, pk[2])
    return p


GREEN = ramp((150, 196, 170))
def singer(x0, front, S, C, f=0):
    """the new machine: same place and size as the old one (her hands and the needle line up), in seafoam green with a lamp"""
    ch, br = COMMON["chrome"], COMMON["brass"]
    p = M.sewing_machine(x0, front, S, C, f); a = np.array(p.im); bk = COMMON["black"]
    for i in range(4): a[(a[:, :, :3] == bk[i]).all(axis=2) & (a[:, :, 3] > 0), :3] = GREEN[i]
    p.im = Image.fromarray(a); p.d = ImageDraw.Draw(p.im)
    yt = front - 64; mx = x0 + 5
    p.lines = [l for l in p.lines if l[1] != br[1]]                                       # (no gold scrolls on the new one)
    p.lines.append(([(mx + 9, yt - 24), (mx + 28, yt - 24)], GREEN[0])); p.lines.append(([(mx + 10, yt - 21), (mx + 20, yt - 21)], ch[0]))
    p.lines.append(([(mx + 3, yt - 3), (mx + 28, yt - 3)], GREEN[2]))
    p.lines.append(([(mx + 22, yt - 14), (mx + 22, yt - 13)], (255, 244, 190))); p.lines.append(([(mx + 23, yt - 13), (mx + 23, yt - 12)], (255, 244, 190)))
    return p


MIX = (125, 122)          # left, counter row it stands on
def mixer(S, C, f=None):
    """a streamlined stand mixer with a glass bowl; f = 0..1: the beaters going round"""
    x, y = MIX; e, ch, gl, acc = COMMON["enamel"], COMMON["chrome"], COMMON["glass"], C["accent"]
    p = Piece("mixer", "walldeco")
    p.rect(x, y - 3, x + 25, y, e[1])                                                      # base
    p.rect(x + 18, y - 24, x + 24, y - 3, e[1])                                            # post
    p.d.rounded_rectangle([x + 2, y - 33, x + 27, y - 21], 5, fill=e[1])                   # motor head
    if S:
        p.lines.append(([(x + 6, y - 31), (x + 23, y - 31)], e[0])); p.lines.append(([(x + 23, y - 20), (x + 23, y - 5)], e[2]))
    p.lines.append(([(x + 5, y - 27), (x + 25, y - 27)], acc[1])); p.lines.append(([(x + 5, y - 26), (x + 25, y - 26)], ch[2]))
    p.rect(x + 12, y - 36, x + 21, y - 34, COMMON["black"][1])                             # handle
    p.rect(x + 26, y - 30, x + 28, y - 24, ch[1])                                          # speed dial
    p.d.polygon([(x + 0, y - 14), (x + 16, y - 14), (x + 13, y - 4), (x + 3, y - 4)], fill=gl[1])          # bowl
    p.lines.append(([(x + 2, y - 12), (x + 4, y - 6)], gl[0])); 
    p.lines.append(([(x + 3, y - 8), (x + 13, y - 8)], COMMON["cream"][1])); p.lines.append(([(x + 4, y - 7), (x + 12, y - 7)], COMMON["cream"][2]))
    o = 0 if not f else 1
    p.lines.append(([(x + 6 + o, y - 20), (x + 6 + o, y - 10)], ch[2])); p.lines.append(([(x + 10 - o, y - 20), (x + 10 - o, y - 10)], ch[2]))
    if f is not None: p.lines.append(([(x + 5 + 2 * o, y - 9), (x + 9 + 2 * o, y - 9)], COMMON["cream"][0]))
    return p


def cake(S=True):
    """what the mixer made: a frosted layer cake on a stand"""
    p = Piece("cake", "walldeco"); x, y = 90, 122; pk, cr = COMMON["pink"], COMMON["cream"]
    p.rect(x + 7, y - 4, x + 11, y, COMMON["glass"][2]); p.rect(x, y - 6, x + 18, y - 5, COMMON["glass"][1])
    p.d.rounded_rectangle([x + 2, y - 17, x + 16, y - 7], 2, fill=pk[1])
    p.lines.append(([(x + 3, y - 12), (x + 15, y - 12)], cr[0]))
    for i in range(3, 16, 3): p.lines.append(([(x + i, y - 16), (x + i, y - 15 + i % 2)], cr[0]))
    p.lines.append(([(x + 9, y - 19), (x + 9, y - 18)], COMMON["red"][1])); p.lines.append(([(x + 8, y - 18), (x + 10, y - 18)], COMMON["red"][1]))
    return p


def parcel(S=True):
    """a dress box from the shop, tied with ribbon"""
    p = Piece("parcel", "walldeco"); x, y = 118, 170
    return p


def layers(view, cw):
    """(name, frames of Piece) for a room view, back to front"""
    if view == "living_radio": return [("disc", [hifi_disc(f) for f in range(4)])]                       # (the television, hi-fi and vanity are part of the re-laid rooms, below)
    if view == "bedroom_dresser": return [("stool", [stool(True, COLORWAYS["bedroom"][cw])])]
    if view == "study": C = COLORWAYS["study"][cw]; return [("singer", [singer(102, 206, True, C, f) for f in range(4)])]
    if view == "kitchen_stove": C = COLORWAYS["kitchen"][cw]; return [("mixer", [mixer(True, C), mixer(True, C, 0), mixer(True, C, 1)]), ("cake", [cake()])]
    return []


# ---------------------------------------------------------------- the rooms laid out again round the big pieces (22 Dec, second pass)
# Windows and doors never move. Something steps aside for each piece that comes in, so nothing is squeezed:
#   television: the couch moves over and a slim floor lamp takes the end table's place, the set stands under the window
#   hi-fi: a wide record cabinet (records, and the books from the old shelf) takes the bookshelf's place, the hi-fi on top
#   vanity: takes the tall dresser's place, on its own stretch of wall, with the big mirror
def shifted(p, dx, dy=0):
    """a finished-drawing piece moved over (picture and outline lines)"""
    im = Image.new("RGBA", p.im.size); im.paste(p.im, (dx, dy)); p.im = im; p.d = ImageDraw.Draw(im)
    p.lines = [([(x + dx, y + dy) for x, y in l[0]],) + tuple(l[1:]) for l in p.lines]
    p.front = p.front + dy if p.front else p.front
    return p


CAB = dict(x0=3, x1=50, front=184, h=76)
def record_cabinet(S, C):
    x0, x1, front = CAB["x0"], CAB["x1"], CAB["front"]; wd = C["wood"]; yt = front - CAB["h"]
    p = Piece("cabinet", "furniture", front=front, depth=10, x=(x0, x1), height=CAB["h"])
    topstrip(p, x0, x1, yt, 8, wd, S); face(p, x0, yt + 1, x1, front - 8, wd, S); legs(p, (x0 + 2, x1 - 4), front - 7, front, wd)
    cols = [COMMON["red"], C["couch"], COMMON["brass"], C["chair"], COMMON["cream"], COMMON["leaf"]]
    ya = yt + 31                                                                           # books on the upper shelf
    p.rect(x0 + 3, yt + 6, x1 - 3, ya, wd[3]); x = x0 + 4; i = 0
    while x < x1 - 7:
        w = 3 + (i * 7) % 3; h = 15 + (i * 5) % 6; p.rect(x, ya - h, x + w - 1, ya - 1, cols[i % 6][1 if i % 3 else 2]); x += w + (1 if i % 4 == 0 else 0); i += 1
    yb = front - 12                                                                        # records standing in the lower one, thin sleeves
    p.rect(x0 + 3, ya + 4, x1 - 3, yb, wd[3])
    for i, x in enumerate(range(x0 + 4, x1 - 4, 2)): p.rect(x, yb - 25, x + (1 if i % 5 else 0), yb - 1, cols[(i * 5 + i // 3) % 6][1 if i % 2 else 2])
    return p


def couch_tv(cw):
    S = True; C = COLORWAYS["living"][cw]; ps, spots = living_couch(cw, S); ps = [p for p in ps if p.name not in ("end_table",)]
    for p in ps:
        if p.name == "couch": shifted(p, -14)
        if p.name == "picture": shifted(p, -24)
    ps += [floor_lamp(112, 184, S), television(S, C)]
    for k in ("sit", "sit_B"): spots[k]["x"] -= 14
    return ps, spots


def radio_hifi(cw):
    S = True; C = COLORWAYS["living"][cw]; ps, spots = living_radio(cw, S); ps = [p for p in ps if p.name not in ("bookshelf", "plant", "floor_lamp")]
    for p in ps:
        if p.name == "armchair": shifted(p, 11)
        if p.name == "rug": shifted(p, 12)
        if p.name == "mirror": shifted(p, 3)
    ps += [record_cabinet(S, C), hifi(S, C), floor_lamp(105, 184, S)]
    for k in ("sew", "sew_B"): spots[k]["x"] += 11
    spots["hifi"] = dict(view="back", pose="stand_A", x=27, feet=190)
    return ps, spots


def low_dresser(S, C, mirror):
    """her dresser without the big mirror (the person, 22 Dec: so the vanity is a real step up). mirror: a little brass one stands on it"""
    p = dresser(112, 170, 182, S, C); yt, x1 = 124, 170; br, gl = COMMON["brass"], COMMON["glass"]
    a = np.array(p.im); a[:yt - 10] = 0; p.im = Image.fromarray(a); p.d = ImageDraw.Draw(p.im)
    p.rect(112, yt - 10, x1, yt, C["wood"][0])                                             # clear top, then set out again
    p.rect(x1 - 14, yt - 7, x1 - 3, yt - 2, COMMON["red"][2]); p.rect(x1 - 14, yt - 8, x1 - 3, yt - 7, br[1])      # jewelry box
    if mirror:
        cx = 144
        p.rect(118, yt - 9, 121, yt - 2, COMMON["pink"][1]); p.rect(119, yt - 11, 120, yt - 10, br[1]); p.rect(123, yt - 6, 126, yt - 2, gl[2])
        p.rect(cx - 6, yt - 4, cx + 6, yt - 2, br[1]); p.rect(cx - 1, yt - 8, cx + 1, yt - 4, br[1])
        p.d.ellipse([cx - 11, yt - 32, cx + 11, yt - 7], fill=br[1]); p.d.ellipse([cx - 9, yt - 30, cx + 9, yt - 9], fill=gl[1])
        if S: p.lines.append(([(cx - 5, yt - 20), (cx - 1, yt - 25)], gl[0])); p.lines.append(([(cx - 5, yt - 17), (cx + 2, yt - 25)], gl[0]))
    return p


def dresser_first(cw):
    """the bedroom before the vanity: as it was, with the little mirror"""
    C = COLORWAYS["bedroom"][cw]; ps, spots = bedroom_dresser(cw, True)
    return [low_dresser(True, C, True) if p.name == "dresser" else p for p in ps], spots


def dresser_vanity(cw):
    S = True; C = COLORWAYS["bedroom"][cw]; ps, spots = bedroom_dresser(cw, S)
    ps = [rug("rug", 48, 166, 204, 232, C["rug"], COMMON["cream"], S) if p.name == "rug" else shifted(low_dresser(S, C, False), -62) if p.name == "dresser" else shifted(p, -3) if p.name == "wardrobe" else p for p in ps]
    ps.append(vanity(S, C)); spots["vanity"] = dict(view="back", pose="sit_A", x=VAN["cx"], feet=203)
    spots["mirror"]["x"] = VAN["cx"]
    return ps, spots


LAYOUTS = {"living_couch": ("tv", couch_tv), "living_radio": ("hifi", radio_hifi), "bedroom_dresser": ("vanity", dresser_vanity)}
BASES = {"bedroom_dresser": dresser_first}                  # rooms whose first look changed too
def layout(view, base=False):
    cw = R.CHOSEN[R.VIEWS[view][1]]; ps, spots = (BASES[view] if base else LAYOUTS[view][1])(cw)
    for p in ps: p.finish()
    return type("S", (), dict(shaded=True, pieces=ps, spots=spots, view=view, cw=cw))()
