"""Scene kit for June (Enhanced)'s date pictures: builds small 3D sets in Blender and renders them so that
June's baked sprite drops in at the right size, depth and shadow. 1 unit = 1 metre; June stands at y = 0, x right, y away, z up."""
import bpy, bmesh, math, random, json, os, sys
import numpy as np
from mathutils import Vector, Matrix
W, H, K, S = 180, 236, 4, 89.0          # picture size, oversampling, pixels per metre at June's depth
JD = os.environ.get("JUNE_DIR", "/tmp/w/june2"); OUT = os.environ.get("R_OUT", "/home/user/r3d/out")
lin = lambda c: tuple((v / 255 / 12.92) if v / 255 <= .04045 else ((v / 255 + .055) / 1.055) ** 2.4 for v in c[:3])
IDS = {}; OLS = {}
CAM = {}

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(seed); np.random.seed(seed); IDS.clear(); OLS.clear()

def tag(o, name, ol=1.0):
    """objects with the same name share one outline"""
    if name not in IDS: IDS[name] = len(IDS) + 1
    OLS[IDS[name]] = ol; o.pass_index = IDS[name]; return o

# ---------- materials
def mat(name, c, rough=.6, metal=0., var=None, bump=None, emit=0, alpha=1., trans=0., coat=0., sheen=0., img=None, coords="Object", imscale=1., sub=0., c2=None, spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; b = N.get("Principled BSDF")
    b.inputs["Base Color"].default_value = lin(c) + (1,); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .08
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if trans: b.inputs["Transmission Weight"].default_value = trans
    if sub: b.inputs["Subsurface Weight"].default_value = sub; b.inputs["Subsurface Radius"].default_value = (.03, .015, .01)
    if alpha < 1: b.inputs["Alpha"].default_value = alpha
    if emit: b.inputs["Emission Color"].default_value = lin(c) + (1,); b.inputs["Emission Strength"].default_value = emit
    tc = N.new("ShaderNodeTexCoord"); src = None
    if img is not None:
        h, w = img.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=False); a = np.ones((h, w, 4), np.float32); a[..., :3] = img[::-1, :, :3] / 255.
        im.pixels.foreach_set(a.ravel()); im.update(); t = N.new("ShaderNodeTexImage"); t.image = im
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (imscale,) * 3 if not isinstance(imscale, tuple) else imscale
        nt.links.new(tc.outputs[coords], mp.inputs["Vector"]); nt.links.new(mp.outputs[0], t.inputs[0]); src = t.outputs["Color"]
    if var:                                     # (noise scale, amount) or with a second colour c2
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = var[0]; n.inputs["Detail"].default_value = 5; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[1].position = .64
        hi = c2 or c; k = var[1]; r.color_ramp.elements[0].color = tuple(v * (1 - k) for v in lin(c)) + (1,); r.color_ramp.elements[1].color = tuple(min(1, v * (1 + (0 if c2 else k))) for v in lin(hi)) + (1,)
        nt.links.new(n.outputs[0], r.inputs[0])
        if src:
            mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = k
            nt.links.new(src, mx.inputs[6]); nt.links.new(n.outputs[0], mx.inputs[7]); src = mx.outputs[2]
        else: src = r.outputs[0]
    if src:
        nt.links.new(src, b.inputs["Base Color"])
        if emit: nt.links.new(src, b.inputs["Emission Color"])
    if bump:
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = bump[0]; n.inputs["Detail"].default_value = 4; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump[1]; bp.inputs["Distance"].default_value = bump[2] if len(bump) > 2 else .02
        nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m

chrome = lambda: mat("chrome", (214, 218, 226), .16, 1.)
def glass(c=(235, 245, 250), a=.22, rough=.05):
    """clear in the middle, bright at the rims, so it reads as glass even at this size"""
    m = mat("glass", c, rough, alpha=.5, spec=.8, emit=.10); N = m.node_tree; w = N.nodes.new("ShaderNodeLayerWeight"); w.inputs[0].default_value = .5; p = N.nodes.new("ShaderNodeMath"); p.operation = "POWER"; p.inputs[1].default_value = 3.; q = N.nodes.new("ShaderNodeMapRange"); q.inputs[3].default_value = a * .35; q.inputs[4].default_value = min(.96, a * 3.4 + .1)
    N.links.new(w.outputs["Facing"], p.inputs[0]); N.links.new(p.outputs[0], q.inputs[0]); N.links.new(q.outputs[0], N.nodes["Principled BSDF"].inputs["Alpha"]); return m

# ---------- meshes
def mesh(name, v, f, m=None, smooth=True, ol=1., group=None, uv=None):
    if getattr(m, 'name', '').startswith('glass'): group = (group or name) + '_g'; ol = 0.      # glass never gets a drawn outline, its rim does that
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.update()
    if uv is not None:
        l = me.uv_layers.new(); idx = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", idx); l.data.foreach_set("uv", np.asarray(uv, np.float32)[idx].ravel())
    if smooth: me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for q in (m if isinstance(m, (list, tuple)) else [m]):
        if q: me.materials.append(q)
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
    """foliage: leaf cards over the skin of several lumpy blobs [(centre, radius)]; faces mostly look outward so light models the mass"""
    R = np.random; tot = sum(b[1] ** 2 for b in blobs); V = []
    for c, r in blobs:
        k = max(20, int(n * r * r / tot)); d = R.normal(size=(k, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; rad = r * (R.uniform(.55, 1.08, k) ** .6)
        nz = np.array([NZ.noise(Vector(q * 2.4) + Vector(c)) for q in d]); p = np.array(c) + d * (rad * (1 + .28 * nz))[:, None] * np.array([1, 1, .86])
        nn = d + R.normal(scale=.45, size=(k, 3)); nn /= np.linalg.norm(nn, axis=1)[:, None]; t = np.cross(nn, R.normal(size=(k, 3))); t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(nn, t)
        s = size * R.uniform(.6, 1.3, k)[:, None]; V.append(np.stack([p - t * s, p - b * s * .55, p + t * s, p + b * s * .55], 1))
    return quads(name, np.concatenate(V), m, ol, True, group)

def grass(name, area, m, n=20000, h=.09, w=.012, zf=lambda x, y: 0, keep=lambda x, y: True, lean=.04):
    R = np.random; x = R.uniform(area[0], area[1], n); y = R.uniform(area[2], area[3], n); P = [(a, b) for a, b in zip(x, y) if keep(a, b)]; n = len(P)
    p = np.array([(a, b, zf(a, b)) for a, b in P]); t = R.uniform(0, 6.3, n); d = np.stack([np.cos(t), np.sin(t), 0 * t], 1) * w * R.uniform(.6, 1.4, n)[:, None]; hh = h * R.uniform(.4, 1.3, n); ln = np.stack([R.normal(scale=lean, size=n), R.normal(scale=lean, size=n), hh], 1)
    return quads(name, np.stack([p - d, p + d, p + ln + d * .15, p + ln - d * .15], 1), m, 0.)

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

def render(name, samples=64, env=None, **info):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "CPU"; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 6; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4.; c.caustics_reflective = c.caustics_refractive = False
    k = int(os.environ.get("R_K", K)); sc.render.resolution_x, sc.render.resolution_y = W * k, H * k; sc.render.resolution_percentage = 100; sc.render.film_transparent = True; sc.render.use_persistent_data = False; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("R_T", 4))
    vl = bpy.context.view_layer; vl.use_pass_z = True; vl.pass_alpha_threshold = .985; vl.use_pass_object_index = True; vl.use_pass_normal = True
    s = sc.render.image_settings
    if hasattr(s, "media_type"): s.media_type = "MULTI_LAYER_IMAGE"
    s.file_format = "OPEN_EXR_MULTILAYER"; s.color_depth = "32"; s.exr_codec = "ZIP"; os.makedirs(OUT, exist_ok=True); sc.render.filepath = f"{OUT}/{name}.exr"
    json.dump(dict(info, D=CAM["D"], h=CAM["h"], hor=CAM["hor"], k=k, ol={str(a): b for a, b in OLS.items()}, ids=IDS), open(f"{OUT}/{name}.json", "w"))
    bpy.ops.render.render(write_still=True)
    if CAM.get("june") and not os.environ.get("R_NOLIGHT"):      # how the place's light falls on her: a white stand-in, seen this time
        j = CAM["june"]; j.visible_camera = True; j.data.materials.clear(); j.data.materials.append(mat("w", (188, 188, 188), 1., spec=0.)); sc.render.resolution_percentage = 50; c.samples = 24; sc.render.filepath = f"{OUT}/{name}_j.exr"; bpy.ops.render.render(write_still=True)
