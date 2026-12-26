from props import *
reset(13); camera(112, 226, 6.); world((60, 60, 120), (60, 50, 90), (60, 40, 40), .35)
# polished floor, boards running away
wn = 512; tx = np.zeros((wn, wn, 3)); R = np.random.RandomState(2); 
for i in range(16): c = np.array([172, 104, 58.]) * R.uniform(.86, 1.1); tx[:, i * 32:(i + 1) * 32] = c; tx[:, i * 32] = c * .55; off = R.randint(wn); tx[(off) % wn, i * 32:(i + 1) * 32] = c * .55
gr = np.repeat(R.uniform(.93, 1.05, (wn // 16, wn)), 16, 0)[..., None]; tx = tx
fl = mat("floor", (170, 104, 60), .24, coat=.5, img=tx, coords="UV", imscale=(5, 2.6, 1)); surf("floor", lambda u, v: (-5 + 10 * u, -1.8 + 6.2 * v, 0), 2, 2, fl, smooth=False, ol=0.)
SY, SH = 3.9, .50; wood = mat("wood", (120, 62, 40), .3, coat=.6, var=(4, .25)); gold = mat("gold", (226, 178, 90), .22, 1.); box("stage", (0, SY + 1.6, SH / 2), (10, 3.2, SH), wood, .02, group="stage", ol=.6); box("lip", (0, SY - .02, SH), (10, .1, .06), gold, .02, group="lip", ol=.6)
for i in range(-9, 10): box("sp", (i * .56, SY - .015, SH / 2 - .02), (.46, .03, .33), wood, .03, group="spn", ol=.5)
for i in range(-20, 21): ball("ft", (i * .28, SY - .10, SH + .05), .028, mat("foot", (255, 226, 160), .4, emit=5.), 6, group="foot", ol=0.)
blue = mat("vel", (38, 44, 104), .75, sheen=.6, var=(3, .12)); velvet("back", -5, 5, .5, 4.4, 6.9, blue, 26, .11, 4, nx=700, nz=30, ol=.3); star = mat("star", (255, 216, 120), .4, .3, emit=1.6); r = random.Random(3)
for i in range(38):
    x, z, s = r.uniform(-3.9, 3.9), r.uniform(1.7, 3.55), r.choice([.05, .07, .10]); v = []; 
    for k in range(8): q = s if k % 2 == 0 else s * .32; a = k * math.pi / 4; v.append((x + q * math.sin(a), 6.66, z + q * math.cos(a)))
    mesh("star", v, [tuple(range(8))], star, False, 0.)
red = mat("vel2", (166, 24, 58), .7, sheen=.7, var=(4, .12)); 
for s in (-1, 1): velvet("leg%d" % s, min(s * 1.62, s * 2.9), max(s * 1.62, s * 2.9), .5, 4.2, 4.15, red, 5, .09, 6 + s, (1.7, s, .62), ol=.6); tube("tie%d" % s, [(s * 1.78, 4.0, 1.75), (s * 2.05, 3.95, 1.64), (s * 2.6, 4.0, 1.75)], .035, gold, group="tie%d" % s)
def swag(u, v): q = abs(math.sin(u * math.pi * 4)); return -2.9 + 5.8 * u, 3.98 - .10 * math.sin(v * 3.14) - .025 * math.sin(v * 24 + 4 * q), 3.30 - v * (.20 + .30 * q ** .8)
surf("swag", swag, 400, 40, red, ol=.8); surf("fringe", lambda u, v: (lambda p: (p[0], p[1] - .02, p[2] - .06 * v))(swag(u, 1.)), 400, 3, gold, ol=0.)
# the band: white jackets, black ties, real horns
wj = mat("jacket", (246, 240, 228), .7, sheen=.2); bk = mat("black", (28, 26, 34), .5); skn = [mat("sk%d" % i, c, .55, sub=.1) for i, c in enumerate([(232, 178, 146), (150, 98, 70), (222, 164, 130), (104, 68, 50)])]; hr = [mat("hr%d" % i, c, .45) for i, c in enumerate([(52, 34, 26), (22, 20, 22), (96, 60, 34), (24, 20, 20)])]; br = mat("brass", (246, 190, 78), .22, .9, emit=.16); X = chrome()
def player(x, y, k, horn, tilt=0.):
    g = "pl%d" % k; z = SH; sc = 1.10
    with Track() as T:
        surf(g, lambda u, v: (lambda w, d, h: (w * math.copysign(abs(math.cos(u * 6.283)) ** .8, math.cos(u * 6.283)), d * math.sin(u * 6.283), h))(np.interp(v, [0, .3, .72, .86, .95, 1], [.17, .165, .215, .205, .10, .055]), np.interp(v, [0, .3, .72, .88, 1], [.12, .115, .13, .11, .05]), .42 + .60 * v), 36, 26, wj, True, group=g, ol=.7)
        mesh(g, [(-.05, -.128, 1.0), (.05, -.128, 1.0), (.022, -.142, .80), (-.022, -.142, .80)], [(0, 1, 2, 3)], mat("sh", (255, 253, 248), .7), False, .0, group=g); 
        for s in (-1, 1): mesh(g, [(s * .012, -.150, 1.0), (s * .062, -.150, 1.028), (s * .062, -.150, .975)], [(0, 1, 2)], bk, False, .0, group=g); tube(g, [(s * .062, -.120, 1.0), (s * .055, -.142, .90), (s * .012, -.148, .74)], .009, mat("lap", (214, 206, 200), .7), group=g, ol=0.)
        tube(g, [(0, -.01, .98), (0, -.02, 1.10)], .052, skn[k], group=g + "h", ol=.6); ball(g, (0, -.03, 1.185), (.088, .100, .120), skn[k], 18, group=g + "h", ol=.7); surf(g, lambda u, v: (.096 * math.sin(v * 1.75) * math.cos(u * 6.283), -.012 + .108 * math.sin(v * 1.75) * math.sin(u * 6.283) + .018, 1.196 + .128 * math.cos(v * 1.75) + (.045 if math.sin(u * 6.283) < -.35 else -.035) * v), 28, 10, hr[k], True, group=g + "hr", ol=.5)
        for s in (-1, 1): ball(g, (s * .089, -.02, 1.175), (.014, .02, .028), skn[k], 8, group=g + "h", ol=.3); ball(g, (s * .036, -.128, 1.195), (.021, .010, .011), bk, 6, group=g + "h", ol=0.)
        ball(g, (0, -.135, 1.168), (.014, .018, .020), skn[k], 8, group=g + "h", ol=.2)
        if horn == "sax":
            pts = [(.0, -.145, 1.125), (.02, -.21, 1.12), (.05, -.235, 1.06), (.09, -.25, .92), (.13, -.26, .74), (.17, -.28, .65), (.22, -.31, .66), (.245, -.33, .74), (.26, -.345, .83)]; tube("sax%d" % k, pts, [.008, .011, .014, .022, .032, .040, .046, .055, .082], br, n=16, ol=.7)
            for i in range(7): t = i / 6; ball("sax%d" % k, (.062 + .066 * t, -.272 - .004 * t, 1.0 - .24 * t), .012, X, 6, group="sax%d" % k, ol=0.)
            hands = ((-1, (.045, -.28, .95)), (1, (.135, -.30, .78)))
        elif horn == "trumpet":
            d = lambda t, dz=0: (.01 - .30 * t * .55, -.16 - .42 * t, 1.125 + .03 * t + dz); tube("tr%d" % k, [d(0), d(.4), d(.8), d(.92), d(1.0), d(1.06)], [.010, .010, .014, .024, .048, .078], br, n=16, ol=.7); tube("tr%d" % k, [d(.25), d(.22, -.05), d(.5, -.055), d(.72, -.05), d(.70)], .009, br, group="tr%d" % k, ol=.5)
            for i in range(3): p = d(.42 + i * .08); tube("tr%d" % k, [(p[0], p[1], p[2] - .055), (p[0], p[1], p[2] + .05)], .011, br, group="tr%d" % k, ol=0.)
            hands = ((-1, d(.40, -.02)), (1, d(.52, -.03)))
        for s, h in hands:
            tube(g + "a%d" % s, [(s * .19, -.02, .93), (s * .27, -.10, .74), (s * .20 + h[0] * .3, (h[1] - .10) * .6, (.74 + h[2]) / 2 - .04), h], [.062, .056, .046, .036], wj, n=14, group=g + "a", ol=.7); ball(g, (h[0], h[1] - .01, h[2]), (.034, .03, .034), skn[k], 10, group=g + "h", ol=.5)
    bt = PH * 4 + k * .25; e_ = px(y); sn = math.sin(math.pi * bt + k)        # four beats a loop, each man a little behind the last. He moves by whole picture pixels, so his face stays crisp
    parent(T.objs, (x + e_ * round(1.3 * sn), y, z - e_ * round(1.2 * abs(math.sin(math.pi * bt)))), tilt, sc)
    hz = T.objs[0].matrix_world @ Vector((0, -.14, 1.12)); lift = Matrix.Translation(hz) @ Matrix.Rotation(-.13 * math.sin(math.pi * bt * .5 + k) if horn == "trumpet" else .05 * sn, 4, "X" if horn == "trumpet" else "Y") @ Matrix.Translation(-hz)
    for o in T.objs:
        if o.name.startswith("sax" if horn == "sax" else "tr"): o.matrix_world = lift @ o.matrix_world
    # his stand
    t = "std%d" % k; teal = mat("teal", (30, 122, 128), .35, coat=.6); y0 = y - .62; surf(t, lambda u, v: (x + (u - .5) * (.60 + .06 * v), y0 - .05 * math.cos((u - .5) * math.pi) - .05 * v, z + .02 + .60 * v), 20, 6, teal, group=t, ol=.9).modifiers.new("s", "SOLIDIFY").thickness = .03
    tube(t, [(x - .33, y0 - .06, z + .625), (x, y0 - .11, z + .625), (x + .33, y0 - .06, z + .625)], .016, gold, group=t); tube(t, [(x - .30, y0 - .01, z + .03), (x, y0 - .06, z + .03), (x + .30, y0 - .01, z + .03)], .016, gold, group=t); s5 = []
    for k_ in range(10): q = .13 if k_ % 2 == 0 else .055; a = k_ * math.pi / 5; s5.append((x + q * math.sin(a), y0 - .092, z + .33 + q * math.cos(a)))
    mesh(t + "s", s5, [tuple(range(10))], mat("gst", (250, 206, 110), .3, .4, emit=.5), False, .0); mesh(t + "p", [(x - .17, y0 - .02, z + .60), (x + .17, y0 - .02, z + .60), (x + .17, y0 + .05, z + .70), (x - .17, y0 + .05, z + .70)], [(0, 1, 2, 3)], mat("pap", (252, 248, 236), .8), False, .4)
player(-1.42, 5.0, 0, "sax", .12); player(-.62, 5.15, 1, "trumpet", -.1); player(.66, 5.15, 2, "sax", 0.); player(1.44, 5.0, 3, "trumpet", -.25)
# a couple of dancers would crowd her: palms in brass tubs frame the stage instead
lf = [mat("pf", (84, 156, 92), .5), mat("pf2", (110, 180, 104), .5)]
for s in (-1, 1):
    px, py = s * 1.46, 2.9; lathe("tub%d" % s, smoothprof([(0, 0), (.13, .0), (.17, .10), (.18, .26), (.20, .30), (.19, .32), (0, .31)], 4), gold, (px, py, 0), 28, group="tub%d" % s, ol=.8); r = random.Random(4 + s); V = []
    for i in range(17):
        a = i * 2.4; L = r.uniform(.45, .72); up = r.uniform(.55, .95); n = 26
        for j in range(n):
            t = j / n; c = np.array([px + math.cos(a) * L * t, py + math.sin(a) * L * t * .8, .32 + up * math.sin(t * 1.9) * .85]); d = np.array([math.cos(a), math.sin(a) * .8, .85 * up * 1.9 * math.cos(t * 1.9) / L * .6]); d /= np.linalg.norm(d); sd = np.array([-math.sin(a), math.cos(a), 0]); w = .15 * math.sin(math.pi * min(1, t * .9 + .1)) ** .7
            for q in (-1, 1): e = sd * q * w + d * .06 + np.array([0, 0, -.05]); V.append([c, c + e * .5 + d * .012, c + e, c + e * .5 - d * .012])
    quads("palm%d" % s, np.array(V), lf, .25)
# mirror ball: a quarter turn per loop, so its pattern repeats every quarter
bx, bz = at(90, 61, 1.3); rad = .172; V = []; Mi = []; nr = 13; rb_ = np.random.RandomState(5); turn = math.pi / 2 * PH
for i in range(nr):
    a0, a1 = math.pi * i / nr + .012, math.pi * (i + 1) / nr - .012; m = 4 * max(1, int(round(6.5 * math.sin((a0 + a1) / 2)))); pat = rb_.choice([0, 1, 2, 3, 4], m // 4, p=[.26, .24, .14, .22, .14])
    for j in range(m): b0, b1 = 6.283185 * j / m + .02 + turn, 6.283185 * (j + 1) / m - .02 + turn; f = lambda a, b: (bx + rad * math.sin(a) * math.cos(b), 1.3 + rad * math.sin(a) * math.sin(b), bz + rad * math.cos(a)); V.append([f(a0, b0), f(a1, b0), f(a1, b1), f(a0, b1)]); Mi.append(pat[j % (m // 4)])
o = quads("mball", np.array(V), [mat("mm%d" % i, c, .08, .9, emit=e) for i, (c, e) in enumerate((((214, 224, 240), .05), ((176, 188, 220), .0), ((255, 250, 240), .7), ((128, 138, 184), .0), ((226, 214, 236), .15)))], .9); o.data.polygons.foreach_set("material_index", np.array(Mi, np.int32)); ball("mcore", (bx, 1.3, bz), rad * .97, mat("core", (70, 74, 104), .4), 16, group="mball"); tube("rod", [(bx, 1.3, bz + rad), (bx, 1.3, 3.6)], .012, X, group="rod", ol=.6)
# its flecks of light, sweeping round the floor and along the curtain
fk = mat("fleck", (248, 212, 160), 1., emit=1.5); r = random.Random(8)
for q, (R_, n) in enumerate(((.6, 5), (1.15, 7), (1.75, 10), (2.4, 13), (3.1, 17))):
    for i in range(n):
        a = 2 * math.pi * (i + PH + q * .37) / n; x, y = bx + R_ * math.cos(a), 1.3 + R_ * math.sin(a); s = .034 + .007 * (q % 3)
        if y < SY - .16: ca, sa = math.cos(a), math.sin(a); mesh("fk", [(x + s * 1.2 * math.cos(t) * ca - s * 2.1 * math.sin(t) * sa, y + s * 1.2 * math.cos(t) * sa + s * 2.1 * math.sin(t) * ca, .003) for t in np.linspace(0, 6.283, 9)[:-1]], [tuple(range(8))], fk, False, 0.)
f2 = mat("fleck2", (150, 160, 230), 1., emit=.8)
for q, z in enumerate((1.78, 2.05, 2.36, 2.62, 2.95, 3.22, 3.46)):
    for i in range(-5, 6):
        x = (i + PH + q * .43 % 1) * 1.05; s = .040 + .010 * (q % 3); mesh("fk2", [(x + s * 1.15 * math.cos(t), 6.70, z + s * math.sin(t)) for t in np.linspace(0, 6.283, 9)[:-1]], [tuple(range(8))], f2, False, 0.)
spot((-2.2, -2.5, 4.2), (-.05, 0, .7), 420, (255, 226, 206), 24, .12, .5); spot((2.4, -1.5, 4.2), (.1, 0, .6), 170, (214, 190, 255), 26, .12, .6)
for x in (-1.0, 1.05): spot((x * 1.3, 1.5, 4.0), (x, 5, 1.4), 620, (255, 236, 212), 40, .1, .6)
area((0, 5.4, 3.9), (0, 6.9, 2), (6, .4), 60, (110, 120, 255)); area((0, 1.2, 2.9), (0, 5, 1.2), (4, .8), 190, (255, 228, 204)); area((0, -4, 3), (0, 2, .4), (4, 1.5), 150, (255, 220, 200))
june("dance", 32, 40); render("dance")
