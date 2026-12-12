"""Turbine cutaway test clip, built entirely in Blender Python (Cycles).

Run from repo root:
  blender -b --factory-startup --python shorts/_blender-tests/turbine-cutaway/turbine.py -- test 45
  blender -b --factory-startup --python shorts/_blender-tests/turbine-cutaway/turbine.py -- anim
Writes turbine.blend next to this file and frames to out/frames/.
"""
import bpy, bmesh, math, os, sys, time
from math import pi, sin, cos, radians

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
FPS, SECONDS = 30, 3
FRAMES = FPS * SECONDS
Z0 = 1.35            # engine centre height
REV_PER_S = 1.1      # rotor speed

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
mode = argv[0] if argv else "build"

# ---------------------------------------------------------------- reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def link(o):
    scn.collection.objects.link(o)
    return o

def new_obj(name, mesh, parent=None):
    o = link(bpy.data.objects.new(name, mesh))
    if parent:
        o.parent = parent
    return o

def empty(name, loc=(0, 0, 0), parent=None):
    o = link(bpy.data.objects.new(name, None))
    o.location = loc
    if parent:
        o.parent = parent
    return o

def smooth(me, angle=None):
    for p in me.polygons:
        p.use_smooth = True
    if angle is not None:
        try:
            me.set_sharp_from_angle(angle=angle)
        except Exception:
            pass

def driver(obj, path, idx, expr):
    fc = obj.driver_add(path, idx)
    fc.driver.type = 'SCRIPTED'
    fc.driver.expression = expr

# ---------------------------------------------------------------- materials
def principled(name, base, metal=0.0, rough=0.4, emit=None, estr=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def S(k, v):
        if k in p.inputs:
            p.inputs[k].default_value = v
    S("Base Color", (*base, 1))
    S("Metallic", metal)
    S("Roughness", rough)
    S("Coat Weight", coat)
    if emit:
        S("Emission Color", (*emit, 1))
        S("Emission Strength", estr)
    return m, nt, p

def rough_streaks(nt, p, lo, hi, stretch=(80, 80, 2), scale=3.0, color_var=None):
    """Brushed look: noise stretched along local Z drives roughness (and optionally albedo)."""
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = stretch
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 8
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = lo
    mr.inputs["To Max"].default_value = hi
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], p.inputs["Roughness"])
    if color_var:
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (*color_var[0], 1)
        ramp.color_ramp.elements[1].color = (*color_var[1], 1)
        nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])

M_TI, nt, p = principled("BrushedTitanium", (0.56, 0.55, 0.53), 1.0, 0.25)
rough_streaks(nt, p, 0.14, 0.34, color_var=((0.50, 0.49, 0.47), (0.64, 0.63, 0.60)))

M_COWL, nt, p = principled("CowlingAlu", (0.78, 0.79, 0.81), 1.0, 0.32)
rough_streaks(nt, p, 0.24, 0.42, stretch=(6, 30, 6), scale=4.0)
M_CUT, _, _ = principled("CutFace", (0.85, 0.16, 0.08), 0.0, 0.45)
M_BOLT, _, _ = principled("BoltSteel", (0.42, 0.42, 0.44), 1.0, 0.3)
M_COPPER, nt, p = principled("Copper", (0.95, 0.52, 0.32), 1.0, 0.28)
rough_streaks(nt, p, 0.2, 0.38, stretch=(40, 40, 2), scale=2.5)
M_CORE_BODY, _, _ = principled("CoreBody", (0.10, 0.10, 0.11), 0.0, 0.35)
M_AMBER, _, _ = principled("AmberCore", (1.0, 0.5, 0.1), 0.0, 0.3, emit=(1.0, 0.48, 0.10), estr=160.0)

# spinner: glossy cone with a procedural 3-arm spiral (object coords, so it turns with the rotor)
M_SPIN = bpy.data.materials.new("SpinnerSpiral")
M_SPIN.use_nodes = True
nt = M_SPIN.node_tree
out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
pw = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
pw.inputs["Base Color"].default_value = (0.80, 0.78, 0.72, 1)
pw.inputs["Roughness"].default_value = 0.12
if "Coat Weight" in pw.inputs:
    pw.inputs["Coat Weight"].default_value = 1.0
pb = nt.nodes.new("ShaderNodeBsdfPrincipled")
pb.inputs["Base Color"].default_value = (0.015, 0.015, 0.018, 1)
pb.inputs["Roughness"].default_value = 0.3
tc = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
at = nt.nodes.new("ShaderNodeMath"); at.operation = 'ARCTAN2'
mul = nt.nodes.new("ShaderNodeMath"); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 2 / (2 * pi)
twist = nt.nodes.new("ShaderNodeMath"); twist.operation = 'MULTIPLY'; twist.inputs[1].default_value = -2.2
add = nt.nodes.new("ShaderNodeMath"); add.operation = 'ADD'
fr = nt.nodes.new("ShaderNodeMath"); fr.operation = 'FRACT'
gt = nt.nodes.new("ShaderNodeMath"); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.5
mix = nt.nodes.new("ShaderNodeMixShader")
L = nt.links.new
L(tc.outputs["Object"], sep.inputs[0])
L(sep.outputs["X"], at.inputs[0]); L(sep.outputs["Z"], at.inputs[1])
L(at.outputs[0], mul.inputs[0])
L(sep.outputs["Y"], twist.inputs[0])
L(mul.outputs[0], add.inputs[0]); L(twist.outputs[0], add.inputs[1])
L(add.outputs[0], fr.inputs[0]); L(fr.outputs[0], gt.inputs[0])
L(gt.outputs[0], mix.inputs[0])
L(pw.outputs[0], mix.inputs[1]); L(pb.outputs[0], mix.inputs[2])
L(mix.outputs[0], out.inputs["Surface"])

# studio cyclorama: grey-blue with mottled roughness
M_CYC, nt, p = principled("Cyclorama", (0.16, 0.18, 0.23), 0.0, 0.5)
rough_streaks(nt, p, 0.35, 0.7, stretch=(1, 1, 1), scale=1.6,
              color_var=((0.12, 0.14, 0.18), (0.19, 0.21, 0.27)))

# ---------------------------------------------------------------- engine rig
ENG = empty("Engine", (0, 0, Z0))          # engine axis = world Y, intake faces -Y
ROTOR = empty("Rotor", (0, -0.25, 0), ENG)
driver(ROTOR, "rotation_euler", 1, f"frame*{REV_PER_S * 2 * pi / FPS:.6f}")

# --- one twisted blade (wrapped onto the cylinder so it hugs the hub)
def blade_mesh():
    bm = bmesh.new()
    NR, NC = 16, 10
    r0, r1 = 0.30, 0.99
    grid = []
    for i in range(NR + 1):
        t = i / NR
        r = r0 + (r1 - r0) * t
        beta = radians(56 - 38 * t)         # pitch: steep at root, flat at tip
        chord = 0.25 + 0.08 * t
        row = []
        for j in range(NC + 1):
            u = (j / NC - 0.5) * chord
            camber = 0.07 * chord * (1 - (2 * u / chord) ** 2)
            x = u * cos(beta) - camber * sin(beta)
            y = u * sin(beta) + camber * cos(beta)
            ang = x / r
            row.append(bm.verts.new((r * sin(ang), y, r * cos(ang))))
        grid.append(row)
    for i in range(NR):
        for j in range(NC):
            bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
    me = bpy.data.meshes.new("Blade")
    bm.to_mesh(me); bm.free()
    smooth(me)
    return me

blade_me = blade_mesh()
blade_me.materials.append(M_TI)
for k in range(18):
    b = new_obj(f"Blade.{k:02d}", blade_me, ROTOR)
    b.rotation_euler = (0, k * 2 * pi / 18, 0)
    so = b.modifiers.new("Solid", 'SOLIDIFY'); so.thickness = 0.014; so.offset = 0
    bv = b.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.004; bv.segments = 2

# hub + bullet spinner
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.32, depth=0.36)
hub = bpy.context.active_object; hub.name = "Hub"
hub.parent = ROTOR; hub.location = (0, 0.02, 0); hub.rotation_euler = (pi / 2, 0, 0)
hub.data.materials.append(M_TI)
smooth(hub.data, radians(40))
bv = hub.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.012; bv.segments = 3

bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=0.32)
sp = bpy.context.active_object; sp.name = "Spinner"
sp.parent = ROTOR; sp.location = (0, -0.16, 0); sp.scale = (1, 1.75, 1)
sp.data.materials.append(M_SPIN)
smooth(sp.data)

# --- 270 degree cutaway cowling (missing quadrant faces the camera, upper-left)
def partial_annulus(name, r_in, r_out, y0, y1, a0, a1, seg, cut_mat_idx=1):
    bm = bmesh.new()
    rings = []
    for s in range(seg + 1):
        a = a0 + (a1 - a0) * s / seg
        c, si = cos(a), sin(a)
        rings.append([bm.verts.new((r * c, y, r * si)) for r, y in
                      ((r_in, y0), (r_out, y0), (r_out, y1), (r_in, y1))])
    for s in range(seg):
        A, B = rings[s], rings[s + 1]
        for q in range(4):
            bm.faces.new((A[q], A[(q + 1) % 4], B[(q + 1) % 4], B[q]))
    caps = [bm.faces.new(rings[0][::-1]), bm.faces.new(rings[-1])]
    for f in caps:
        f.material_index = cut_mat_idx
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    smooth(me, radians(35))
    return me

A0, A1 = radians(180), radians(450)
cowl = new_obj("Cowling", partial_annulus("Cowling", 1.05, 1.13, -0.62, 0.95, A0, A1, 144), ENG)
cowl.data.materials.append(M_COWL); cowl.data.materials.append(M_CUT)
bv = cowl.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.012; bv.segments = 3; bv.limit_method = 'ANGLE'

# flanges with hex bolts, plus panel-seam grooves (thin dark rings)
bolt_me = None
for fy, fw in ((-0.50, 0.07), (0.80, 0.07)):
    fl = new_obj("Flange", partial_annulus("Flange", 1.12, 1.18, fy - fw / 2, fy + fw / 2, A0, A1, 144), ENG)
    fl.data.materials.append(M_COWL); fl.data.materials.append(M_CUT)
    bv = fl.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.006; bv.segments = 2; bv.limit_method = 'ANGLE'
    n = 28
    for i in range(n):
        th = A0 + (A1 - A0) * (i + 0.5) / n
        if bolt_me is None:
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.022, depth=0.03)
            tmp = bpy.context.active_object
            bolt_me = tmp.data; bolt_me.materials.append(M_BOLT)
            bpy.data.objects.remove(tmp)
            bmb = bmesh.new(); bmb.from_mesh(bolt_me)
            bmesh.ops.bevel(bmb, geom=bmb.edges[:], offset=0.003, segments=1, affect='EDGES')
            bmb.to_mesh(bolt_me); bmb.free()
        b = new_obj("Bolt", bolt_me, ENG)
        b.location = (1.19 * cos(th), fy, 1.19 * sin(th))
        b.rotation_euler = (0, pi / 2 - th, 0)
for gy in (0.12, 0.42):
    g = new_obj("Seam", partial_annulus("Seam", 1.128, 1.134, gy - 0.004, gy + 0.004, A0, A1, 144, 0), ENG)
    g.data.materials.append(M_CORE_BODY)

# --- stator (copper vanes), core body, glowing amber ring
vane_bm = bmesh.new()
bmesh.ops.create_cube(vane_bm, size=1.0)
vane_me = bpy.data.meshes.new("Vane"); vane_bm.to_mesh(vane_me); vane_bm.free()
vane_me.materials.append(M_COPPER)
for k in range(36):
    v = new_obj(f"Vane.{k:02d}", vane_me, ENG)
    a = k * 2 * pi / 36
    v.location = (0.70 * sin(a), 0.30, 0.70 * cos(a))
    v.rotation_mode = 'ZXY'
    v.rotation_euler = (0, a, radians(-14))
    v.scale = (0.012, 0.16, 0.66)
    bv = v.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.003; bv.segments = 2

bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.40, depth=0.9)
core = bpy.context.active_object; core.name = "CoreBody"
core.parent = ENG; core.location = (0, 0.70, 0); core.rotation_euler = (pi / 2, 0, 0)
core.data.materials.append(M_CORE_BODY); smooth(core.data, radians(40))

bpy.ops.mesh.primitive_torus_add(major_radius=0.80, minor_radius=0.07, major_segments=128, minor_segments=24)
ring = bpy.context.active_object; ring.name = "AmberRing"
ring.parent = ENG; ring.location = (0, 0.62, 0); ring.rotation_euler = (pi / 2, 0, 0)
ring.data.materials.append(M_AMBER); smooth(ring.data)

bpy.ops.mesh.primitive_torus_add(major_radius=0.87, minor_radius=0.03, major_segments=160, minor_segments=16)
sr = bpy.context.active_object; sr.name = "StatorRing"
sr.parent = ENG; sr.location = (0, 0.30, 0); sr.rotation_euler = (pi / 2, 0, 0)
sr.data.materials.append(M_COPPER); smooth(sr.data)

# --- stand: two pylons + base plate (grounds the engine in the lower third)
for x in (-0.55, 0.55):
    bpy.ops.mesh.primitive_cube_add(size=1)
    py = bpy.context.active_object; py.name = "Pylon"
    py.location = (x, 0.15, (Z0 - 1.13) / 2 + 0.03); py.scale = (0.10, 0.55, (Z0 - 1.13) + 0.06)
    py.data.materials.append(M_BOLT)
    bv = py.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.01; bv.segments = 2
bpy.ops.mesh.primitive_cube_add(size=1)
bp = bpy.context.active_object; bp.name = "BasePlate"
bp.location = (0, 0.15, 0.015); bp.scale = (1.6, 0.9, 0.03)
bp.data.materials.append(M_BOLT)
bv = bp.modifiers.new("Bevel", 'BEVEL'); bv.width = 0.008; bv.segments = 2

# ---------------------------------------------------------------- studio
bm = bmesh.new()
prof = [(-14, 0)]
for i in range(1, 17):
    a = -pi / 2 + (pi / 2) * i / 16
    prof.append((6 + 3.5 * cos(a), 3.5 + 3.5 * sin(a)))
prof.append((9.5, 14))
L_ = [bm.verts.new((-400, y, z)) for y, z in prof]
R_ = [bm.verts.new((400, y, z)) for y, z in prof]
for i in range(len(prof) - 1):
    bm.faces.new((L_[i], R_[i], R_[i + 1], L_[i + 1]))
cyc_me = bpy.data.meshes.new("Cyc"); bm.to_mesh(cyc_me); bm.free()
smooth(cyc_me)
cyc = new_obj("Cyclorama", cyc_me); cyc_me.materials.append(M_CYC)
CYC_YAW = -math.atan2(3.1, 4.3)   # face the wall towards the camera's mean view direction
cyc.rotation_euler = (0, 0, CYC_YAW)


world = bpy.data.worlds.new("World"); scn.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs["Color"].default_value = (0.05, 0.055, 0.07, 1)
bg.inputs["Strength"].default_value = 1.0

TARGET = empty("LookAt", (0, -0.2, Z0 - 0.05))

def area(name, loc, color, power, size, size_y=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.color = color; ld.energy = power
    ld.shape = 'RECTANGLE'; ld.size = size; ld.size_y = size_y or size
    o = link(bpy.data.objects.new(name, ld)); o.location = loc
    o.visible_camera = False
    c = o.constraints.new('TRACK_TO'); c.target = TARGET
    c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
    return o

area("Key_warm", (-3.6, -3.2, 4.2), (1.0, 0.80, 0.60), 1300, 2.4)
RIM = area("Rim_cool", (3.4, 3.6, 3.2), (0.60, 0.75, 1.0), 2000, 1.2, 3.0)
area("Fill_soft", (3.0, -4.8, 1.6), (0.95, 0.97, 1.0), 280, 5.0)
# backdrop wash: evens out the wall where the one-sided rim light's plane cuts across it
WALL_T = empty("WallTarget", (9.5 * -sin(CYC_YAW), 9.5 * cos(CYC_YAW), 4.0))
wash = area("Backdrop_wash", (1.0, 1.0, 7.0), (0.80, 0.86, 1.0), 2500, 8.0)
wash.constraints[0].target = WALL_T
# light linking: the rim light (one-sided) must not touch the wall, or its plane draws a hard edge across it
rim_rx = bpy.data.collections.new("RimReceivers")
rim_rx.objects.link(cyc)
RIM.light_linking.receiver_collection = rim_rx
rim_rx.collection_objects[0].light_linking.link_state = 'EXCLUDE'

# ---------------------------------------------------------------- camera: orbital sweep, low hero angle
PIV = empty("CamPivot", (0, 0, Z0))
driver(PIV, "rotation_euler", 2, f"{radians(16):.5f} - (frame-1)*{radians(32) / (FRAMES - 1):.6f}")
cd = bpy.data.cameras.new("Cam")
cd.lens = 33
cd.clip_end = 2000
cd.dof.use_dof = True
cd.dof.aperture_fstop = 2.4
cd.dof.focus_object = TARGET
cam = link(bpy.data.objects.new("Cam", cd))
cam.parent = PIV
cam.location = (-3.1, -4.3, -0.30)
c = cam.constraints.new('TRACK_TO'); c.target = TARGET
c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
scn.camera = cam

# ---------------------------------------------------------------- render settings
r = scn.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100
r.fps = FPS
scn.frame_start, scn.frame_end = 1, FRAMES
r.use_motion_blur = True
r.motion_blur_shutter = 0.45
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'
r.filepath = os.path.join(OUT, "frames", "f_")
cy = scn.cycles
cy.samples = 128
cy.adaptive_threshold = 0.02
cy.use_denoising = True
for name in ('OPTIX', 'OPENIMAGEDENOISE'):
    try:
        cy.denoiser = name
        break
    except Exception:
        pass
cy.max_bounces = 8
try:
    scn.view_settings.view_transform = 'AgX'
    scn.view_settings.exposure = -0.6
    for lk in ('AgX - Medium High Contrast', 'Medium High Contrast'):
        try:
            scn.view_settings.look = lk
            break
        except TypeError:
            pass
except TypeError as e:
    print("AgX not available:", e)

# GPU (OptiX on the RTX 5080)
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'OPTIX'
    cy.device = 'GPU'
    print("GPU devices:", [(d.name, d.type, d.use) for d in prefs.devices])
except Exception as e:
    print("GPU setup failed, using CPU:", e)

os.makedirs(os.path.join(OUT, "frames"), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "turbine.blend"))
print("view:", scn.view_settings.view_transform, scn.view_settings.look, "denoiser:", cy.denoiser)

# ---------------------------------------------------------------- render
if mode == "test":
    frames = [int(f) for f in argv[1:]] or [45]
    for f in frames:
        scn.frame_set(f)
        r.filepath = os.path.join(OUT, f"test_{f:03d}.png")
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"TIMING frame {f}: {time.time() - t:.1f} s")
elif mode == "diag":
    scn.frame_set(90)
    r.resolution_percentage = 25
    cy.samples = 16
    lights = [o for o in scn.objects if o.type == 'LIGHT']
    for off in [None] + lights:
        for o in lights:
            o.hide_render = (o is off)
        tag = off.name if off else "all"
        r.filepath = os.path.join(OUT, f"diag_{tag}.png")
        bpy.ops.render.render(write_still=True)
    print("DIAG done", [o.name for o in lights])
elif mode == "probe":
    from mathutils import Vector
    from bpy_extras.object_utils import world_to_camera_view
    scn.frame_set(90)
    dg = bpy.context.evaluated_depsgraph_get()
    cam_e = cam.evaluated_get(dg)
    mw = cam_e.matrix_world
    fr = [mw @ v for v in cam_e.data.view_frame(scene=scn)]  # tr, br, bl, tl
    o = mw.translation
    for (u, v) in ((0.95, 0.95), (0.6, 0.97), (0.95, 0.75), (0.3, 0.9), (0.9, 0.6)):
        top = fr[3].lerp(fr[0], u); bot = fr[2].lerp(fr[1], u)
        p = bot.lerp(top, v)
        hit, loc, nrm, idx, ob, _ = scn.ray_cast(dg, o, (p - o).normalized())
        print("PROBE", u, v, hit, ob.name if ob else None, tuple(round(c, 2) for c in loc), tuple(round(c, 2) for c in nrm))
elif mode == "anim":
    t = time.time()
    bpy.ops.render.render(animation=True)
    print(f"TIMING anim {FRAMES} frames: {time.time() - t:.1f} s")
