from props import *
reset(3); T0 = .75; camera(112, 163 + 67, 2.4); world((120, 90, 140), (250, 190, 150), (110, 90, 90), .30)
red = mat("vinyl", (196, 36, 44), .28, coat=.5, var=(3, .1)); wh = mat("pipe", (246, 238, 224), .4); X = chrome(); mint = mat("wall", (170, 214, 194), .7, var=(2, .05)); lam = mat("top", (238, 226, 200), .22, coat=.7)
# laminate top with little boomerangs
N = 1024; tx = np.ones((N, N, 3)) * np.array([238, 226, 200]); R = np.random.RandomState(4); yy, xx = np.mgrid[0:N, 0:N]
for i in range(150):
    cx, cy, a = R.randint(20, N - 20), R.randint(20, N - 20), R.uniform(0, 6.28); c = [(126, 196, 186), (232, 150, 140), (204, 184, 146)][i % 3]; u = (xx - cx) * math.cos(a) + (yy - cy) * math.sin(a); v = -(xx - cx) * math.sin(a) + (yy - cy) * math.cos(a); m = (np.abs(v - .035 * u * u + 6) < 3.4 - np.abs(u) * .12) & (np.abs(u) < 20); tx[m] = c
lam = mat("top", (238, 226, 200), .2, coat=.8, img=tx, coords="UV"); surf("table", lambda u, v: (-1.6 + 3.2 * u, -1.22 + 1.18 * v, T0), 2, 2, lam, smooth=False, ol=.8); box("tbl", (0, -.63, T0 - .024), (3.2, 1.195, .044), X, .012, 3, group="table2"); 
for z in (-.012, -.024, -.036): box("rib", (0, -1.23, T0 + z), (3.2, .012, .005), X, .002, group="table2", ol=0.)
box("apr", (0, -1.12, T0 - .4), (3.2, .02, .7), mat("under", (170, 50, 58), .6), 0, group="under", ol=.3)
# booth: rolled upholstery
bw = .118
for i in range(-9, 10):
    x = i * bw; surf("roll%d" % i, lambda u, v: (x + (u - .5) * bw, .36 - .055 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2)) - .02 * math.sin(v * math.pi), .45 + v * .70), 14, 12, red, group="booth%d" % (i % 2), ol=.65)
tube("piping", [(-1.4, .335, 1.155), (1.4, .335, 1.155)], .020, wh, group="piping"); tube("cap", [(-1.4, .40, 1.185), (1.4, .40, 1.185)], .058, red, n=20, group="cap", ol=.6); box("bb", (0, .43, .8), (2.8, .07, .76), red, .02, group="cap")
# wall, window
Y = .95; box("wl", (0, Y, .5), (2.5, .1, 1.24), mint, 0, group="wall", ol=0.); box("wt", (0, Y, 2.93), (2.5, .1, .6), mint, 0, group="wall", ol=0.); 
for s in (-1, 1): box("ws", (s * 1.70, Y, 1.8), (.9, .1, 2.9), mint, 0, group="wall", ol=0.)
fr = mat("frame", (236, 238, 236), .25, coat=.5)
for a, b in (((0, Y - .06, 1.10), (2.60, .13, .07)), ((0, Y - .05, 2.62), (2.52, .10, .07)), ((-1.235, Y - .05, 1.85), (.07, .10, 1.55)), ((1.235, Y - .05, 1.85), (.07, .10, 1.55)), ((-.56, Y - .04, 1.85), (.045, .08, 1.55))): box("fr", a, b, fr, .014, group="frame", ol=.8)
g = mesh("pane", [(-1.2, Y, 1.1), (1.2, Y, 1.1), (1.2, Y, 2.62), (-1.2, Y, 2.62)], [(0, 1, 2, 3)], glass((250, 220, 210), .05, .02), False, 0., group="pane"); g.visible_shadow = False
# ruffled cafe curtain across the top
cu = mat("cafe", (250, 240, 226), .8, sheen=.3); surf("cafe", lambda u, v: (-1.24 + 2.48 * u, Y - .10 + .016 * math.sin(u * 150) * (.4 + v), 2.60 - v * (.125 + .012 * math.sin(u * 150 + 1))), 400, 10, cu, ol=.6)
# the street outside at sundown
rd = mat("road", (70, 60, 84), .35, var=(1.2, .2)); mesh("st", [(-40, 1.4, 0), (40, 1.4, 0), (40, 60, 0), (-40, 60, 0)], [(0, 1, 2, 3)], rd, False, 0.); box("sw", (0, 15.6, .08), (60, 2.2, .16), mat("sw", (128, 106, 124), .9), .02, ol=0.); r = random.Random(4); x = -17; LT = mat("lit", (255, 208, 124), 1., emit=2.4); LT2 = mat("lit2", (255, 170, 110), 1., emit=1.4); DK = mat("dk", (52, 46, 76), .2)
for i, (w, h, c) in enumerate(((4.4, 4.0, (134, 90, 120)), (3.6, 5.2, (112, 80, 122)), (4.6, 3.6, (156, 100, 116)), (3.4, 4.9, (120, 84, 128)), (4.8, 3.9, (146, 98, 124)), (4, 5, (110, 80, 120)), (4.4, 3.4, (150, 96, 120)), (4.2, 4.6, (120, 82, 126)))):
    m = mat("bd", c, .9, var=(5, .1), emit=.16); cx = x + w / 2; box("bd", (cx, 27.5, h / 2), (w - .05, 5, h), m, .03, group="bd%d" % i, ol=.5); box("cor", (cx, 24.9, h - .1), (w + .12, .35, .24), mat("co", tuple(int(v * 1.2) for v in c), .8), .03, group="bd%d" % i, ol=.4); aw = [(196, 70, 74), (92, 140, 134), (226, 188, 120)][i % 3]
    box("shop", (cx, 24.95, 1.35), (w * .78, .1, 1.5), LT if i % 2 == 0 else LT2, .02, group="shop", ol=.4); [box("mm", (cx + (j - 1.5) * w * .26, 24.88, 1.35), (.07, .06, 1.5), m, 0, group="shop", ol=0.) for j in range(4)]; mesh("awn", [(cx - w * .43, 24.9, 2.75), (cx + w * .43, 24.9, 2.75), (cx + w * .45, 23.9, 2.2), (cx - w * .45, 23.9, 2.2), (cx + w * .45, 23.9, 2.0), (cx - w * .45, 23.9, 2.0)], [(3, 2, 1, 0), (5, 4, 2, 3)], mat("aw", aw, .8), False, group="awn", ol=.4)
    if h > 4.5: [box("uw", (cx + (j - .5) * w * .45, 24.95, 3.75), (.75, .1, .95), r.choice([LT, DK, DK]), .02, group="uw", ol=.4) for j in range(2)]
    x += w
for x in (-7.2, 2.2, 8.5): lathe("lp", [(.09, 0), (.05, .5), (.04, 4.6)], mat("lpm", (44, 38, 60), .5), (x, 14.9, 0), 10, group="lamp%d" % x, ol=.4); ball("lpg", (x, 14.9, 4.75), .24, mat("lpg", (255, 226, 160), .5, emit=5.), 10, group="lampg", ol=0.)
# the neon sign on its pole: board only, the tubes are drawn letter by letter afterwards
sx, sz = at(124, 54, 6.5); q = 8.9 / 2.4 / S; bd = mat("board", (56, 32, 62), .35, coat=.6); pk = mat("neon", (255, 96, 150), .5, emit=6.); box("sign", (sx, 6.5, sz), (48 * q, .22, 17 * q), bd, .06, 4, group="sign"); w, h = 45.4 * q / 2, 14.4 * q / 2
tube("neo", [(sx - w, 6.36, sz - h), (sx - w, 6.36, sz + h), (sx + w, 6.36, sz + h), (sx + w, 6.36, sz - h)], .010, mat("n2", (255, 210, 120), .5, emit=5.), True, ol=0.) if 0 else None
for a, b in (((sx - w, sz - h), (sx + w, sz - h)), ((sx - w, sz + h), (sx + w, sz + h)), ((sx - w, sz - h), (sx - w, sz + h)), ((sx + w, sz - h), (sx + w, sz + h))): tube("neo", [(a[0], 6.36, a[1]), (b[0], 6.36, b[1])], .017, mat("n2", (255, 196, 110), .5, emit=4.), group="neo", ol=0.)
for dx in (-.5, .5): tube("pole", [(sx + dx, 6.6, 0), (sx + dx, 6.6, sz)], .055, mat("pl", (60, 52, 76), .4, .6), group="pole", ol=.7)
lamp((sx, 6.0, sz - .1), 30, (255, 100, 150), .3, False)
# supper
bx, by = -.285, -.40; plate(bx, by, T0, .165, rim=mat("rm", (200, 50, 56), .2)); burger(bx + .035, by + .01, T0 + .020, 1.30); fries(bx - .085, by - .03, T0 + .02, 34, .055, 1.05); leaves("prs", [((bx + .10, by - .095, T0 + .03), .016)], [mat("pr", (84, 146, 58), .7)], 60, .008); 
q = lathe("pick", smoothprof([(0, 0), (.019, .004), (.022, .010), (.019, .016), (0, .02)], 3), mat("pkl", (120, 150, 60), .2, coat=.8), (bx - .01, by - .105, T0 + .02), 20, group="pickle", ol=.5)
soda(.41, -.38, T0, (244, 160, 178), .235, .056, ((-.045, .0, .11), (.05, .0, .12)), group="malt"); _b = set(bpy.data.objects); coffee(.17, -.70, T0, 1.1); [setattr(o, 'matrix_world', Matrix.Translation((.17, -.70, T0)) @ Matrix.Scale(1.45, 4) @ Matrix.Translation((-.17, .70, -T0))) for o in set(bpy.data.objects) - _b]
# end of the table: sauce bottles, napkins, salt and pepper
for x, c in ((.70, (206, 40, 40)), (.785, (246, 190, 44))): lathe("sq%.2f" % x, smoothprof([(0, 0), (.030, .001), (.032, .012), (.032, .125), (.026, .14), (.012, .148), (.008, .185), (.004, .20), (0, .201)], 4), mat("sq", c, .3, coat=.4), (x, -.22, T0), 28, group="sq%.2f" % x, ol=.8)
box("nap", (.60, -.13, T0 + .075), (.115, .085, .15), X, .018, 4, group="nap"); box("napp", (.60, -.176, T0 + .08), (.075, .006, .105), wh, .004, group="napp", ol=.5)
for x, c in ((-.60, (250, 250, 250)), (-.67, (70, 60, 60))): lathe("sk%.2f" % x, smoothprof([(0, 0), (.021, .001), (.019, .055), (0, .056)], 3), glass((240, 246, 250), .4), (x, -.17, T0), 20, group="sk%.2f" % x, ol=.7); lathe("skf", [(0, .002), (.017, .003), (.016, .036), (0, .037)], mat("sf", c, .8), (x, -.17, T0), 16, group="sk%.2f" % x); lathe("skc", smoothprof([(.020, .054), (.021, .066), (.012, .078), (0, .079)], 3), X, (x, -.17, T0), 20, group="sk%.2f" % x)
# her fork rests on the rim of her plate, its handle toward her; GONE=1: it's in her hand
if not GONE: tube("fork", [(bx + .105, by - .05, T0 + .050), (bx + .135, by + .04, T0 + .048), (bx + .185, by + .20, T0 + .075)], [.013, .006, .008], X, group="fork", ol=.7)
area((-.6, -1.6, 2.7), (0, 0, .9), (1.6, .8), 44, (255, 240, 222)); area((.9, -.5, 2.6), (.1, .1, .9), (.7, .7), 16, (255, 236, 214)); area((0, .85, 1.7), (0, -.4, .8), (2.2, .8), 16, (255, 150, 130)); sun((-.2, -.9, -.45), .5, (255, 170, 140), 8).visible_glossy = False
june("diner", 30, 58, rows=(0, 118)); render("diner")
