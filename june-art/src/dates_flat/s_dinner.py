from props import *
reset(9); T0 = .75; camera(114, 167 + 67, 2.4); world((70, 50, 60), (90, 60, 60), (60, 40, 40), .35)
# damask wall and panelling
n = 256; yy, xx = np.mgrid[0:n, 0:n] / n; d = np.zeros((n, n))
for cx, cy in ((.5, .5), (0, 0), (1, 0), (0, 1), (1, 1)): q = np.abs(xx - cx) * 2.4 + np.abs(yy - cy) * 1.7; d = np.maximum(d, ((q < .30) & ~((q > .13) & (q < .20))) * 1.)
wp = np.array([104, 34, 46.]) + d.clip(0, 1)[..., None] * np.array([38, 18, 16.]); wall = mat("damask", (104, 34, 46), .75, img=wp, coords="UV", imscale=(3.2, 3.2, 1)); wood = mat("wood", (112, 62, 38), .3, coat=.6, var=(4, .3), bump=(20, .2, .005)); gold = mat("gold", (222, 172, 84), .25, 1.); Y = 1.15
def wl(x0, x1, z0, z1): surf("wall", lambda u, v: (x0 + (x1 - x0) * u, Y, z0 + (z1 - z0) * v), 2, 2, wall, smooth=False, ol=0., group="wall")
wo, wi, wz0, wz1 = -1.10, .42, 1.02, 2.28
for x0, x1, z0, z1 in ((-2.6, wo, .9, 3.2), (wi, 2.6, .9, 3.2), (wo, wi, wz1, 3.2)): mesh("wall", [(x0, Y, z0), (x1, Y, z0), (x1, Y, z1), (x0, Y, z1)], [(0, 1, 2, 3)], wall, False, 0., uv=[(x0, z0), (x1, z0), (x1, z1), (x0, z1)])
box("dado", (0, Y - .02, .52), (5, .08, .98), wood, .01, group="dado", ol=.4); box("dr", (0, Y - .07, 1.0), (5, .08, .06), wood, .018, group="dr", ol=.7)
for i in range(-4, 5): box("pan", (i * .52 + .1, Y - .065, .62), (.42, .03, .56), wood, .02, group="pan", ol=.6)
for a, b in (((-.34, Y - .05, wz0 + .02), (1.62, .14, .07)), ((-.34, Y - .03, wz1), (1.56, .1, .07)), ((wo, Y - .03, 1.65), (.06, .1, 1.3)), ((wi, Y - .03, 1.65), (.06, .1, 1.3)), ((-.34, Y - .02, 1.65), (.035, .07, 1.3))): box("wf", a, b, wood, .012, group="wframe", ol=.8)
g = mesh("pane", [(wo, Y, wz0), (wi, Y, wz0), (wi, Y, wz1), (wo, Y, wz1)], [(0, 1, 2, 3)], glass((160, 170, 220), .06, .02), False, 0.); g.visible_shadow = False
vel = mat("velvet", (164, 22, 40), .75, sheen=.7, var=(6, .12)); velvet("curL", -1.36, -.62, .1, 2.46, Y - .17, vel, 6, .055, 3, (1.28, -1, .40)); velvet("curR", -.02, .74, .1, 2.46, Y - .17, vel, 6, .055, 5, (1.28, 1, .40)); 
for s, x in ((-1, -1.21), (1, .59)): tube("tie", [(x - .17, Y - .22, 1.33), (x - .08, Y - .30, 1.27), (x + .08, Y - .30, 1.27), (x + .17, Y - .22, 1.33)], .020, gold, group="tie%d" % s); tube("tas", [(x - s * .13, Y - .30, 1.27), (x - s * .13, Y - .31, 1.18)], [.012, .026], gold, group="tie%d" % s)
surf("swag", lambda u, v: (-1.42 + 2.2 * u, Y - .25 - .05 * math.sin(v * 3.14) - .012 * math.sin(v * 26 + 4 * abs(math.sin(u * 9.42))), 2.52 - v * (.10 + .16 * abs(math.sin(u * 9.42)) ** .8)), 200, 34, vel, group="swag", ol=.8); tube("rod", [(-1.45, Y - .24, 2.50), (.82, Y - .24, 2.50)], .022, gold, group="rod")
# the city at night: real blocks, small lit windows
r = random.Random(12); 
def tower(x, y, w, h, c, seed):
    R = np.random.RandomState(seed); nx, nz = max(3, int(w / 2.2)), max(4, int(h / 3)); im = np.ones((nz * 8, nx * 8, 3)) * np.array(c, float); em = np.zeros_like(im)
    for i in range(nz):
        for j in range(nx):
            if R.rand() < .46: q = [(255, 214, 130), (255, 190, 110), (240, 236, 200)][R.randint(3)]; im[i * 8 + 2:i * 8 + 6, j * 8 + 2:j * 8 + 6] = q
            else: im[i * 8 + 2:i * 8 + 6, j * 8 + 2:j * 8 + 6] = np.array(c) * .7
    m = mat("tw", c, .9, img=im, coords="UV", emit=1.1); mesh("tw%d" % seed, [(x - w / 2, y, -20), (x + w / 2, y, -20), (x + w / 2, y, h), (x - w / 2, y, h)], [(0, 1, 2, 3)], m, False, .35, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], group="tw%d" % seed); s = mat("tws", tuple(v * .55 for v in c), .9, emit=.25); box("tws", (x + w / 2 + .6, y + 2, h / 2 - 10), (1.4, 4, h + 20), s, 0, group="tw%d" % seed)
    if seed % 3 == 0: box("top", (x, y + 1, h + 1.6), (w * .5, 2, 4), s, 0, group="tw%d" % seed); tube("ant", [(x, y + 1, h + 3), (x, y + 1, h + 9)], .22, s, group="tw%d" % seed, ol=0.)
for i, (x, w, h, y) in enumerate(((-46, 9, 9, 120), (-36, 8, 17, 122), (-27, 9, 7, 118), (-18.5, 7, 13, 122), (-10, 8, 19, 126), (-2, 7, 8, 120), (6, 8, 21, 122), (14, 7, 10, 120), (22, 9, 16, 124))): tower(x, y, w, h, [(44, 42, 84), (54, 48, 92), (38, 38, 76)][i % 3], i + 1)
for i in range(16): tower(-88 + i * 9, 190, 8.6, r.uniform(8, 27), (58, 56, 108), 20 + i)
# wall lamp with a pleated shade
lx, lz = at(152, 62, .95); sh = mat("shade", (255, 224, 164), .9, emit=1.5); surf("shade", lambda u, v: (lx + (.075 + .055 * v) * (1 + .03 * math.cos(u * 6.283 * 26)) * math.cos(u * 6.283), .95 + (.075 + .055 * v) * math.sin(u * 6.283), lz + .085 - .17 * v), 210, 8, sh, True, ol=.7); tube("arm", [(lx, .95, lz - .02), (lx, .95, lz - .15), (lx, 1.02, lz - .22), (lx, 1.12, lz - .17)], .011, gold, group="arm"); q = lathe("ros", smoothprof([(0, 0), (.05, .0), (.045, .015), (.02, .03), (0, .03)], 3), gold, group="arm"); q.matrix_world = Matrix.Translation((lx, 1.14, lz - .17)) @ Matrix.Rotation(math.pi / 2, 4, "X"); lamp((lx, .93, lz + .12), 4.5, (255, 206, 146), .06); lamp((lx, .93, lz - .16), 4.5, (255, 206, 146), .06)
# her chair: a gilt and velvet back seen past her shoulders
surf("cb", lambda u, v: (.0 + .27 * (2 * u - 1), .20 + .03 * (1 - (2 * u - 1) ** 2), .80 + .335 * v + .055 * v * (1 - (2 * u - 1) ** 2)), 30, 14, vel, group="cback", ol=.6); tube("cf", [(-.275, .19, .70), (-.285, .19, 1.10), (-.22, .20, 1.165), (0, .21, 1.205), (.22, .20, 1.165), (.285, .19, 1.10), (.275, .19, .70)], .018, wood, group="cframe")
# linen
lin_ = mat("linen", (248, 240, 226), .85, sheen=.3, bump=(160, .12, .002)); 
def tc(u, v):
    x = -.98 + 1.96 * u; s = v * 1.75; k = 1.0; y = -.03 - min(s, k); z = T0
    if s > k: q = s - k; f = .026 * min(1, q * 5) * (math.sin(x * 17 + 1.2 * math.sin(x * 5)) + .4 * math.sin(x * 37)); y = -1.03 - .035 * min(1, q * 6) - f - q * .05; z = T0 - q + .012 * min(1, q * 9)
    else: z += .0025 * fbm(x * 5, y * 5) + .003 * math.exp(-((x + .33) / .006) ** 2) + .003 * math.exp(-((x - .33) / .006) ** 2)
    return x, y, z
surf("linen", tc, 260, 170, lin_, ol=.8); box("ed", (0, -.03, T0 - .3), (1.96, .012, .6), lin_, 0, group="linen")
def steak(x, y, a, seed, mine=False):
    plate(x, y, T0, .168, rim=mat("rm", (214, 170, 90), .25, 1.)); st = mat("steak", (108, 56, 34), .32, var=(26, .4), bump=(50, .9, .006), coat=.5); fat = mat("fat", (222, 180, 128), .4, coat=.5); R = random.Random(seed)
    def sh(t): return .082 * (1 + .16 * math.cos(t - .5) + .12 * math.cos(2 * t + 1) + .05 * math.sin(3 * t))
    c, s = math.cos(a), math.sin(a); X = lambda px, py: (x - .028 + px * c - py * s, y + .012 + (px * s + py * c) * .9)
    surf("steak", lambda u, v: (*X(sh(u * 6.283) * (1 - v) ** .5 * math.cos(u * 6.283), sh(u * 6.283) * (1 - v) ** .5 * math.sin(u * 6.283)), T0 + .017 + .030 * min(1, v * 7) ** .5 + .003 * NZ.noise(Vector((u * 9, v * 6, seed)))), 64, 26, st, True, group="steak%d" % seed, ol=.7)
    tube("fat", [(*X(sh(t) * .97 * math.cos(t), sh(t) * .97 * math.sin(t)), T0 + .034) for t in np.linspace(.3, 2.7, 16)], .0085, fat, group="steak%d" % seed, ol=.5)
    for i in (): w = math.sqrt(max(0, 1 - (i / 3.7) ** 2)) * .062; tube("gm", [(*X(i * .021 - w * .5, -w), T0 + .0475), (*X(i * .021 + w * .5, w), T0 + .0475)], .0032, mat("char", (44, 24, 20), .5), group="steak%d" % seed, ol=0.)
    ball("but", (*X(.0, .0), T0 + .052), (.017, .013, .007), mat("butter", (254, 224, 120), .2, coat=.6), 10, group="but", ol=.4)
    p = ball("pot", (x + .095, y + .045, T0 + .038), (.044, .034, .027), mat("potato", (176, 122, 76), .8, var=(30, .25), bump=(50, .6, .003)), 18, .12, 3, seed, group="pot%d" % seed, ol=.7); ball("potc", (x + .095, y + .038, T0 + .058), (.030, .016, .012), mat("mash", (255, 244, 206), .6), 12, .3, 6, 1, group="pot%d" % seed); ball("sour", (x + .095, y + .034, T0 + .069), (.013, .011, .008), mat("butter2", (254, 226, 130), .3), 8, group="pot%d" % seed)
    gb = [mat("gb", (92, 150, 62), .35, coat=.5), mat("gb2", (74, 128, 52), .35, coat=.5)]
    for i in range(11): q = R.uniform(-.5, .5); cx, cy = x + .062 + R.uniform(-.035, .045), y - .075 + R.uniform(-.018, .018); tube("gbn", [(cx - .034 * math.cos(q), cy - .034 * math.sin(q), T0 + .022 + i * .0014), (cx, cy + R.uniform(-.008, .008), T0 + .026 + i * .0014), (cx + .034 * math.cos(q), cy + .034 * math.sin(q), T0 + .022 + i * .0014)], .0052, gb[i % 2], group="gb%d" % (i % 4), ol=.5)
    s_ = chrome()
    if mine:          # June's own plate: her fork on its rim, the handle toward her (GONE=1: in her hand), the knife on the other side
        if not GONE: tube("fk", [(x + .105, y - .05, T0 + .050), (x + .135, y + .04, T0 + .048), (x + .185, y + .20, T0 + .075)], [.013, .006, .008], s_, group="silver", ol=.7)
        tube("kn", [(x - .222, y - .10, T0 + .006), (x - .222, y - .0, T0 + .008), (x - .222, y + .11, T0 + .007)], [.007, .006, .009], s_, group="silver2", ol=.5); return
    tube("fk", [(x - .225, y - .10, T0 + .006), (x - .222, y + .02, T0 + .008), (x - .222, y + .10, T0 + .010)], [.007, .004, .012], s_, group="silver", ol=.5); tube("kn", [(x + .222, y - .10, T0 + .006), (x + .222, y - .0, T0 + .008), (x + .222, y + .11, T0 + .007)], [.007, .006, .009], s_, group="silver2", ol=.5)
steak(-.325, -.46, .5, 1, True); steak(.36, -.33, 2.2, 2) if 0 else steak(.33, -.62, 2.0, 2)
def wine(x, y):
    a_ = set(bpy.data.objects)
    w = mat("wine", (120, 4, 28), .2, coat=.4, emit=.10); lathe("wine", smoothprof([(0, .096), (.024, .101), (.040, .126), (.0430, .152), (.040, .156), (0, .156)], 5), w, (x, y, T0), 32, group="wg%.1f" % x); lathe("wg", smoothprof([(.012, .092), (.030, .108), (.041, .14), (.040, .175), (.034, .205)], 5), glass((240, 240, 250), .20, .02), (x, y, T0), 36, group="wg%.1f" % x, ol=.5)
    lathe('wst', smoothprof([(0, 0), (.036, .001), (.034, .005), (.008, .010), (.0055, .03), (.0055, .084), (.014, .095)], 4), mat('stemg', (214, 210, 214), .1, coat=1.), (x, y, T0), 24, group='wst%.1f' % x, ol=.35)
    for o in set(bpy.data.objects) - a_: o.matrix_world = Matrix.Translation((x, y, T0)) @ Matrix.Scale(1.22, 4) @ Matrix.Translation((-x, -y, -T0))
wine(-.50, -.22); wine(.50, -.30)
_v = set(bpy.data.objects)
vx, vy = -.68, -.26; lathe("vase", smoothprof([(0, 0), (.030, .001), (.034, .03), (.026, .07), (.013, .11), (.012, .135), (.018, .15)], 5), mat("vs", (196, 222, 236), .05, alpha=.62, coat=1., spec=1.), (vx, vy, T0), 32, group="vase"); gr = mat("stem", (60, 112, 52), .6); tube("stem", [(vx, vy, T0 + .03), (vx + .004, vy, T0 + .16), (vx - .008, vy, T0 + .262)], .0038, gr, group="stem", ol=.6); rs = [mat("rose", (224, 22, 48), .5, sheen=.4, emit=.22), mat("rose2", (176, 10, 36), .5, sheen=.4, emit=.12)]
for i in range(22):
    a = i * 2.4; q = i / 21; rr = .007 + .031 * q; zc = T0 + .292 + .010 * (1 - q); surf("pt", lambda u, v: (vx - .008 + (rr * (.55 + .5 * v ** 1.5) + (.006 * v ** 4 * q)) * math.cos(a + (u - .5) * 2.1), vy + (rr * (.55 + .5 * v ** 1.5) + .006 * v ** 4 * q) * math.sin(a + (u - .5) * 2.1), zc - .026 + (.044 - .014 * q) * v * (1 - .35 * (2 * u - 1) ** 2)), 10, 8, rs[i % 2], group="rose%d" % (i % 3), ol=.5)
for s, z in ((1, .19), (-1, .225)): surf("lf", lambda u, v: (vx + s * (.006 + .058 * u), vy - .01 * math.sin(u * 3), T0 + z + .024 * u - .012 * u * u + (v - .5) * .032 * math.sin(math.pi * u) ** .7), 12, 6, gr, group="leaf%d" % s, ol=.6)
for o in set(bpy.data.objects) - _v: o.matrix_world = Matrix.Translation((vx, vy, T0)) @ Matrix.Scale(1.25, 4) @ Matrix.Translation((-vx, -vy, -T0))
cx, cz = at(164, 180, -.40); cx = .60; cy = -.44; lathe("stick", smoothprof([(0, 0), (.045, .001), (.043, .008), (.014, .014), (.010, .03), (.016, .042), (.009, .055), (.021, .070), (.022, .078), (0, .079)], 4), gold, (cx, cy, T0), 30, group="stick"); lathe("cand", smoothprof([(0, .07), (.0115, .072), (.011, .205), (.009, .211), (0, .208)], 4), mat("wax", (252, 240, 214), .5, sub=.4, emit=.5), (cx, cy, T0), 24, group="cand"); lathe("drip", smoothprof([(.0, .165), (.004, .17), (.003, .205), (0, .207)], 3), mat("wax2", (255, 244, 220), .5, emit=.5), (cx - .0105, cy - .004, T0), 8, group="cand", ol=0.); lathe("flame", smoothprof([(0, .212), (.0085, .222), (.0095, .234), (.005, .254), (0, .274)], 5), mat("flame", (255, 214, 110), .5, emit=16.), (cx, cy, T0), 20, ol=0.)
lamp((cx, cy, T0 + .30), 3.6, (255, 190, 120), .03); print("FLAME", [90 + cx * S * 2.4 / (2.4 + cy), 114 + (CAM["h"] - T0 - .24) * S * 2.4 / (2.4 + cy)])
area((-.7, -1.7, 2.6), (0, 0, .9), (1.4, 1.), 46, (255, 236, 218)); area((.2, .75, 2.3), (0, 0, 1.2), (.5, .3), 3, (200, 200, 255))
june("dinner", 30, 55, rows=(0, 118)); render("dinner")
