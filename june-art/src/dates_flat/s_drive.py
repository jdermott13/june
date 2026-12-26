from kit import *
def car(paint=(58, 168, 172), cream=(246, 240, 226), seat=(206, 52, 58), hi=True, lights=0):
    """a mid-fifties convertible, top down; nose toward +x, wheels on z = 0"""
    n = 4.2; L0, L1 = -2.52, 2.40
    top = lambda x: np.interp(x, [-2.52, -2.3, -1.6, -.9, .7, 1.2, 2.0, 2.3, 2.42], [.84, .97, .985, .955, .965, .985, .945, .90, .84])
    bot = lambda x: np.interp(x, [-2.52, -2.2, -1.2, 1.2, 2.1, 2.42], [.46, .33, .25, .25, .33, .44])
    wid = lambda x: np.interp(x, [-2.52, -2.35, -1.8, 0, 1.6, 2.2, 2.42], [.84, .915, .955, .965, .955, .92, .84])
    ridge = lambda x: np.interp(x, [-2.52, -2.0, -1.1, -.6, .9, 1.5, 2.42], [.10, .10, .05, .0, .015, .055, .065])
    def pt(x, t):
        c, s = math.cos(t), math.sin(t); w = wid(x); zt, zb = top(x), bot(x); zm = .60; h = (zt - zm) if s > 0 else (zm - zb); y = w * math.copysign(abs(c) ** (2 / n), c); z = zm + h * math.copysign(abs(s) ** (2 / n), s)
        if s > 0: z += ridge(x) * math.exp(-((abs(y) / w - .86) / .13) ** 2) * min(1, abs(s) * 1.6); z += .025 * (1 - (y / w) ** 2) * min(1, s * 1.4)
        if s > 0 and x > .7: z -= .018 * math.exp(-((abs(y) - .5) / .09) ** 2)
        y *= 1 - .035 * max(0, (z - .62) / .38)
        return x, y, z
    def side(x, z, out=.006):
        lo, hi2 = 0, math.pi / 2
        if z < .60: lo, hi2 = -math.pi / 2, 0
        for _ in range(30):
            m = (lo + hi2) / 2
            if pt(x, m)[2] < z: lo = m
            else: hi2 = m
        return pt(x, lo)[1] + out
    P = mat("paint", paint, .22, coat=1.); C = mat("cream", cream, .24, coat=1.); D = mat("dark", (26, 24, 30), .8); X = chrome(); S = mat("seat", seat, .38, coat=.3); IW = mat("seatw", (244, 236, 222), .4); G = glass((225, 240, 244), .09); R = mat("rubber", (34, 32, 36), .75); WW = mat("wall", (244, 240, 230), .6); RED = mat("tail", (214, 30, 34), .2, coat=1., emit=2 if lights else .25); FL = mat("floor", (120, 40, 44), .8)
    with Track() as T:
        xs = [L0 + (L1 - L0) * (.5 - .5 * math.cos(math.pi * i / 79)) for i in range(80)]; ts = [2 * math.pi * j / 72 for j in range(72)]
        v = [pt(x, t) for x in xs for t in ts]; f = grid(80, 72, False, True); b = len(v); v += [(L0 - .02, 0, .62), (L1 + .02, 0, .62)]; f += [(b, j, (j + 1) % 72) for j in range(72)] + [(b + 1, 79 * 72 + (j + 1) % 72, 79 * 72 + j) for j in range(72)]
        o = mesh("body", v, f, [P, C, D, FL], group="car")
        spear = lambda x: np.interp(x, [-2.5, -1.2, -.55, 2.4], [.74, .72, .70, .70]); dip = lambda x: np.interp(x, [-2.6, -.95, -.35, 3], [.70, .70, .99, .99])
        for p in o.data.polygons:                    # white flash along the back wing, split by the chrome spear
            c = p.center
            if abs(c.y) > .80 and c.z > spear(c.x) and c.z > dip(c.x) and c.z < top(c.x) - .0: p.material_index = 1
        for sx in (-1.42, 1.50):
            bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=.405, depth=3, location=(sx, 0, .37), rotation=(math.pi / 2, 0, 0)); q = bpy.context.object; q.data.materials.append(D); boolean(o, q)
            q = box("cut", (sx, 0, .1), (.80, 3, .5), D, .0); boolean(o, q)
        q = box("cut", (-.32, 0, .98), (1.95, 1.56, 1.0), FL, .12, 5); boolean(o, q); o.data.polygons.foreach_set("use_smooth", np.ones(len(o.data.polygons), bool)); e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(38)
        g = "car"
        for sd in (-1, 1):
            for sx in (-1.42, 1.50):
                tyre = [(.20, -.10), (.23, -.112), (.31, -.112), (.350, -.09), (.362, -.05), (.362, .05), (.350, .09), (.31, .112), (.20, .10)]; w = lathe("tyre", smoothprof(tyre, 3), R, n=48, group="wheel"); ww = lathe("ww", [(.215, .113), (.23, .121), (.295, .121), (.308, .114)], WW, n=48, group="ww", ol=.5); hub = lathe("hub", smoothprof([(.215, .108), (.20, .104), (.17, .11), (.13, .122), (.06, .15), (0, .156)], 4), X, n=40, group="hub", ol=.6); hr = lathe("hr", [(.05, .152), (.034, .164), (0, .168)], S, n=20, group="hub")
                for q in (w, ww, hub, hr): q.matrix_world = Matrix.Translation((sx, sd * (.80 if sx > 0 else .79), .362)) @ Matrix.Rotation(-sd * math.pi / 2, 4, "X") 
                a = np.linspace(math.radians(-8), math.radians(188), 24); tube("arch", [(sx + .412 * math.cos(t), sd * side(sx + .412 * math.cos(t), .37 + .412 * math.sin(t), .0), .37 + .412 * math.sin(t)) for t in a], .013, X, group=g)
            xs2 = np.linspace(-2.36, 2.28, 26); tube("spear", [(x, sd * side(x, spear(x), .008), spear(x)) for x in xs2], .014, X, group=g)
            tube("dip", [(x, sd * side(x, min(z, top(x) - .03), .008), z) for x, z in ((-.96, .72), (-.8, .78), (-.62, .86), (-.45, .92))], .012, X, group=g)
            tube("sill", [(x, sd * side(x, .30, .006), .30) for x in np.linspace(-.95, 1.03, 8)], .016, X, group=g)
            for x in (.66, -.52): tube("door", [(x, sd * side(x, z, .001), z) for z in (.34, .5, .62, .75, .88, .945)], .006, D, group=g)
            tube("handle", [(-.38, sd * side(-.38, .85, .0), .85), (-.36, sd * (side(-.36, .85, .035)), .855), (-.22, sd * side(-.22, .85, .035), .855), (-.2, sd * side(-.2, .85, .0), .85)], .012, X, group=g)
            # lamps, hoods, tail lights
            hx, hy, hz = 2.33, sd * .70, .80
            q = lathe("hl", smoothprof([(.128, -.12), (.134, .02), (.128, .055), (.108, .062)], 4), X, n=36, group="lamp"); r = lathe("hg", smoothprof([(.112, .045), (.09, .075), (.05, .092), (0, .098)], 4), mat("lens", (250, 246, 226), .12, emit=6 if lights else .55, coat=1.), n=32, group="lamp", ol=.4)
            for w in (q, r): w.matrix_world = Matrix.Translation((hx, hy, hz)) @ Matrix.Rotation(math.pi / 2, 4, "Y")
            q = ball("pk", (2.40, sd * .66, .565), (.035, .075, .038), mat("amber", (244, 214, 150), .2, coat=1.), 12, group="lamp", ol=.5)
            q = ball("tl", (-2.47, sd * .78, .80), (.07, .07, .115), RED, 14, group="tl"); q = lathe("tlr", [(.075, 0), (.085, .015), (.075, .03)], X, (-2.44, sd * .78, .69), 20, group="tl")
        # grille and bumpers
        q = box("gap", (2.405, 0, .60), (.12, 1.04, .20), D, .05, 4, group="grille")
        for y in np.linspace(-.42, .42, 7): tube("gb", [(2.472, y, .515), (2.485, y, .60), (2.472, y, .685)], .011, X, group="grille", ol=0.)
        for z in (.60,): tube("gh", [(2.47, -.49, z), (2.488, 0, z), (2.47, .49, z)], .0075, X, group="grille", ol=.3)
        tube("gr", [(2.462, -.5, .50), (2.478, 0, .495), (2.462, .5, .50), (2.462, .53, .6), (2.462, .5, .70), (2.478, 0, .705), (2.462, -.5, .70), (2.462, -.53, .6)], .018, X, True, group="grille")
        for sx, s1 in ((2.54, 1), (-2.60, -1)):
            tube("bump", [(sx - s1 * .55, -.985, .43), (sx - s1 * .16, -.97, .43), (sx, -.72, .43), (sx + s1 * .05, 0, .43), (sx, .72, .43), (sx - s1 * .16, .97, .43), (sx - s1 * .55, .985, .43)], .066, X, n=16, group="bumper")
            for y in (-.42, .42): q = ball("over", (sx + s1 * .055, y, .47), (.055, .06, .115), X, 14, group="bumper")
        tube("orn", [(1.55, 0, 1.012), (1.9, 0, 1.03), (2.2, 0, 1.0)], [.004, .016, .006], X, group=g); box("plate", (2.665, 0, .43), (.012, .30, .12), mat("plate", (240, 200, 90), .4), .01, group="bumper")
        # inside
        for cx, w in ((-.02, .5), (-1.0, .4)):
            box("cush", (cx, 0, .62), (w, 1.44, .20), S, .07, 4, group="seat"); q = box("back", (cx - w / 2 - .05, 0, .84), (.17, 1.46, .44), S, .075, 5, (0, -.18, 0), group="seat"); box("pipe", (cx - w / 2 - .055, 0, 1.03), (.15, 1.47, .055), IW, .026, 3, (0, -.18, 0), group="seat", ol=.5)
        tube("dash", [(.62, -.76, .90), (.60, 0, .92), (.62, .76, .90)], .06, P, group=g)
        q = lathe("wheel", [(.185 + .013 * math.cos(t), .013 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 9)], mat("ivory", (240, 232, 212), .3), n=36, group="swheel"); q.matrix_world = Matrix.Translation((.36, .38, 1.0)) @ Matrix.Rotation(-1.12, 4, "Y"); tube("sp", [(.44, .20, .96), (.4, .38, .98), (.44, .56, .96)], .008, X, group="swheel"); tube("col", [(.36, .38, 1.0), (.62, .38, .86)], .018, X, group="swheel")
        top_ = surf("boot", lambda u, v: ((-1.44 + .19 * math.cos(math.pi * v)) + .03 * math.cos(6 * u), -.80 + 1.6 * u, .97 + (.13 + .012 * math.sin(u * 40)) * math.sin(math.pi * v) * min(1, 9 * u, 9 * (1 - u)) ** .5), 60, 14, mat("boot", (240, 232, 214), .75), group="boot")
        # wraparound windscreen
        base = [(.52, -.80, .955), (.78, -.70, .975), (.90, -.35, .985), (.93, 0, .99), (.90, .35, .985), (.78, .70, .975), (.52, .80, .955)]; head = [(.44, -.735, 1.32), (.56, -.66, 1.365), (.64, -.33, 1.385), (.66, 0, 1.39), (.64, .33, 1.385), (.56, .66, 1.365), (.44, .735, 1.32)]
        tube("wt", head, .021, X, group="screen"); tube("wb", base, .017, X, group="screen")
        for a, b in ((0, 0), (-1, -1)): tube("wp", [base[a], head[b]], .019, X, group="screen")
        def gl(u, v):
            k = u * 6; i = min(5, int(k)); t = k - i; a = np.array(base[i]) * (1 - t) + np.array(base[i + 1]) * t; b = np.array(head[i]) * (1 - t) + np.array(head[i + 1]) * t; return a * (1 - v) + b * v
        q = surf("glass", gl, 31, 6, G, group="screen"); q.visible_shadow = False
        tube("mir", [(.70, 0, 1.30), (.66, 0, 1.27)], .008, X, group="screen"); ball("mirr", (.64, 0, 1.265), (.015, .10, .03), X, 10, group="screen")
        tube("sm", [(.62, -.93, .97), (.62, -.985, 1.03)], .009, X, group="smir"); ball("smr", (.60, -1.0, 1.06), (.03, .055, .045), X, 12, group="smir")
    return T.objs

if __name__ == "__main__":
    reset(4); camera(98, 228, 5.); world((120, 172, 232), (214, 228, 236), (120, 140, 80), .85*1.25); sun((.55, .75, -.95), 3.6, (255, 240, 212), 1.5)
    cen = [(9.5, -7), (4.5, 0), (.1, 6.0), (-4.6, 11), (-9.5, 17), (-13, 27), (-10, 39), (-1, 50), (9, 60), (15, 74)]
    P = np.array(cen, float); ds = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; from scipy.interpolate import CubicSpline; cs = CubicSpline(ds, P); ss = np.linspace(0, ds[-1], 260); R = cs(ss); T = cs(ss, 1); T /= np.linalg.norm(T, axis=1)[:, None]; NN = np.stack([-T[:, 1], T[:, 0]], 1)
    def zf(x, y):
        z = 5.2 * math.exp(-((x - 13) / 17) ** 2 - ((y - 72) / 26) ** 2) + 3.2 * math.exp(-((x + 26) / 15) ** 2 - ((y - 60) / 20) ** 2) + .8 * math.exp(-((x - 13) / 6) ** 2 - ((y - 19) / 8) ** 2); return z + .10 * fbm(x * .35, y * .35) * min(1, abs(y) / 6 + .15) + .012 * fbm(x * 2, y * 2)
    dist = lambda x, y: float(np.min(np.hypot(R[:, 0] - x, R[:, 1] - y)))
    RW = 2.75
    G = mat("meadow", green((140, 186, 114)), .95, var=(.55, .30), c2=(150, 172, 78), bump=(9, .5, .05)); ground("land", -46, 46, -4, 130, zf, G, 200, 220, pw=2.)
    dirt = mat("dirt", (216, 192, 156), 1., var=(1.7, .25), c2=(214, 186, 140), bump=(16, .6, .03)); rut = mat("rut", (158, 128, 92), 1., var=(3, .3), bump=(20, .6, .02))
    def road(u, v):
        i = u * 259; a = int(min(258, i)); t = i - a; c = R[a] * (1 - t) + R[a + 1] * t; n = NN[a]; w = RW * (1 + .10 * NZ.noise(Vector((a * .35, v > .5, 0)))) ; q = (v - .5) * 2; p = c + n * q * w; ruts = math.exp(-((abs(q) - .42) / .13) ** 2)
        return p[0], p[1], zf(p[0], p[1]) + .035 * (1 - q ** 4) - .03 * ruts + .006
    surf("road", road, 520, 40, dirt, ol=0.)
    keep = lambda x, y: dist(x, y) > RW * (.93 + .12 * NZ.noise(Vector((x * 1.3, y * 1.3, 0))))
    g1 = [mat("g%d" % i, c, .8) for i, c in enumerate([(92, 142, 48), (122, 164, 62), (74, 120, 44), (160, 180, 84)])]
    grass("near", (-3.2, 3.2, -1.9, 3), g1, 15000, .10, .010, zf, keep); grass("mid", (-9, 9, 3, 16), g1, 22000, .15, .022, zf, keep, .07); grass("far", (-26, 26, 16, 46), g1, 16000, .3, .07, zf, keep, .1)
    # wildflowers: little daisies, poppies, cornflowers
    st = mat("stem", (80, 128, 48), .8); fl = [mat("daisy", (252, 250, 240), .7), mat("poppy", (232, 72, 58), .6), mat("corn", (92, 108, 214), .6), mat("butter", (250, 206, 62), .6)]; eye = mat("eye", (244, 190, 40), .7)
    r = random.Random(6); k = 0
    while k < 74:
        y = r.uniform(-1.3, 7) if k > 40 else r.uniform(-1.35, 1.); x = r.uniform(-1.5, 1.4) * (1 + max(0, y) * .22)
        if not keep(x, y) or (abs(x + .32) < .26 and y < .1): continue
        k += 1; h = r.uniform(.07, .17); z = zf(x, y); m = fl[r.choice([0, 0, 1, 2, 3])]; lx = r.uniform(-.02, .02); tube("st", [(x, y, z), (x + lx, y, z + h)], .0035, st, group="flower", ol=0.); rr = r.uniform(.018, .028)
        ball("fl", (x + lx, y, z + h), (rr, rr, rr * .7), m, 6, group="flower", ol=0.); 
        if m is fl[0]: ball("ey", (x + lx, y - .017, z + h + .006), .010, eye, 5, group="flower", ol=0.)
    c = parent(car(), (-.22, 6.15, zf(-.22, 6.15) + .02), math.radians(-50))
    # trees
    bark = mat("bark", (98, 72, 54), .95, bump=(14, .9, .04)); lf = [mat("l%d" % i, q, .75) for i, q in enumerate([(98, 146, 60), (120, 166, 70), (150, 186, 84), (82, 128, 58)])]; lfs = lambda s: [mat("l%d_%d" % (s, i), c, .75) for i, c in enumerate(leafcols([(98, 146, 60), (120, 166, 70), (150, 186, 84), (82, 128, 58)], s))] if SEAS == "autumn" else lf
    def tree(x, y, h, seed, n=5200, sz=.13):
        r = random.Random(seed); z = zf(x, y); tube("tr%d" % seed, [(x, y, z - .1), (x + .05 * h * .3, y, z + h * .22), (x, y, z + h * .5)], [.055 * h, .036 * h, .02 * h], bark, ol=.5); bl = [((x, y, z + h * .66), h * .27)]
        for i in range(8): a = i * 2.4; bl.append(((x + math.cos(a) * h * r.uniform(.17, .30), y + math.sin(a) * h * .22, z + h * r.uniform(.46, .84)), h * r.uniform(.13, .20)))
        bl = [((c[0] + 1.25 * px(y) * wob(seed * .37 + c[0] * .6) * max(0, (c[2] - z) / h - .3) / .4 + .5 * px(y) * wob(seed * .61 + i * .29), c[1], c[2] + .4 * px(y) * wob(i * .41)), r_) for i, (c, r_) in enumerate(bl)]
        leaves("lv%d" % seed, bl, lfs(seed), n, sz * h / 5, .35)
    tree(-8.6, 21, 7.0, 1, 9000); tree(-13.5, 30, 6.5, 2); tree(8.6, 27, 5.4, 3, 8000); tree(13.5, 30, 7.5, 5); tree(2.5, 47, 5.6, 6, 4000); tree(22, 58, 7, 7, 4000); tree(-20, 52, 7, 8, 4000); tree(-6, 66, 7, 9, 4000)
    for i in range(26): rr = random.Random(50 + i); x, y = rr.uniform(-44, 44), rr.uniform(74, 104); tree(x, y, rr.uniform(5, 8), 60 + i, 900, .3)
    # post and rail fence down the far side of the road
    wd = mat("rail", (196, 184, 166), .9, var=(5, .25), bump=(18, .7, .01)); q = []; 
    for i in range(62, 150, 7): p = R[i] + NN[i] * 3.7; q.append(p); box("post", (p[0], p[1], zf(*p) + .42), (.12, .12, 1.0), wd, .02, group="fence", ol=.7)
    for a, b in zip(q, q[1:]):
        for hh in (.38, .74): m = (a + b) / 2; d = b - a; box("rl", (m[0], m[1], (zf(*a) + zf(*b)) / 2 + hh), (np.hypot(*d) + .1, .05, .11), wd, .01, 2, (0, -math.atan2(zf(*b) - zf(*a), np.hypot(*d)), math.atan2(d[1], d[0])), group="fence", ol=.7)
    # the white church on its hill
    wh = mat("clap", (250, 246, 238), .7); rf = mat("shingle", (120, 82, 74), .9, var=(3, .3), bump=(12, .8, .05)); dk = mat("pane", (92, 116, 150), .2); dr = mat("door", (150, 48, 44), .6)
    with Track() as t:
        box("nave", (0, 3.4, 1.7), (4.2, 7.5, 3.4), wh, .03, group="church"); mesh("roof", [(-2.5, -.7, 3.2), (2.5, -.7, 3.2), (0, -.7, 5.5), (-2.5, 7.4, 3.2), (2.5, 7.4, 3.2), (0, 7.4, 5.5)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], [rf], False, group="roof"); mesh("gable", [(-2.12, -.74, 3.25), (2.12, -.74, 3.25), (0, -.74, 5.15)], [(0, 1, 2)], wh, False, group="church")
        for i in range(17): box("cl", (0, -.37, .25 + i * .19), (4.22, .03, .02), mat("cl", (206, 202, 200), .8), .0, group="church", ol=0.) if i % 2 else None
        box("tow", (0, -.9, 2.9), (1.7, 1.7, 5.8), wh, .03, group="tower"); box("corn", (0, -.9, 5.85), (2.05, 2.05, .2), wh, .04, group="tower"); box("belf", (0, -.9, 6.55), (1.35, 1.35, 1.3), wh, .03, group="tower"); box("corn2", (0, -.9, 7.25), (1.65, 1.65, .16), wh, .03, group="tower")
        mesh("spire", [(-.8, -1.7, 7.32), (.8, -1.7, 7.32), (.8, -.1, 7.32), (-.8, -.1, 7.32), (0, -.9, 11.4)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], rf, False, group="spire"); tube("cross", [(0, -.9, 11.3), (0, -.9, 12.5)], .07, wh, group="cross"); tube("cross", [(-.36, -.9, 12.05), (.36, -.9, 12.05)], .07, wh, group="cross")
        box("louv", (0, -1.6, 6.5), (.62, .06, .95), dk, .05, group="lou", ol=.4); box("dr", (0, -1.78, 1.0), (.95, .08, 2.0), dr, .04, group="dr", ol=.5); box("st", (0, -2.2, .1), (1.8, .9, .24), mat("stone", (190, 184, 176), .9), .03, group="step", ol=.4); ball("rose", (0, -1.74, 3.6), (.42, .05, .42), dk, 14, group="lou", ol=.4)
        for sx in (-1.45, 1.45): box("wn", (sx, -.38, 1.8), (.5, .08, 1.5), dk, .06, group="lou", ol=.4)
        for i in range(4): box("ws", (-2.12, .8 + i * 1.75, 1.8), (.08, .55, 1.5), dk, .06, group="lou", ol=.4)
    parent(t.objs, (10.6, 68, zf(10.6, 68) - .15), math.radians(20), .66)
    # far hills
    for i, (y, c, hh) in enumerate(((150, green((126, 160, 104)), 13), (220, green((140, 172, 142)), 24), (330, (156, 184, 184), 40))):
        surf("hill%d" % i, lambda u, v: ((u - .5) * 420, y + v * 60, -4 + v * (hh * (.62 + .55 * NZ.noise(Vector((u * 4.2 + i * 5, i * 3.1, 0)))) + 1.2 * NZ.noise(Vector((u * 60, i, 0))))), 260, 8, mat("h%d" % i, c, 1., var=(.05, .12)), ol=0.)
    june("drive", 1, 42); render("drive")
