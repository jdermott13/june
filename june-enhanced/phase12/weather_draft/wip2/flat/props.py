"""things that turn up on tables and streets"""
from kit import *
def tex_checker(a, b, n=2, px=32, line=None):
    im = np.zeros((n * px, n * px, 3), float)
    for i in range(n):
        for j in range(n): im[i * px:(i + 1) * px, j * px:(j + 1) * px] = a if (i + j) % 2 else b
    if line: im[::px] = line; im[:, ::px] = line
    return im
def tex_plaid(base, sett, n=256, weave=False):
    """woven cloth: sett = [(start, width, colour)...] in 0..1, the same for both ways"""
    r = np.tile(np.array(base, float), (n, 1))
    for s, w, c in sett: r[int(s * n):int((s + w) * n)] = c
    y, x = np.mgrid[0:n, 0:n]; tw = (((x + y) // 4) % 2)[..., None] if weave else .5; a, b = np.broadcast_to(r[None], (n, n, 3)), np.broadcast_to(r[:, None], (n, n, 3)); return (a + b) / 2 
def cloth(name, c, s, rot, fn, m, n=90, **k):
    """a sheet of cloth following a height field fn(x, y) -> z (local), with a little thickness"""
    def p(u, v):
        x, y = (u - .5) * s[0], (v - .5) * s[1]; X, Y = x * math.cos(rot) - y * math.sin(rot), x * math.sin(rot) + y * math.cos(rot); return c[0] + X, c[1] + Y, c[2] + fn(x, y)
    o = surf(name, p, n, n, m, **k); q = o.modifiers.new("t", "SOLIDIFY"); q.thickness = .008; q.offset = 1; return o
GONE = int(os.environ.get("GONE", "0"))          # how many of the bites (or 1 = the fork or spoon) June has in her hand: left out of the picture
def gone(objs):
    for o in objs: bpy.data.objects.remove(o)
def plate(x, y, z, r=.13, m=None, rim=None, group="plate"):
    m = m or mat("china", (250, 247, 240), .18, coat=.6); lathe(group, smoothprof([(0, .006), (r * .60, .006), (r * .72, .012), (r * .96, .026), (r, .029), (r * .97, .022), (r * .6, .0), (0, 0)], 4), m, (x, y, z), 48, group=group)
    if rim: lathe(group, [(r * .90, .0245), (r * .985, .0300)], rim, (x, y, z + .001), 48, group=group + 'rim', ol=.5)
def glassware(name, prof, at_, wall=.93, group=None, m=None): return lathe(name, smoothprof(prof, 5), m or glass((226, 240, 246), .20, .03), at_, 40, group=group or name)
def cream(x, y, z, r, m, group="cream"):
    """piped whipped cream: a rising swirl"""
    pts = []; rr = []
    for i in range(46): t = i / 45; a = t * 2 * math.pi * 3.1; q = r * (1 - t) ** .8 * .62; pts.append((x + q * math.cos(a), y + q * math.sin(a), z + r * 1.25 * t)); rr.append(r * (.42 - .30 * t))
    tube(group, pts, rr, m, n=12, group=group, ol=.7); ball(group, (x, y, z), (r * .95, r * .95, r * .4), m, 14, .15, 5, group=group, ol=.7)
def cherry(x, y, z, r=.017):
    ball("cherry", (x, y, z), r, mat("cherry", (206, 20, 38), .08, coat=1.), 14, group="cherry", ol=.7); tube("cherry", [(x, y, z + r * .8), (x + r * .5, y, z + r * 2.2), (x + r * 1.6, y, z + r * 3.2)], r * .10, mat("stalk", (110, 60, 40), .6), group="cherry", ol=.0)
def straw(a, b, c1=(226, 60, 66), r=.0065):
    w = tex_checker((250, 248, 244), c1, 2, 16); a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; s = np.cross(d, (0, 1, .1)); s /= np.linalg.norm(s); t = np.cross(d, s)
    n = 60; k = 12; V = []; UV = []; F = grid(n, k, False, True)
    for i in range(n):
        for j in range(k): q = 2 * math.pi * j / k; V.append(a + d * L * i / (n - 1) + (s * math.cos(q) + t * math.sin(q)) * r); UV.append((0, 0))
    o = mesh("straw", V, F, [mat("s1", (250, 246, 240), .4), mat("s2", c1, .4)], group="straw", ol=.5)
    for p in o.data.polygons: i = p.index // k; j = p.index % k; p.material_index = 1 if ((i * 1.1 + j) // 4) % 2 < 1 else 0
def soda(x, y, z, liquid, h=.26, r=.052, straws=((-.05, .01, .15), (.05, .0, .16)), straw_c=(226, 60, 66), group="soda"):
    lathe(group, smoothprof([(0, .045), (r * .55, .05), (r * .66, .10), (r * .80, h * .7), (r * .95, h * .97), (0, h * .98)], 5), mat("drink", liquid, .25, coat=.6, var=(14, .12)), (x, y, z), 36, group=group)
    lathe(group, smoothprof([(r * .62, .055), (r * .74, .11), (r * .88, h * .7), (r * 1.06, h), (r * 1.09, h + .004)], 5), glass((236, 246, 250), .26, .02), (x, y, z), 40, group=group)
    lathe(group, smoothprof([(0, 0), (r * .74, .002), (r * .76, .012), (r * .30, .024), (r * .28, .036), (r * .58, .05), (0, .052)], 4), mat("foot", (214, 226, 232), .1, coat=1.), (x, y, z), 32, group=group + "f", ol=.6)
    cream(x, y, z + h, r * 1.05, mat("cr", (255, 250, 240), .55, sub=.2)); cherry(x, y, z + h + r * 1.45, r * .32)
    for dx, dy, up in straws: straw((x + dx * .25, y + dy, z + h * .9), (x + dx, y + dy, z + h + up), straw_c, r * .11)
def coffee(x, y, z, sc=1.):
    c = mat("cup", (250, 247, 240), .18, coat=.6); plate(x, y, z, .075 * sc, c, group="cup"); lathe("cup", smoothprof([(0, .01), (.022, .01), (.027, .014), (.036, .035), (.043, .066), (.046, .070), (.041, .066), (.034, .035)], 4), c, (x, y, z), 36, group="cup")
    lathe("cof", [(0, .0655), (.0425, .0655)], mat("cof", (52, 26, 16), .5), (x, y, z), 30, group="cof", ol=0.); tube("cup", [(x + .043, y, z + .055), (x + .072, y, z + .055), (x + .070, y, z + .03), (x + .037, y, z + .024)], .0055, c, group="cup"); tube("spoon", [(x - .075, y - .03, z + .02), (x - .02, y - .05, z + .022), (x + .02, y - .058, z + .024)], [.004, .003, .008], chrome(), group="spoon", ol=.3)
def burger(x, y, z, s=1.):
    bun = mat("bun", (196, 122, 58), .35, var=(9, .2), c2=(222, 154, 82), coat=.25); inn = mat("bunin", (244, 214, 158), .8); pt = mat("patty", (92, 50, 32), .55, var=(30, .35), bump=(45, 1., .006)); ch = mat("chs", (250, 184, 48), .35); le = mat("let", (118, 176, 62), .5, var=(20, .25)); to = mat("tom", (214, 52, 40), .2, coat=.6); se = mat("ses", (252, 236, 196), .5); r = .062 * s
    lathe("bun", smoothprof([(0, 0), (r * .85, .001), (r * .98, .012 * s), (r * .96, .020 * s), (0, .021 * s)], 4), bun, (x, y, z), 40, group="bun")
    surf("let", lambda u, v: ((x + math.cos(u * 6.283) * r * (.7 + .46 * v)), (y + math.sin(u * 6.283) * r * (.7 + .46 * v)), z + s * (.024 + v * (.005 * math.sin(u * 6.283 * 11) + .004 * math.sin(u * 6.283 * 17) - .003))), 160, 6, le, True, ol=.4, group="let")
    lathe("patty", smoothprof([(0, .026 * s), (r * .95, .027 * s), (r * 1.05, .036 * s), (r * .97, .045 * s), (0, .046 * s)], 4), pt, (x, y, z), 40, group="patty", ol=.5)
    def chs(u, v): a, b = (u - .5) * 2, (v - .5) * 2; X, Y = (a - b) * .72 * r * 1.12, (a + b) * .72 * r * 1.12; q = max(0, math.hypot(X, Y) / r - .96); return x + X * (1 - .25 * q), y + Y * (1 - .25 * q), z + s * (.0475 - .085 * q)
    surf("chs", chs, 26, 26, ch, ol=.3, group="chs"); lathe("tom", smoothprof([(0, .049 * s), (r * .93, .049 * s), (r * .97, .053 * s), (r * .93, .057 * s), (0, .058 * s)], 3), to, (x, y, z), 36, group="tom", ol=.4)
    lathe("bun2", smoothprof([(0, .058 * s), (r * .9, .058 * s), (r * 1.03, .066 * s), (r * 1.0, .080 * s), (r * .78, .100 * s), (r * .42, .111 * s), (0, .114 * s)], 5), bun, (x, y, z), 44, group="bun2"); R = random.Random(3)
    for i in range(46): a, q = R.uniform(0, 6.28), R.uniform(0, .86) ** .7; X, Y = math.cos(a) * q * r, math.sin(a) * q * r; h = np.interp(q, [0, .42, .78, 1], [.114, .111, .100, .080]) * s; ball("ses", (x + X, y + Y, z + h), (.0036 * s, .0022 * s, .0018 * s), se, 5, group="bun2", ol=0.)
def fries(x, y, z, n=30, sp=.05, s=1., seed=2):
    R = random.Random(seed); m = [mat("fr%d" % i, c, .5) for i, c in enumerate([(244, 196, 92), (232, 174, 70), (250, 212, 118)])]
    for i in range(n): a = R.uniform(0, 6.28); q = R.uniform(0, 1) ** .6 * sp; h = (1 - q / sp) * .032 * s; box("fr", (x + math.cos(a) * q, y + math.sin(a) * q * .8, z + .006 + h), (R.uniform(.05, .085) * s, .0095 * s, .0095 * s), R.choice(m), .0015, 2, (R.uniform(-.3, .3), R.uniform(-.55, .55), R.uniform(0, 3.1)), group="fr%d" % (i % 9), ol=.55)
def bottle(x, y, z, c, h=.27, r=.036, cap=(214, 214, 220), label=True):
    g = "bot%.2f" % x; lathe(g, smoothprof([(0, 0), (r * .92, .002), (r, .01), (r, h * .58), (r * .85, h * .68), (r * .38, h * .80), (r * .34, h * .94), (0, h * .95)], 4), mat("bt", c, .06, coat=1., spec=1.), (x, y, z), 32, group=g)
    lathe(g, smoothprof([(0, h * .93), (r * .46, h * .93), (r * .46, h), (r * .2, h * 1.02), (r * .1, h * 1.12), (0, h * 1.13)], 3), mat("cp", cap, .2, 1.), (x, y, z), 20, group=g)
    if label: lathe(g, [(r * 1.015, h * .18), (r * 1.015, h * .46)], mat("lb", (250, 242, 222), .7), (x, y, z), 32, group=g, ol=0.)
def velvet(name, x0, x1, z0, z1, y, m, folds=9, amp=.07, seed=1, tie=None, nx=220, nz=70, **k):
    """hanging curtain with uneven soft folds; tie = (height, side, gather) pulls it aside like a sash"""
    R = random.Random(seed); ph = [R.uniform(0, 6.28) for _ in range(4)]; W0 = x1 - x0
    def p(u, v):
        z = z1 + (z0 - z1) * v; g = 1.
        uu = u + .018 * math.sin(3 * v + ph[2]); f = math.sin(uu * folds * 6.283 + ph[0] + .5 * math.sin(uu * 9 + ph[1])); f = math.copysign(abs(f) ** .75, f); a = amp * (.55 + .45 * min(1, v * 3)) * (1 + .3 * math.sin(uu * 13 + ph[3])); x = x0 + W0 * u
        if tie:
            t = (z - tie[0]) / (z1 - tie[0]) if z > tie[0] else (tie[0] - z) / max(.01, tie[0] - z0) * .55; g = tie[2] + (1 - tie[2]) * min(1, max(0, t)) ** .8; e = x0 if tie[1] < 0 else x1; x = e + (x - e) * g
        return x, y + a * f * (.55 + .45 * g), z
    return surf(name, p, nx, nz, m, group=k.get("group", name), ol=k.get("ol", .6))
