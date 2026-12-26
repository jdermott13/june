from props import *
reset(7); camera(112, 226, 6.); world((58, 56, 120), (236, 140, 132), (70, 60, 86), .85); sun((.75, -.6, -.35), .7, (255, 150, 120), 12); sun((-.3, .8, -1), .28, (140, 150, 230), 20)
conc = mat("conc", (150, 142, 150), .9, var=(3.2, .16), bump=(30, .45, .01)); stone = mat("kerb", (168, 160, 166), .85, var=(5, .15), bump=(24, .5, .01))
for i in range(-3, 4):
    for j, (y, d) in enumerate(((-1.1, 1.38), (.3, 1.38))): box("slab", (i * 1.32 + .3, y, -.05), (1.30, d, .1), conc, .012, 2, (random.uniform(-.003, .003), 0, 0), group="slab%d%d" % (i, j), ol=0.)
box("under", (0, 0, -.12), (12, 4, .1), mat("joint", (70, 62, 74), 1.), 0, ol=0.); box("edge", (0, 1.06, -.02), (12, .12, .12), stone, .02, ol=.3)
zf = lambda x, y: .02 + .02 * fbm(x * .8, y * .8) + min(1.2, max(0, y - 3) * .012)
ground("lawn", -40, 40, 1.1, 90, zf, mat("lawn", green((66, 104, 62), (206, 214, 232)), .95, var=(1.2, .3)), 80, 80); g = [mat("g%d" % i, c, .85) for i, c in enumerate([(78, 122, 66), (96, 140, 74), (60, 98, 60)])]
grass("gr", (-3, 3, 1.12, 5), g, 15000, .10, .010, zf)
wh = mat("fence", (240, 234, 238), .6, var=(9, .06)); 
for z in (.30, .66): box("rail", (0, 1.58, z), (9, .035, .075), wh, .008, group="rail", ol=.7)
for i in range(-26, 27):
    x = i * .118 + .02; h = .92; w = .038; v = [(-w, 0), (w, 0), (w, h - .07), (0, h), (-w, h - .07)]; o = mesh("pk", [(x + a, 1.545, b + .05) for a, b in v] + [(x + a, 1.52, b + .05) for a, b in v], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(k, (k + 1) % 5, 5 + (k + 1) % 5, 5 + k) for k in range(5)], wh, False, group="pk", ol=.8)
# rose bushes along the fence
lf = [mat("bl%d" % i, c, .7) for i, c in enumerate([green(q, (214, 222, 238)) if not COLD or SNOWY else (112, 96, 88) for q in ((66, 112, 66), (86, 134, 76), (52, 92, 60))])]; ro = [mat("ro", (236, 116, 146), .6), mat("ro2", (250, 178, 188), .6)]
for i, (x, y, s) in enumerate(((-1.25, 1.95, .42), (-.62, 2.05, .36), (.45, 2.0, .38), (1.3, 1.95, .46))):
    leaves("bush%d" % i, [((x + dx * s, y, s * .8 + dz * s), s * .55) for dx, dz in ((-.6, 0), (.6, .1), (0, .5), (-.2, .1))], lf, 1700, .045, .3); R = random.Random(i)
    for _ in range(0 if COLD or SEAS == "autumn" else 15): a = R.uniform(-1, 1); ball("rose", (x + a * s, y - s * R.uniform(.35, .6), s * R.uniform(.5, 1.7)), R.uniform(.022, .036), R.choice(ro), 6, group="rose", ol=0.)
def house(x, y, w, d, h, wall, roof, lit, rot=0., seed=0):
    st = np.repeat(np.array([[1.], [1], [1], [1], [1], [1], [.62], [.8]]), 8, 1)[..., None] * np.array(wall, float); W_ = mat("w", wall, .85, img=st, coords="Object", imscale=(1, 1, 1)); W_ = mat("w", wall, .85); T = mat("trim", (238, 230, 236), .7); Rf = mat("rf", (226, 232, 246) if SNOWY else roof, .95, var=(4, .25), bump=(14, .8, .04)); LT = mat("lit", (255, 206, 120), 1., emit=3.2); DK = mat("dkw", (72, 74, 110), .15); CU = mat("cur", (255, 236, 190), 1., emit=1.6)
    with Track() as t:
        box("hs", (0, d / 2, h / 2), (w, d, h), W_, .02, group="hs%d" % seed); e = .45; r = w * .42
        for i in range(int(h / .22)): box("lap", (0, -.012, .1 + i * .22), (w, .03, .035), W_, .008, 2, (.0, 0, 0), group="hs%d" % seed, ol=0.)
        mesh("rf", [(-w / 2 - e, -e, h - .15), (w / 2 + e, -e, h - .15), (0, -e, h + r), (-w / 2 - e, d + e, h - .15), (w / 2 + e, d + e, h - .15), (0, d + e, h + r)], [(0, 2, 5, 3), (1, 4, 5, 2)], Rf, False, group="rf%d" % seed).modifiers.new("s", "SOLIDIFY").thickness = .16
        mesh("gab", [(-w / 2, -.01, h - .05), (w / 2, -.01, h - .05), (0, -.01, h + r - .2)], [(0, 1, 2)], W_, False, group="hs%d" % seed); box("ch", (w * .27, d * .5, h + r * .75), (.6, .6, r * 1.1), mat("brick", (138, 78, 78), .9, var=(8, .3)), .03, group="ch", ol=.6)
        wins = [(-w * .28, 1.55, 1), (w * .28, 1.55, 1), (0, h + r * .32, .62)] + ([(-w * .28, 4.2, 1), (w * .28, 4.2, 1)] if h > 4 else []); 
        for i, (a, z, s) in enumerate(wins):
            on = lit[i % len(lit)]; box("wf", (a, -.05, z), (1.12 * s, .1, 1.5 * s), T, .02, group="wf%d" % seed, ol=.6); box("wp", (a, -.09, z), (.92 * s, .06, 1.3 * s), LT if on else DK, .0, group="wp", ol=.3)
            if on:
                for sd in (-1, 1): velvet("cu", a + sd * .46 * s if sd > 0 else a - .46 * s, a + sd * .46 * s - sd * .30 * s if sd > 0 else a - .16 * s, z - .62 * s, z + .64 * s, -.13, CU, 3, .015, 1, (z - .2, sd * -1 if sd > 0 else -1, .5), 30, 10, group="wp", ol=0.)
            box("mu", (a, -.15, z), (.05, .03, 1.3 * s), T, .0, group="wf%d" % seed, ol=0.); box("mu", (a, -.15, z), (.92 * s, .03, .05), T, .0, group="wf%d" % seed, ol=0.); box("sl", (a, -.14, z - .76 * s), (1.25 * s, .2, .08), T, .02, group="wf%d" % seed, ol=.4)
        box("door", (0, -.05, 1.1), (1.0, .12, 2.2), mat("door", (150, 62, 70), .5), .02, group="door", ol=.5); mesh("por", [(-w * .5, -1.7, 2.55), (w * .5, -1.7, 2.55), (w * .5, 0, 3.1), (-w * .5, 0, 3.1)], [(0, 1, 2, 3)], Rf, False, group="por").modifiers.new("s", "SOLIDIFY").thickness = .12
        for a in (-w * .46, -w * .16, w * .16, w * .46): lathe("col", [(.10, 0), (.10, .1), (.07, .14), (.06, 2.35), (.09, 2.42), (.09, 2.52)], T, (a, -1.55, .1), 16, group="col%d" % seed, ol=.5)
        box("deck", (0, -.85, .1), (w, 1.75, .22), T, .02, group="deck", ol=.5); lamp((0, -.8, 2.2), 28, (255, 200, 120))
    parent(t.objs, (x, y, zf(x, y)), rot)
house(-4.9, 19, 5.6, 7, 3.0, (150, 128, 172), (86, 62, 96), [1, 1, 0], .16, 1); house(6.6, 25, 5.6, 7, 3.1, (196, 160, 168), (92, 66, 88), [0, 1, 1, 0, 1], -.2, 2); house(.6, 40, 6, 7, 3.0, (150, 130, 176), (84, 66, 104), [1, 1, 1], .1, 3)
bark = mat("bark", (92, 66, 66), .95, bump=(16, .9, .03)); tl = [mat("t%d" % i, c, .75) for i, c in enumerate([(104, 154, 104), (128, 176, 112), (84, 132, 98), (150, 188, 116)])]; tls = lambda s: [mat("t%d_%d" % (s, i), c, .75) for i, c in enumerate(leafcols([(104, 154, 104), (128, 176, 112), (84, 132, 98), (150, 188, 116)], s))] if SEAS in LEAF else tl
def tree(x, y, h, seed, n=6000):
    if COLD: return bare(tube, mat, x, y, zf(x, y), h, seed, bark)
    r = random.Random(seed); z = zf(x, y); tube("tr%d" % seed, [(x, y, z - .1), (x + .02 * h, y, z + h * .25), (x - .01 * h, y, z + h * .55)], [.045 * h, .03 * h, .016 * h], bark, ol=.7); bl = [((x, y, z + h * .7), h * .24)]
    for i in range(8): a = i * 2.4; bl.append(((x + math.cos(a) * h * r.uniform(.15, .27), y + math.sin(a) * h * .2, z + h * r.uniform(.52, .88)), h * r.uniform(.12, .18)))
    bl = [((c[0] + 1.25 * px(y) * wob(seed * .37 + c[0] * .6) * max(0, (c[2] - z) / h - .3) / .4 + .5 * px(y) * wob(seed * .61 + i * .29), c[1], c[2] + .4 * px(y) * wob(i * .41)), r_) for i, (c, r_) in enumerate(bl)]
    leaves("lv%d" % seed, bl, tls(seed), n, .024 * h, .4)
tree(-1.6, 15, 3.0, 1, 6000); tree(3.5, 13, 3.3, 2, 8000); tree(-7.2, 15, 4.6, 4); tree(1.9, 34, 3.8, 5, 4000); tree(-2.6, 40, 4.2, 6, 3000); tree(12, 24, 6, 7, 4000)
# the street lamp: cast iron, a proper lantern on top
_n = set(bpy.data.objects); ir = mat("iron", (52, 50, 66), .35, .6, coat=.4); X, Y = .70, .62; lathe("post", smoothprof([(.135, 0), (.135, .05), (.105, .09), (.10, .20), (.066, .26), (.075, .30), (.042, .36), (.034, .9), (.042, .95), (.034, 1.0), (.030, 1.72), (.055, 1.76), (.055, 1.79), (.026, 1.82), (.026, 1.90), (.085, 1.95), (.095, 1.97), (0, 1.975)], 3), ir, (X, Y, 0), 28, group="post", ol=.8)
tube("bar", [(X - .17, Y, 1.66), (X, Y, 1.68), (X + .17, Y, 1.66)], .011, ir, group="post", ol=.8)
for s in (-1, 1): ball("kn", (X + s * .18, Y, 1.66), .02, ir, 10, group="post", ol=.8)
gl = mat("lg", (255, 226, 150), .4, emit=7.); lathe("lan", [(0, 1.98), (.078, 1.98), (.122, 2.30), (0, 2.30)], gl, (X, Y, 0), 6, smooth=False, group="lan", ol=.5)
for k in range(6): a = k * math.pi / 3; tube("rib", [(X + .082 * math.cos(a), Y + .082 * math.sin(a), 1.975), (X + .127 * math.cos(a), Y + .127 * math.sin(a), 2.31)], .008, ir, group="post", ol=0.)
lathe("cap", smoothprof([(.15, 2.30), (.155, 2.33), (.10, 2.40), (.05, 2.44), (.045, 2.47), (.02, 2.49), (.022, 2.53), (0, 2.56)], 3), ir, (X, Y, 0), 24, group="post", ol=.8)
for o in set(bpy.data.objects) - _n: o.matrix_world = Matrix.Diagonal((1, 1, .945, 1)) @ o.matrix_world
q = lamp((X - .02, Y - .28, 2.10), 62, (255, 206, 130), .10); spot((X, Y - .05, 2.0), (X - .1, Y - .25, 0), 95, (255, 204, 128), 95, .08, .9)
area((-2.2, -4, 3), (-.1, 0, .9), (2, 2), 60, (236, 190, 220))
if SNOWY:
    s_ = mat("snow", SN)
    for i in range(-26, 27): x = i * .118 + .02; ball("cap", (x, 1.53, .965), (.036, .03, .028), s_, 10, group="cap", ol=0.)
    for z in (.30, .66): box("rs", (0, 1.545, z + .05), (9, .03, .035), s_, .008, group="rs", ol=0.)
    surf("bank", lambda u, v: (-3 + 6 * u, .92 + .52 * v, .02 + (.13 + .035 * math.sin(u * 31) + .02 * math.sin(u * 77)) * math.sin(math.pi * v) ** .7), 160, 12, s_, ol=.3)
    surf("edge2", lambda u, v: (-3 + 6 * u, -2.0 + (.34 + .08 * math.sin(u * 23)) * v, .012), 80, 4, s_, ol=0.)
    ball("lampsnow", (X, Y, 2.40 * .945 - .0), (.12, .12, .05), s_, 14, group="lampsnow", ol=.4)
june("walk", 26, 40); render("walk", lamp=[X, Y])
