from props import *
from s_drive import car
reset(21); camera(122, 172, 1.7); GZ = -.98; world((40, 46, 110), (96, 80, 140), (40, 36, 60), .55); X = chrome()   # z = 0 is the top of the front seat; the ground is GZ
gr = mat("gravel", (78, 74, 96), .9, var=(1.2, .25), bump=(30, .6, .02)); mesh("lot", [(-90, 1, GZ), (90, 1, GZ), (90, 140, GZ), (-90, 140, GZ)], [(0, 1, 2, 3)], gr, False, 0.)
# the screen, on a timber frame
sys.path.insert(0, "."); from make import movie; sy = 36.; x0, z1 = at(14, 45, sy); x1, z0 = at(101, 101, sy); scr = mat("screen", (255, 255, 255), 1., img=(movie(8) * 255), coords="UV", emit=1.25); mesh("screen", [(x0, sy, z0), (x1, sy, z0), (x1, sy, z1), (x0, sy, z1)], [(0, 1, 2, 3)], scr, False, .6, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); fm = mat("frm", (54, 52, 82), .8, var=(.6, .2)); cxs = (x0 + x1) / 2
box("sfr", (cxs, sy + .5, (z0 + z1) / 2), (x1 - x0 + 1.5, .8, z1 - z0 + 1.5), fm, .1, group="sfr", ol=.8)
for i in range(5): x = x0 + 1 + (x1 - x0 - 2) * i / 4; tube("leg", [(x, sy + .6, GZ), (x, sy + .6, z0)], .28, fm, group="sleg", ol=.5)
for i in range(4): a, b = x0 + 1 + (x1 - x0 - 2) * i / 4, x0 + 1 + (x1 - x0 - 2) * (i + 1) / 4; tube("br", [(a, sy + .5, GZ), (b, sy + .5, z0)], .12, fm, group="sleg", ol=.3)
box("fence", (0, 50, GZ + 1.1), (160, .3, 2.2), mat("fnc", (44, 42, 72), .9), 0, ol=.4); tl = [mat("tl", (40, 56, 72), .9), mat("tl2", (52, 68, 82), .9)]; r = random.Random(5)
leaves("trees", [((x, 60 + r.uniform(-3, 3), GZ + r.uniform(1.5, 4.5)), r.uniform(2.6, 4.2)) for x in np.arange(-62, 62, 3.4)], tl, 9000, .55)
# other cars, nosed up to their speaker posts
cs = [((150, 44, 54), (232, 224, 214)), ((70, 96, 150), (220, 224, 232)), ((196, 178, 130), (240, 232, 214)), ((96, 130, 120), (230, 232, 224)), ((120, 84, 140), (230, 224, 232)), ((60, 60, 76), (200, 200, 210))]
for i, (x, y) in enumerate(((-3.5, 9.6), (3.1, 9.4), (6.6, 14.5), (-7.4, 15), (-.4, 17.5), (3.5, 18.5))): parent(car(*cs[i], seat=(150, 60, 70), lights=1), (x, y, GZ), math.pi / 2 + r.uniform(-.05, .05))
def speaker(x, y, z, s=1., post=True, rot=0.):
    g = "spk%.1f%.1f" % (x, y); m = mat("cast", (150, 154, 170), .45, .6)
    with Track() as T:
        box(g, (0, 0, 0), (.13, .075, .19), m, .024, 4, group=g, ol=.9); 
        for i in range(5): box("sl", (0, -.040, .055 - i * .022), (.086, .008, .010), mat("slot", (26, 26, 36), .8), .002, group="slt", ol=0.)
        k = lathe("kn", smoothprof([(.016, 0), (.016, .012), (0, .014)], 3), X, n=14, group="kn", ol=.5); k.matrix_world = Matrix.Translation((0, -.038, -.068)) @ Matrix.Rotation(math.pi / 2, 4, "X"); tube("hk", [(-.03, .035, .08), (-.03, .07, .12), (0, .10, .10), (0, .11, .02)], .008, m, group=g)
        tube("cbl", [(.02, .02, -.09), (.04, .05, -.22), (.12, .10, -.34), (.30, .14, -.42)], .008, mat("rb", (24, 22, 28), .6), group="cbl", ol=.2)
    parent(T.objs, (x, y, z), rot, s)
for x in (-6.0, -.7, 5.0): tube("pst", [(x, 11.5, GZ), (x, 11.5, GZ + 1.15)], .045, mat("pst", (170, 172, 190), .5, .5), group="pst", ol=.7); box("ph", (x, 11.45, GZ + 1.15), (.34, .12, .2), mat("pst2", (150, 154, 170), .5, .5), .03, group="pst", ol=.7)
# our own car: hood, dash, windscreen, wheel
paint = mat("paint", (58, 168, 172), .22, coat=1.); iv = mat("ivory", (238, 230, 212), .3, coat=.6); red = mat("seat", (200, 48, 56), .36, coat=.4); dk = mat("dk", (30, 28, 38), .7)
surf("hood", lambda u, v: ((u - .5) * 1.72, 1.32 + 1.5 * v, -.115 - .05 * (2 * u - 1) ** 2 - .10 * v ** 2 + .035 * math.exp(-((abs(2 * u - 1) - .88) / .10) ** 2)), 60, 24, paint, ol=.7); tube("orn", [(0, 1.7, -.10), (0, 2.2, -.10), (0, 2.6, -.12)], [.006, .016, .006], X, group="orn", ol=.5)
surf("dash", lambda u, v: ((u - .5) * 1.74, .80 + .30 * v - .03 * math.cos((u - .5) * 3), -.10 - .045 * (1 - math.sin(min(1, v * 1.6) * 1.57)) - .16 * max(0, .16 - v) * 6), 50, 20, paint, ol=.7); box("dface", (0, .80, -.32), (1.72, .05, .26), iv, .03, group="dface", ol=.6); box("radio", (.0, .765, -.27), (.26, .03, .09), X, .012, group="radio", ol=.7); box("dial", (0, .745, -.262), (.18, .01, .035), mat("dial", (255, 214, 130), .4, emit=2.5), .004, group="radio", ol=0.)
q = lathe("spd", smoothprof([(0, 0), (.085, 0), (.09, .02), (.085, .03), (0, .032)], 3), X, n=30, group="spd"); q.matrix_world = Matrix.Translation((-.47, .78, -.24)) @ Matrix.Rotation(math.pi / 2, 4, "X")
W3 = lambda px, py, pz: (Matrix.Translation((-.47, .44, -.09)) @ Matrix.Rotation(1.08, 4, "X")) @ Vector((px, py, pz)); RR = .205
tube("sw", [tuple(W3(RR * math.cos(t), RR * math.sin(t), 0)) for t in np.linspace(0, 6.283, 33)[:-1]], .0145, iv, True, group="sw", ol=.9)
for a in (.12, math.pi - .12, -math.pi / 2): tube("sws", [tuple(W3(RR * math.cos(a), RR * math.sin(a), 0)), tuple(W3(.03 * math.cos(a), .03 * math.sin(a), -.03))], .010, X, group="sw", ol=.6)
q = lathe("hub", smoothprof([(.05, -.03), (.046, -.012), (.02, 0), (0, .002)], 4), X, n=24, group="sw", ol=.7); q.matrix_world = Matrix.Translation(W3(0, 0, 0)) @ Matrix.Rotation(1.08, 4, "X"); tube("col", [tuple(W3(0, 0, -.03)), (-.47, .80, -.27)], .028, paint, group="col", ol=.6)
base = [(-.86, .92, -.085), (-.80, 1.10, -.07), (-.4, 1.22, -.06), (0, 1.25, -.055), (.4, 1.22, -.06), (.80, 1.10, -.07), (.86, .92, -.085)]; head = [(-.79, .80, .30), (-.73, .93, .345), (-.37, 1.02, .365), (0, 1.04, .37), (.37, 1.02, .365), (.73, .93, .345), (.79, .80, .30)]
fx = mat("fx", (206, 212, 228), .3, .45, emit=.10); tube("ws", head, .017, fx, group="ws", ol=.9); tube("ws", base, .014, X, group="ws", ol=.6)
for k in (0, -1): tube("ws", [base[k], head[k]], .017, fx, group="ws", ol=.9)
tube("rvm", [(0, 1.02, .355), (0, .96, .30)], .008, X, group="rvm"); box("rv", (0, .94, .275), (.24, .03, .065), X, .02, 4, group="rvm", ol=.9)
for s in (-1, 1):       # door tops
    surf("door%d" % s, lambda u, v: (s * (.90 + .10 * math.sin(v * 1.57) - .06 * (1 - v) ** 3), -1.2 + 2.15 * u, -.07 - .07 * (1 - math.sin(min(1, v * 1.4) * 1.57)) - .30 * max(0, v - .7) - (.6 * (.12 - v) * 6 if v < .12 else 0)), 40, 26, paint, group="door%d" % s, ol=.7); tube("dch", [(s * .905, -1.2, -.075), (s * .905, .92, -.075)], .010, X, group="door%d" % s, ol=.3)
speaker(.885, -.02, .025, 1.05, rot=-.35)
# front seat seen from behind: rolls and piping
wv = mat("vin2", (232, 222, 206), .42, coat=.35, var=(3, .06)); 
surf("sback", lambda u, v: ((u - .5) * 1.70, -.16 - .19 * math.sin(min(1, v * 2.4) * 1.57) - (.050 * abs(math.sin(u * math.pi * 13)) ** .55 * min(1, max(0, v - .22) * 8)), (0 - .085 * (1 - math.cos(min(1, v * 2.4) * 1.57))) - max(0, v - .4167) * 1.35), 420, 40, wv, ol=.7); surf("stop", lambda u, v: ((u - .5) * 1.70, -.16 + .11 * v, -.02 * v ** 2 * 3), 40, 8, red, group="stop", ol=.6)
tube("pip", [(-.85, -.392, -.115), (.85, -.392, -.115)], .013, red, group="pip", ol=.8); tube("pip2", [(-.85, -.175, .004), (.85, -.175, .004)], .009, red, group="pip2", ol=.4)
# plaid blanket thrown over the seat
pl = tex_plaid((176, 34, 44), [(.06, .20, (26, 62, 58)), (.14, .03, (240, 204, 90)), (.44, .10, (34, 40, 78)), (.485, .018, (246, 236, 220)), (.72, .16, (130, 20, 32)), (.79, .03, (240, 204, 90))], 256); pm = mat("plaid", (176, 34, 44), .95, sheen=.5, img=pl, coords="UV", imscale=(2.6, 2.6, 1), bump=(90, .2, .004))
def blk(u, v):
    x = -.74 + .50 * u + .02 * math.sin(v * 5); s = v; w = min(1, max(0, s - .22) * 3); fold = .020 * math.sin(u * 15 + 1.5 * math.sin(v * 3)) * (.3 + w) + .009 * math.sin(u * 37 + v * 3) * w
    if s < .2: y, z = -.05 - .11 * s / .2, .022
    elif s < .42: t = (s - .2) / .22 * 1.57; y, z = -.16 - .215 * math.sin(t), .022 - .107 * (1 - math.cos(t))
    else: y, z = -.375 - .02 * w, -.085 - (s - .42) * .72 * (1 + .05 * math.sin(u * 6))
    return x + .03 * (s - .4) * (u - .5), y - fold - .012 - .055 * min(1, max(0, s - .16) * 7), z + .010 * fbm(u * 4, v * 4) * (1 - w) + .012
surf("blanket", blk, 120, 100, pm, ol=.9); V = []
for i in range(90): p = np.array(blk(i / 89, 1.)); V.append([p, p + (.004, 0, 0), p + (.003, -.004, -.045), p + (-.001, -.004, -.045)])
quads("fr", np.array(V), mat("frn", (230, 190, 96), .9), 0.)
# popcorn on the seat beside her, its top showing over the seat back
px, py = .53, .10; n = 48; stc = [mat("pcr", (214, 36, 44), .5), mat("pcw", (252, 246, 236), .5)]
def bx_(u, v): t = u * 6.283; k = 1 + .22 * v; c, s = math.cos(t), math.sin(t); return px + .100 * k * math.copysign(abs(c) ** .5, c), py + .070 * k * math.copysign(abs(s) ** .5, s), -.16 + .33 * v + (.010 * abs(math.sin(u * 6.283 * 8)) if v > .98 else 0)
o = surf("pbox", bx_, 96, 12, stc, True, ol=.8); 
for p in o.data.polygons: p.material_index = int(((p.index // 11) / 96 * 20)) % 2
pc = [mat("pop", (255, 248, 226), .7, sub=.1), mat("pop2", (255, 232, 170), .7)]; r = random.Random(4)
for i in range(90): a = r.uniform(0, 6.283); q = r.uniform(0, 1) ** .55; ball("pop%d" % (i % 5), (px + .112 * q * math.cos(a), py + .078 * q * math.sin(a), .172 + .062 * (1 - q * q) + r.uniform(-.008, .010)), r.uniform(.020, .027), r.choice(pc), 8, .75, 3.2, i, group="pop%d" % (i % 5), ol=.45)
area((-1.2, 7, 2.4), (0, 0, .2), (3.4, 2), 210, (176, 196, 255)); area((1.7, -1.5, 1.3), (.1, -.1, -.1), (.9, .9), 34, (255, 222, 196)); sun((.3, .5, -.8), .30, (150, 160, 240), 8); lamp((0, .66, -.24), .25, (255, 200, 120))
for x in (-9, 7): lamp((x, 16, 5), 400, (150, 160, 230), .5)
june("drivein", 40, 62, rows=(0, 112)); render("drivein")
