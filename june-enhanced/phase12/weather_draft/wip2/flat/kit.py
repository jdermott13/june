"""Scene kit for June (Enhanced)'s date pictures: builds small 3D sets in Blender and renders them so that
June's baked sprite drops in at the right size, depth and shadow. 1 unit = 1 metre; June stands at y = 0, x right, y away, z up."""
import bpy, bmesh, math, random, json, os, sys
import numpy as np
from season import *
from mathutils import Vector, Matrix
W, H, K, S = 180, 236, 4, 89.0          # picture size, oversampling, pixels per metre at June's depth
JD = os.environ.get("JUNE_DIR", "/tmp/w/june2"); OUT = os.environ.get("R_OUT", "/home/user/flat/out")
lin = lambda c: tuple((v / 255 / 12.92) if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4 for v in c[:3])
IDS = {}; OLS = {}
CAM = {}
PI, PN = int(os.environ.get("R_PH", "0")), int(os.environ.get("R_N", "1")); PH = PI / PN          # which moment of the background's loop this picture is
wob = lambda a=0., k=1: math.sin(2 * math.pi * (k * PH + a)) - (math.sin(2 * math.pi * a) if PN == 1 else 0) * 0

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(seed); np.random.seed(seed); IDS.clear(); OLS.clear()

def tag(o, name, ol=1.0):
    """objects with the same name share one outline"""
    if name not in IDS: IDS[name] = len(IDS) + 1
    OLS[IDS[name]] = ol; o.pass_index = IDS[name]; return o

# ---------- materials
EMI = set(); GL = set()
def mat(name, c, rough=.6, metal=0., var=None, bump=None, emit=0, alpha=1., trans=0., coat=0., sheen=0., img=None, coords="Object", imscale=1., sub=0., c2=None, spec=.5):
    """the house rooms' way of colouring: every material is one flat colour (or a crisp printed pattern)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; b = N.get("Principled BSDF"); b.inputs["Base Color"].default_value = lin(c) + (1,); b.inputs["Roughness"].default_value = 1.; b.inputs["Specular IOR Level"].default_value = 0.
    if emit: EMI.add(m.name)
    if img is not None:
        h, w = img.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); a = np.ones((h, w, 4), np.float32); a[..., :3] = img[::-1, :, :3] / 255.
        im.pixels.foreach_set(a.ravel()); im.update(); t = N.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Closest"; tc = N.new("ShaderNodeTexCoord")
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (imscale,) * 3 if not isinstance(imscale, tuple) else imscale; nt.links.new(tc.outputs[coords], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], t.inputs[0]); nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    return m

chrome = lambda: mat("chrome", (214, 218, 226), .16, 1.)
def glass(c=(235, 245, 250), a=.22, rough=.05): m = mat("glass", (226, 242, 250)); return m
GLASS = []; EMG = set()

# ---------- meshes
def mesh(name, v, f, m=None, smooth=True, ol=1., group=None, uv=None):
    if getattr(m, 'name', '').startswith('glass'): group = (group or name) + '_g'; ol = 1.      # glass never gets a drawn outline, its rim does that
    if any(q and q.name in EMI for q in (m if isinstance(m, (list, tuple)) else [m])): EMG.add(group or name)
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.update()
    if uv is not None:
        l = me.uv_layers.new(); idx = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", idx); l.data.foreach_set("uv", np.asarray(uv, np.float32)[idx].ravel())
    if smooth: me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for q in (m if isinstance(m, (list, tuple)) else [m]):
        if q: me.materials.append(q)
    if getattr(m, 'name', '').startswith('glass'): GLASS.append(o)
    return tag(o, group or name, ol)

def quads(name, V4, m, ol=0., smooth=False, group=None):
    """many loose quads at once: V4 = (n,4,3)"""
    n = len(V4); me = bpy.data.meshes.new(name); me.vertices.add(n * 4); me.vertices.foreach_set("co", np.asarray(V4, np.float32).ravel())
    me.loops.add(n * 4); me.loops.foreach_set("vertex_index", np.arange(n * 4, dtype=np.int32)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(0, n * 4, 4, dtype=np.int32))
    me.update(calc_edges=True); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    ms = m if isinstance(m, (list, tuple)) else [m]
    for q in ms: me.materials.append(q)
    if len(ms) > 1: me.polygons.foreach_set("material_index", np.random.randint(0, len(ms), n).astype(np.int32))
    return tag(o, group or name, ol)

def grid(nu, nv, closed_u=False, closed_v=False):
    f = []
    for i in range(nu if closed_u else nu - 1):
        for j in range(nv if closed_v else nv - 1):
            a, b = i, (i + 1) % nu; c, d = j, (j + 1) % nv; f.append((a * nv + c, b * nv + c, b * nv + d, a * nv + d))
    return f

def surf(name, fn, nu, nv, m, cu=False, cv=False, **k):
    """surface from fn(u, v) with u, v in 0..1"""
    us = [i / (nu if cu else nu - 1) for i in range(nu)]; vs = [j / (nv if cv else nv - 1) for j in range(nv)]
    return mesh(name, [fn(u, v) for u in us for v in vs], grid(nu, nv, cu, cv), m, uv=[(u, v) for u in us for v in vs], **k)

def lathe(name, prof, m, at=(0, 0, 0), n=40, **k):
    """turned shape: prof = [(radius, z)...]"""
    v = [(at[0] + r * math.cos(t), at[1] + r * math.sin(t), at[2] + z) for r, z in prof for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    return mesh(name, v, [(a, b, c, d) for a, b, c, d in [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]], m, **k)

def smoothprof(p, n=6):
    """rounder version of a turned profile (Catmull-Rom)"""
    p = [p[0]] + list(p) + [p[-1]]; o = []
    for i in range(1, len(p) - 2):
        a, b, c, d = map(np.array, (p[i - 1], p[i], p[i + 1], p[i + 2]))
        for t in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o + [tuple(p[-1])]

def tube(name, pts, r, m, closed=False, n=10, res=8, **k):
    if m.name in EMI: EMG.add(k.get('group') or name)
    """round rod along points; r may be a list"""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1.; cu.bevel_resolution = max(1, n // 4); cu.resolution_u = res; cu.use_fill_caps = True
    s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*map(float, p), 1); s.points[i].radius = r[i] if isinstance(r, (list, tuple)) else r
    s.order_u = min(4, len(pts)) if len(pts) > 2 else 2; s.use_endpoint_u = not closed; s.use_cyclic_u = closed
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); g = k.get("group"); return tag(o, g or name, k.get("ol", 1.))

def box(name, c, s, m, bev=.02, seg=3, rot=(0, 0, 0), sub=0, **k):
    x, y, z = [q / 2 for q in s]; v = [(a, b, d) for a in (-x, x) for b in (-y, y) for d in (-z, z)]
    o = mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, **k); o.location = c; o.rotation_euler = rot
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = seg; b.limit_method = "NONE"
    if sub: q = o.modifiers.new("s", "SUBSURF"); q.levels = q.render_levels = sub
    o.modifiers.new("n", "WEIGHTED_NORMAL"); return o

def ball(name, c, r, m, n=24, noise=0., nsc=3., seed=0, **k):
    r = r if isinstance(r, tuple) else (r,) * 3; from mathutils import noise as N; v = []; 
    for i in range(n + 1):
        for j in range(2 * n):
            a, b = math.pi * i / n, math.pi * j / n; d = Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)))
            q = 1 + (noise * N.noise(d * nsc + Vector((seed * 7.1, seed * 3.3, 0))) if noise else 0); v.append((c[0] + d.x * r[0] * q, c[1] + d.y * r[1] * q, c[2] + d.z * r[2] * q))
    return mesh(name, v, grid(n + 1, 2 * n, False, True), m, **k)

def boolean(o, cut, op="DIFFERENCE", keep=False):
    b = o.modifiers.new("c", "BOOLEAN"); b.object = cut; b.operation = op; b.solver = "EXACT"; b.material_mode = "TRANSFER"; bake(o)
    if not keep: bpy.data.objects.remove(cut)
    return o

def bake(o):
    """apply modifiers"""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o

def parent(objs, loc=(0, 0, 0), rot=0., sc=1.):
    M = Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(sc, 4); bpy.context.view_layer.update()
    for o in objs: o.matrix_world = M @ o.matrix_world
    return objs

class Track:
    """with Track() as t: ... ; t.objs = everything made inside"""
    def __enter__(s): s.a = set(bpy.data.objects); return s
    def __exit__(s, *_): s.objs = [o for o in bpy.data.objects if o not in s.a]

# ---------- nature
from mathutils import noise as NZ
def fbm(x, y, z=0, o=4): return NZ.fractal(Vector((x, y, z)), .9, 2., o)
def leaves(name, blobs, m, n=5000, size=.09, ol=0., droop=.3, group=None):
    ms = m if isinstance(m, (list, tuple)) else [m]; o = None
    for i, (c, r) in enumerate(blobs): o = ball(name, tuple(c), (r * 1.06, r * 1.06, r * .95), ms[0], 26, .20, 3.4, i + len(name), group=group or name, ol=1.)
    return o
def grass(*a, **k): return None

def ground(name, x0, x1, y0, y1, zf, m, nx=120, ny=120, ol=0., pw=1.6):
    return surf(name, lambda u, v: ((x := x0 + (x1 - x0) * u), (y := y0 + (y1 - y0) * v ** pw), zf(x, y)), nx, ny, m, ol=ol)

# ---------- camera, light, June
def camera(horizon, feet, D=6.):
    """horizon = picture row of eye level, feet = row of the floor under June (z = 0, y = 0)"""
    h = (feet - horizon) / S; c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.scene.collection.objects.link(o); o.location = (0, -D, h); o.rotation_euler = (math.pi / 2, 0, 0)
    c.sensor_fit = "HORIZONTAL"; c.sensor_width = 36.; c.lens = S * D * 36. / W; c.shift_y = (horizon - H / 2) / W; c.clip_end = 5000; bpy.context.scene.camera = o; CAM.update(D=D, h=h, hor=horizon); return o
def at(col, row, y=0.):
    """world x, z that lands on a picture pixel at depth y"""
    D = CAM["D"]; q = (D + y) / D / S; return (col - W / 2) * q, CAM["h"] - (row - CAM["hor"]) * q

def sun(d, e, c, ang=3.):
    l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.color = lin(c); l.angle = math.radians(ang); o = bpy.data.objects.new("s", l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler(); return o
def area(loc, to, size, e, c, spread=180):
    l = bpy.data.lights.new("a", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = e; l.color = lin(c); l.spread = math.radians(spread); o = bpy.data.objects.new("a", l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = False; return o
def lamp(loc, e, c, r=.05, glossy=True):
    l = bpy.data.lights.new("p", "POINT"); l.energy = e; l.color = lin(c); l.shadow_soft_size = r; o = bpy.data.objects.new("p", l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.visible_camera = False; o.visible_glossy = glossy; return o
def spot(loc, to, e, c, deg=40, r=.05, blend=.4):
    l = bpy.data.lights.new("p", "SPOT"); l.energy = e; l.color = lin(c); l.shadow_soft_size = r; l.spot_size = math.radians(deg); l.spot_blend = blend; o = bpy.data.objects.new("p", l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
def world(top, hor, low, e=1.):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes; bg = N["Background"]; bg.inputs[1].default_value = e
    tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); r = N.new("ShaderNodeValToRGB"); mp = N.new("ShaderNodeMapRange"); mp.inputs[1].default_value = -1
    nt.links.new(tc.outputs["Generated"], sp.inputs[0]); nt.links.new(sp.outputs[2], mp.inputs[0]); nt.links.new(mp.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0])
    e0 = r.color_ramp.elements; e0[0].position = .46; e0[0].color = lin(low) + (1,); e0[1].position = .52; e0[1].color = lin(hor) + (1,); q = e0.new(.85); q.color = lin(top) + (1,)

def june(place, dx, dy, y=0., face="happy", rows=(0, 200), deep=.62):
    """June's stand-in: never seen by the camera, but it casts her shadow and shows in shiny floors. Built from her sprite's outline"""
    im = bpy.data.images.load(f"{JD}/{place}_{face}.png"); w, h = im.size; a = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1]; v = []; uv = []; n = 20; rs = []
    for r in range(max(rows[0], 0), min(rows[1], h)):
        c = np.where(a[r, :, 3] > .5)[0]
        if len(c): rs.append((r, c))
    D = CAM["D"]; V = []; F = []; UV = []
    # one ring stack per run of pixels in each row, so arms, legs and the gaps between them stay separate
    for r, c in rs:
        for run in np.split(c, np.where(np.diff(c) > 1)[0] + 1):
            x0, z1 = at(dx + run[0], dy + r, y); x1, z0 = at(dx + run[-1] + 1, dy + r + 1, y); cx, rw = (x0 + x1) / 2, (x1 - x0) / 2; b = len(V)
            for z in (z0 - .001, z1 + .001):
                for k in range(n): t = 2 * math.pi * k / n; V.append((cx + rw * math.cos(t), y + min(rw, .16) * deep * math.sin(t) * 1.3, z)); UV.append(((cx + rw * math.cos(t) * .96 - at(dx, 0, y)[0]) / (at(dx + w, 0, y)[0] - at(dx, 0, y)[0]), 1 - (r + .5) / h))
            F += [(b + k, b + (k + 1) % n, b + n + (k + 1) % n, b + n + k) for k in range(n)] + [tuple(b + k for k in range(n)), tuple(b + n + k for k in range(n))]
    m = bpy.data.materials.new("june"); m.use_nodes = True; N = m.node_tree.nodes; t = N.new("ShaderNodeTexImage"); t.image = im; t.interpolation = "Closest"; m.node_tree.links.new(t.outputs[0], N["Principled BSDF"].inputs["Base Color"]); N["Principled BSDF"].inputs["Roughness"].default_value = .8
    o = mesh("june", V, F, m, False, 0., uv=UV); o.visible_camera = False; CAM["june"] = o; return o

def px(y=0.):
    """one picture pixel in metres, at depth y"""
    return (CAM["D"] + y) / CAM["D"] / S
def render(name, samples=1, env=None, **info):
    name = "%s_%02d" % (name, PI) if PN > 1 else name
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "CPU"; c.samples = 1; c.use_adaptive_sampling = False; c.use_denoising = False; c.max_bounces = 0; c.pixel_filter_type = "BOX"; c.filter_width = .01
    k = 6; sc.render.resolution_x, sc.render.resolution_y = W * k, H * k; sc.render.resolution_percentage = 100; sc.render.film_transparent = True; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("R_T", 4))
    vl = bpy.context.view_layer; vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_normal = vl.use_pass_diffuse_color = True
    for l in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(l)
    if CAM.get("june"): bpy.data.objects.remove(CAM.pop("june"))
    s = sc.render.image_settings; s.media_type = "MULTI_LAYER_IMAGE"; s.file_format = "OPEN_EXR_MULTILAYER"; s.color_depth = "32"; os.makedirs(OUT, exist_ok=True)
    json.dump(dict(info, D=CAM["D"], h=CAM["h"], hor=CAM["hor"], k=k, ol={str(a): b for a, b in OLS.items()}, ids=IDS, emi=[IDS[g] for g in EMG if g in IDS], glass=sorted({o.pass_index for o in GLASS})), open(f"{OUT}/{name}.json", "w"))
    alive = [o for o in GLASS if o.name in bpy.data.objects]
    for tagn, hide in (("", True), ("_g", False)):
        for o in alive: o.hide_render = hide
        if tagn and not alive: break
        sc.render.filepath = f"{OUT}/{name}{tagn}.exr"; bpy.ops.render.render(write_still=True)
