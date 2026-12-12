import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

OUT_DIR = r"C:\Users\User\jet spiral type video\blender_test"
os.makedirs(OUT_DIR, exist_ok=True)
OUT_STILL = os.path.join(OUT_DIR, "preview_v2.png")
FRAMES_DIR = os.path.join(OUT_DIR, "frames_v2")
os.makedirs(FRAMES_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render(scene):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for device_type in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = device_type
            prefs.get_devices()
            devices = [d for d in prefs.devices if d.type == device_type]
            if devices:
                for d in prefs.devices:
                    d.use = (d.type == device_type)
                scene.cycles.device = "GPU"
                print(f"Using Cycles {device_type}: {[d.name for d in devices]}")
                break
        except Exception:
            pass

    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 4

    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.5

    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 90  # 3.0s seamless loop

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.2


def setup_compositor(scene):
    # Blender 5.x compositor glare for cinematic bloom on emissive core & speculars
    scene.use_nodes = True
    nt = scene.node_tree
    if nt is None:
        return
    nt.nodes.clear()
    rl = nt.nodes.new("CompositorNodeRLayers")
    glare = nt.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "HIGH"
    glare.threshold = 1.2
    glare.size = 7
    comp = nt.nodes.new("CompositorNodeComposite")
    nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
    nt.links.new(glare.outputs["Image"], comp.inputs["Image"])


def setup_world(scene):
    world = bpy.data.worlds.new("DarkStudio")
    scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.28

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.008, 0.012, 0.022, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.04, 0.07, 0.13, 1.0)
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def make_metal(name, color, roughness=0.20, metallic=0.96, scale=35.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale * 0.15, scale)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 7.0
    noise.inputs["Detail"].default_value = 8.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (roughness * 0.65, roughness * 0.65, roughness * 0.65, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (min(1.0, roughness * 1.5), min(1.0, roughness * 1.5), min(1.0, roughness * 1.5), 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.04
    bump.inputs["Distance"].default_value = 0.002

    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_emissive(name, color, strength=18.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def add_bevel(obj, width=0.005, segments=2):
    bpy.context.view_layer.objects.active = obj
    for p in obj.data.polygons:
        p.use_smooth = True
    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = width
    bev.segments = segments
    bev.limit_method = "ANGLE"


def make_gear(name, radius, teeth, thickness, mat, location=(0, 0, 0)):
    bm = bmesh.new()
    segs = teeth * 4
    r_root = radius * 0.86
    r_tip = radius
    r_hole = radius * 0.34
    verts_bot = []
    verts_top = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        phase = i % 4
        r = r_tip if phase in (1, 2) else r_root
        x = math.cos(a) * r
        z = math.sin(a) * r
        verts_bot.append(bm.verts.new((x, -thickness * 0.5, z)))
        verts_top.append(bm.verts.new((x, thickness * 0.5, z)))

    # Outer rim & faces
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((verts_bot[i], verts_bot[j], verts_top[j], verts_top[i]))

    # Inner hub ring
    in_bot = []
    in_top = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        x = math.cos(a) * r_hole
        z = math.sin(a) * r_hole
        in_bot.append(bm.verts.new((x, -thickness * 0.5, z)))
        in_top.append(bm.verts.new((x, thickness * 0.5, z)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((in_top[i], in_top[j], in_bot[j], in_bot[i]))
        bm.faces.new((verts_top[i], verts_top[j], in_top[j], in_top[i]))
        bm.faces.new((in_bot[i], in_bot[j], verts_bot[j], verts_bot[i]))

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.data.materials.append(mat)
    add_bevel(obj, 0.004, 2)
    return obj


def build_kinetic_core():
    mat_obsidian = make_metal("ObsidianArmor", (0.07, 0.08, 0.11), roughness=0.22, metallic=0.90)
    mat_titanium = make_metal("BrushedTi", (0.62, 0.66, 0.72), roughness=0.18, metallic=0.97)
    mat_gold = make_metal("AnodizedGold", (0.92, 0.62, 0.18), roughness=0.16, metallic=0.96)
    mat_cyan = make_emissive("PlasmaCyan", (0.08, 0.85, 1.0), strength=22.0)
    mat_amber = make_emissive("CoreAmber", (1.0, 0.42, 0.06), strength=18.0)

    # 1. Central Planetary Sun Gear + 4 Planet Gears (meshed & counter-rotating!)
    sun = make_gear("SunGear", 0.28, 14, 0.14, mat_gold, (0, 0, 0))
    sun.rotation_euler = (0, 0, 0)
    sun.keyframe_insert(data_path="rotation_euler", frame=1)
    sun.rotation_euler = (0, math.radians(720), 0)
    sun.keyframe_insert(data_path="rotation_euler", frame=90)

    planet_r = 0.18
    orbit_r = 0.28 + 0.18 - 0.02
    for i in range(4):
        a = (2.0 * math.pi * i) / 4.0 + math.pi / 4.0
        px = math.cos(a) * orbit_r
        pz = math.sin(a) * orbit_r
        pg = make_gear(f"PlanetGear_{i}", planet_r, 9, 0.12, mat_titanium, (px, 0, pz))
        pg.rotation_euler = (0, math.radians(20), 0)
        pg.keyframe_insert(data_path="rotation_euler", frame=1)
        # Counter-rotate at 14/9 ratio * 720 deg -> ~1120 deg (use 1080 for clean loop)
        pg.rotation_euler = (0, math.radians(20 - 1080), 0)
        pg.keyframe_insert(data_path="rotation_euler", frame=90)

    # 2. Pulsing Plasma Core Rings behind gears (traveling energy wave)
    for k in range(5):
        y_pos = 0.18 + k * 0.14
        r_maj = 0.24 + 0.05 * math.sin(k * 0.7)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=r_maj, minor_radius=0.016,
            major_segments=64, minor_segments=16,
            location=(0, y_pos, 0), rotation=(math.radians(90), 0, 0)
        )
        ring = bpy.context.active_object
        ring.data.materials.append(mat_cyan if k % 2 == 0 else mat_amber)
        # Pulse scale seamlessly (frame 1 == frame 90)
        for f, sc in [(1, 0.92), (22 + k * 5, 1.16), (45 + k * 4, 0.95), (70, 1.12), (90, 0.92)]:
            if f <= 90:
                ring.scale = (sc, sc, 1.0)
                ring.keyframe_insert(data_path="scale", frame=f)

    # 3. 6 Hydraulic Iris Armor Petals that slide/bloom open (0->45) and slam shut (45->90)
    num_petals = 6
    for i in range(num_petals):
        a = (2.0 * math.pi * i) / num_petals
        pivot = bpy.data.objects.new(f"PetalPivot_{i}", None)
        bpy.context.collection.objects.link(pivot)
        pivot.rotation_euler = (0, a, 0)

        bpy.ops.mesh.primitive_cube_add(size=1.0)
        petal = bpy.context.active_object
        petal.name = f"ArmorPetal_{i}"
        petal.scale = (0.34, 0.42, 0.08)
        bpy.ops.object.transform_apply(scale=True)
        petal.data.materials.append(mat_obsidian)
        add_bevel(petal, 0.012, 3)
        petal.parent = pivot

        # Closed at frame 1 & 90, wide open at frame 28..62
        for f, dist, tilt in [
            (1, 0.56, 0.0),
            (12, 0.56, 0.0),
            (28, 0.94, math.radians(-22)),
            (62, 0.94, math.radians(-22)),
            (78, 0.56, 0.0),
            (90, 0.56, 0.0),
        ]:
            petal.location = (0, 0.08, dist)
            petal.rotation_euler = (tilt, 0, 0)
            petal.keyframe_insert(data_path="location", frame=f)
            petal.keyframe_insert(data_path="rotation_euler", frame=f)

        # Glowing cyan trim strip on each petal
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        trim = bpy.context.active_object
        trim.scale = (0.28, 0.025, 0.02)
        bpy.ops.object.transform_apply(scale=True)
        trim.location = (0, -0.20, 0.035)
        trim.data.materials.append(mat_cyan)
        trim.parent = petal

    # 4. Floating glowing dust motes in shallow DOF
    rng = random.Random(42)
    for m in range(28):
        px = rng.uniform(-1.3, 1.3)
        py = rng.uniform(-1.2, 0.8)
        pz = rng.uniform(-1.1, 1.1)
        if abs(px) < 0.45 and abs(pz) < 0.45:
            px += 0.65
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rng.uniform(0.008, 0.02), location=(px, py, pz))
        mote = bpy.context.active_object
        mote.data.materials.append(mat_cyan if m % 3 != 0 else mat_amber)
        mote.keyframe_insert(data_path="location", frame=1)
        mote.location = (px + rng.uniform(-0.12, 0.12), py + rng.uniform(-0.12, 0.12), pz + 0.18)
        mote.keyframe_insert(data_path="location", frame=45)
        mote.location = (px, py, pz)
        mote.keyframe_insert(data_path="location", frame=90)

    # 5. Reflective dark studio floor
    bpy.ops.mesh.primitive_plane_add(size=16.0, location=(0, 0, -1.15))
    floor = bpy.context.active_object
    floor.data.materials.append(make_metal("ObsidianFloor", (0.025, 0.03, 0.045), roughness=0.22, metallic=0.35, scale=10.0))


def setup_lighting_and_camera(scene):
    # Warm Amber Key
    bpy.ops.object.light_add(type="AREA", location=(-2.4, -2.0, 2.2))
    key = bpy.context.active_object
    key.data.energy = 460
    key.data.size = 1.8
    key.data.color = (1.0, 0.82, 0.62)
    key.rotation_euler = Euler((math.radians(55), 0, math.radians(-44)), "XYZ")

    # Electric Cyan Rim
    bpy.ops.object.light_add(type="AREA", location=(2.4, 1.6, 1.8))
    rim = bpy.context.active_object
    rim.data.energy = 620
    rim.data.size = 1.4
    rim.data.color = (0.35, 0.88, 1.0)
    rim.rotation_euler = Euler((math.radians(62), 0, math.radians(130)), "XYZ")

    # Core Point Light
    bpy.ops.object.light_add(type="POINT", location=(0, 0.35, 0))
    core_l = bpy.context.active_object
    core_l.data.energy = 120
    core_l.data.color = (0.2, 0.85, 1.0)
    core_l.data.shadow_soft_size = 0.15

    target = bpy.data.objects.new("CamTarget", None)
    bpy.context.collection.objects.link(target)
    target.location = (0, 0.05, 0)

    bpy.ops.object.camera_add(location=(1.35, -2.45, -0.35))
    cam = bpy.context.active_object
    scene.camera = cam
    cam.data.lens = 52
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = target
    cam.data.dof.aperture_fstop = 2.0

    track = cam.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    # Rhythmic choreographed camera:
    # 1..28: Punch-in from 3/4 as petals bloom open
    # 29..62: Snap-cut to razor-sharp side macro on meshing gears + pulsing core, then sweep
    # 63..90: Whip back to exact frame-1 hero angle as petals slam shut (seamless loop!)
    keyframes = [
        (1,  (1.45, -2.55, -0.32), 50),
        (26, (0.55, -1.75,  0.18), 58),
        (27, (-1.65, -0.85, 0.12), 68),  # Snap-cut to side cutaway macro!
        (60, (-1.25, -1.35, 0.38), 64),
        (61, (0.85, -2.20,  0.42), 52),  # Snap-cut back to hero!
        (90, (1.45, -2.55, -0.32), 50),  # Exact loop match
    ]
    for f, loc, lens in keyframes:
        cam.location = loc
        cam.keyframe_insert(data_path="location", frame=f)
        cam.data.lens = lens
        cam.data.keyframe_insert(data_path="lens", frame=f)


def main():
    clear_scene()
    scene = bpy.context.scene
    setup_render(scene)
    setup_world(scene)
    build_kinetic_core()
    setup_lighting_and_camera(scene)

    # Preview still at frame 42 (open petals + side macro on gears & cyan core)
    scene.frame_set(42)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = OUT_STILL
    bpy.ops.render.render(write_still=True)

    # Full 90-frame loop
    scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")
    bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    main()
