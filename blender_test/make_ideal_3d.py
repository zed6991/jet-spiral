import math
import os
import bpy
import bmesh
from mathutils import Euler

OUT_DIR = r"C:\Users\User\jet spiral type video\blender_test"
os.makedirs(OUT_DIR, exist_ok=True)
OUT_STILL = os.path.join(OUT_DIR, "preview_ideal.png")
FRAMES_DIR = os.path.join(OUT_DIR, "frames_ideal")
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
    scene.cycles.transmission_bounces = 4

    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.45

    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 105  # 3.5s seamless loop

    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.25


def setup_world(scene):
    world = bpy.data.worlds.new("SlateStudio")
    scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.32

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.012, 0.016, 0.026, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.055, 0.075, 0.125, 1.0)
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def make_metal(name, color, roughness=0.22, metallic=0.94, scale=32.0):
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
    noise.inputs["Scale"].default_value = 6.5
    noise.inputs["Detail"].default_value = 8.0

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (roughness * 0.65, roughness * 0.65, roughness * 0.65, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (min(1.0, roughness * 1.45), min(1.0, roughness * 1.45), min(1.0, roughness * 1.45), 1.0)

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.035
    bump.inputs["Distance"].default_value = 0.002

    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_glass(name):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.86, 0.94, 1.0, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.03
    bsdf.inputs["IOR"].default_value = 1.52
    bsdf.inputs["Transmission Weight"].default_value = 0.95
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


def build_lens_aperture():
    mat_anodized = make_metal("AnodizedBlack", (0.06, 0.065, 0.08), roughness=0.26, metallic=0.88)
    mat_titanium = make_metal("BrushedBlade", (0.48, 0.51, 0.56), roughness=0.19, metallic=0.95)
    mat_brass = make_metal("BrassRing", (0.82, 0.62, 0.22), roughness=0.18, metallic=0.96)
    mat_glass = make_glass("OpticalGlass")
    # Strict 1-accent-color: amber #ffd23f
    mat_amber = make_emissive("AmberAccent", (1.0, 0.78, 0.14), strength=16.0)

    # 1. Outer lens barrel (cutaway front lip + knurled grip ribs)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.86, minor_radius=0.11,
        major_segments=72, minor_segments=24,
        location=(0, -0.05, 0), rotation=(math.radians(90), 0, 0)
    )
    bezel = bpy.context.active_object
    bezel.data.materials.append(mat_anodized)
    for p in bezel.data.polygons:
        p.use_smooth = True

    # Hollow outer barrel tube (so iris, glass & amber core are visible!)
    bm = bmesh.new()
    segs = 72
    r_in, r_out = 0.80, 0.95
    y0, y1 = -0.06, 0.58
    ring_v = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        ca, sa = math.cos(a), math.sin(a)
        ring_v.append((
            bm.verts.new((ca * r_in, y0, sa * r_in)),
            bm.verts.new((ca * r_out, y0, sa * r_out)),
            bm.verts.new((ca * r_out, y1, sa * r_out)),
            bm.verts.new((ca * r_in, y1, sa * r_in)),
        ))
    for i in range(segs):
        j = (i + 1) % segs
        a0, a1, a2, a3 = ring_v[i]
        b0, b1, b2, b3 = ring_v[j]
        bm.faces.new((a0, a1, b1, b0))
        bm.faces.new((a1, a2, b2, b1))
        bm.faces.new((a2, a3, b3, b2))
        bm.faces.new((a3, a0, b0, b3))
    b_mesh = bpy.data.meshes.new("HollowBarrel")
    bm.to_mesh(b_mesh)
    bm.free()
    barrel = bpy.data.objects.new("Barrel", b_mesh)
    bpy.context.collection.objects.link(barrel)
    barrel.data.materials.append(mat_anodized)
    add_bevel(barrel, 0.008, 2)

    # Knurled grip ribs around barrel
    for i in range(36):
        a = (2.0 * math.pi * i) / 36.0
        bpy.ops.mesh.primitive_cube_add(size=1.0)
        rib = bpy.context.active_object
        rib.scale = (0.025, 0.36, 0.025)
        bpy.ops.object.transform_apply(scale=True)
        rib.location = (math.cos(a) * 0.96, 0.24, math.sin(a) * 0.96)
        rib.rotation_euler = (0, -a, 0)
        rib.data.materials.append(mat_anodized)

    # Thin brass & amber accent ring inside barrel
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.74, minor_radius=0.014,
        major_segments=64, minor_segments=12,
        location=(0, -0.08, 0), rotation=(math.radians(90), 0, 0)
    )
    brass_ring = bpy.context.active_object
    brass_ring.data.materials.append(mat_brass)

    # Glowing amber light core behind the iris (strict 1-accent-color!)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.38, minor_radius=0.025,
        major_segments=64, minor_segments=16,
        location=(0, 0.42, 0), rotation=(math.radians(90), 0, 0)
    )
    amber_core = bpy.context.active_object
    amber_core.data.materials.append(mat_amber)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.55, location=(0, 0.45, 0))
    glass_elem = bpy.context.active_object
    glass_elem.scale = (1.0, 0.22, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    glass_elem.data.materials.append(mat_glass)
    for p in glass_elem.data.polygons:
        p.use_smooth = True

    # 2. 6 Overlapping Titanium Iris Blades
    num_blades = 6
    for i in range(num_blades):
        a = (2.0 * math.pi * i) / num_blades
        pivot = bpy.data.objects.new(f"IrisPivot_{i}", None)
        bpy.context.collection.objects.link(pivot)
        pivot.location = (math.cos(a) * 0.66, -0.02 + i * 0.008, math.sin(a) * 0.66)

        bpy.ops.mesh.primitive_cube_add(size=1.0)
        blade = bpy.context.active_object
        blade.name = f"IrisBlade_{i}"
        blade.scale = (0.58, 0.006, 0.34)
        bpy.ops.object.transform_apply(scale=True)
        # Offset so pivot is at one end of the blade
        blade.location = (-0.26, 0.0, -0.10)
        blade.data.materials.append(mat_titanium)
        add_bevel(blade, 0.0025, 2)
        blade.parent = pivot

        # Animate blade swing around Y:
        # Frame 1 & 105: closed down (tight aperture)
        # Frame 35..70: wide open (f/1.4)
        closed_ang = a + math.radians(15)
        open_ang = a + math.radians(64)
        for f, rot_y in [(1, closed_ang), (10, closed_ang), (35, open_ang), (70, open_ang), (94, closed_ang), (105, closed_ang)]:
            pivot.rotation_euler = (0.0, rot_y, 0.0)
            pivot.keyframe_insert(data_path="rotation_euler", frame=f)

    # 3. Studio slate floor
    bpy.ops.mesh.primitive_plane_add(size=16.0, location=(0, 0, -1.05))
    floor = bpy.context.active_object
    floor.data.materials.append(make_metal("SlateFloor", (0.03, 0.035, 0.05), roughness=0.28, metallic=0.25, scale=8.0))


def setup_lighting_and_camera(scene):
    # Warm Key
    bpy.ops.object.light_add(type="AREA", location=(-2.4, -2.2, 2.3))
    key = bpy.context.active_object
    key.data.energy = 450
    key.data.size = 2.0
    key.data.color = (1.0, 0.88, 0.72)
    key.rotation_euler = Euler((math.radians(52), 0, math.radians(-42)), "XYZ")

    # Cool Cyan Rim
    bpy.ops.object.light_add(type="AREA", location=(2.5, 1.6, 1.9))
    rim = bpy.context.active_object
    rim.data.energy = 580
    rim.data.size = 1.5
    rim.data.color = (0.45, 0.85, 1.0)
    rim.rotation_euler = Euler((math.radians(60), 0, math.radians(128)), "XYZ")

    # Amber backlight inside barrel
    bpy.ops.object.light_add(type="POINT", location=(0, 0.55, 0))
    core_l = bpy.context.active_object
    core_l.data.energy = 90
    core_l.data.color = (1.0, 0.75, 0.2)
    core_l.data.shadow_soft_size = 0.2

    target = bpy.data.objects.new("CamTarget", None)
    bpy.context.collection.objects.link(target)
    target.location = (0, 0.0, 0)

    bpy.ops.object.camera_add(location=(1.35, -2.55, -0.25))
    cam = bpy.context.active_object
    scene.camera = cam
    cam.data.lens = 50
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = target
    cam.data.dof.aperture_fstop = 2.2

    track = cam.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    # 3-cut choreographed camera (seamless loop 1 == 105):
    # 1..36: 3/4 Hero push-in as iris opens
    # 37..72: Snap-cut to extreme grazing macro on titanium blades + glass
    # 73..105: Snap-cut back to hero pull-out as iris snaps shut
    keyframes = [
        (1,   (1.35, -2.55, -0.25), 50),
        (36,  (0.75, -1.95,  0.15), 56),
        (37,  (-1.15, -1.25, 0.22), 72),
        (72,  (-0.85, -1.45, 0.35), 68),
        (73,  (0.95, -2.25,  0.25), 54),
        (105, (1.35, -2.55, -0.25), 50),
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
    build_lens_aperture()
    setup_lighting_and_camera(scene)

    scene.frame_set(52)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = OUT_STILL
    bpy.ops.render.render(write_still=True)

    scene.render.filepath = os.path.join(FRAMES_DIR, "frame_")
    bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    main()
