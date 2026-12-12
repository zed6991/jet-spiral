import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

OUT_DIR = r"C:\Users\User\jet spiral type video\blender_test"
os.makedirs(OUT_DIR, exist_ok=True)
OUT_MP4 = os.path.join(OUT_DIR, "blender_demo.mp4")
OUT_STILL = os.path.join(OUT_DIR, "preview.png")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render(scene):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    configured = False
    for device_type in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = device_type
            prefs.get_devices()
            devices = [d for d in prefs.devices if d.type == device_type]
            if devices:
                for d in prefs.devices:
                    d.use = (d.type == device_type)
                scene.cycles.device = "GPU"
                configured = True
                print(f"Using Cycles {device_type}: {[d.name for d in devices]}")
                break
        except Exception as e:
            print(f"{device_type} unavailable: {e}")
    if not configured:
        scene.cycles.device = "CPU"
        print("Falling back to CPU")

    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 4

    # Motion blur
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.45

    # Resolution & FPS (9:16 Shorts)
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 90  # 3.0 seconds at 30fps

    # Color management (AgX)
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.25


def setup_world(scene):
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.35

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.015, 0.018, 0.028, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.06, 0.08, 0.13, 1.0)

    nt.links.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def make_brushed_metal(name, base_color, roughness=0.22, metallic=0.95, scale=40.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale * 0.12, scale)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 6.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (roughness * 0.7, roughness * 0.7, roughness * 0.7, 1.0)
    ramp.color_ramp.elements[1].position = 0.75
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


def make_emissive(name, color, strength=12.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1.0)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_spinner_spiral_mat():
    mat = bpy.data.materials.new("SpinnerSpiral")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Metallic"].default_value = 0.15
    bsdf.inputs["Roughness"].default_value = 0.18
    bsdf.inputs["Coat Weight"].default_value = 0.6

    # Procedural Archimedean spiral using Object X,Y
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # r = sqrt(x^2 + z^2) since spinner axis is Y
    mul_x = nt.nodes.new("ShaderNodeMath")
    mul_x.operation = "MULTIPLY"
    nt.links.new(sep.outputs["X"], mul_x.inputs[0])
    nt.links.new(sep.outputs["X"], mul_x.inputs[1])

    mul_z = nt.nodes.new("ShaderNodeMath")
    mul_z.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Z"], mul_z.inputs[0])
    nt.links.new(sep.outputs["Z"], mul_z.inputs[1])

    add_r2 = nt.nodes.new("ShaderNodeMath")
    add_r2.operation = "ADD"
    nt.links.new(mul_x.outputs["Value"], add_r2.inputs[0])
    nt.links.new(mul_z.outputs["Value"], add_r2.inputs[1])

    sqrt_r = nt.nodes.new("ShaderNodeMath")
    sqrt_r.operation = "SQRT"
    nt.links.new(add_r2.outputs["Value"], sqrt_r.inputs[0])

    atan = nt.nodes.new("ShaderNodeMath")
    atan.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Z"], atan.inputs[0])
    nt.links.new(sep.outputs["X"], atan.inputs[1])

    # phase = r * 14.0 + atan / (2*pi) * 1.0 -> fract -> step
    mul_r = nt.nodes.new("ShaderNodeMath")
    mul_r.operation = "MULTIPLY"
    mul_r.inputs[1].default_value = 4.2
    nt.links.new(sqrt_r.outputs["Value"], mul_r.inputs[0])

    div_ang = nt.nodes.new("ShaderNodeMath")
    div_ang.operation = "DIVIDE"
    div_ang.inputs[1].default_value = 2.0 * math.pi
    nt.links.new(atan.outputs["Value"], div_ang.inputs[0])

    add_ph = nt.nodes.new("ShaderNodeMath")
    add_ph.operation = "ADD"
    nt.links.new(mul_r.outputs["Value"], add_ph.inputs[0])
    nt.links.new(div_ang.outputs["Value"], add_ph.inputs[1])

    fract = nt.nodes.new("ShaderNodeMath")
    fract.operation = "FRACT"
    nt.links.new(add_ph.outputs["Value"], fract.inputs[0])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.95, 0.96, 0.98, 1.0)
    ramp.color_ramp.elements[1].position = 0.28
    ramp.color_ramp.elements[1].color = (0.03, 0.035, 0.045, 1.0)

    nt.links.new(fract.outputs["Value"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_bevel_and_smooth(obj, width=0.006, segments=3):
    bpy.context.view_layer.objects.active = obj
    for p in obj.data.polygons:
        p.use_smooth = True
    bev = obj.modifiers.new("Bevel", "BEVEL")
    bev.width = width
    bev.segments = segments
    bev.limit_method = "ANGLE"


def build_turbine():
    mat_titanium = make_brushed_metal("Titanium", (0.58, 0.61, 0.66), roughness=0.20, metallic=0.96)
    mat_dark_cowl = make_brushed_metal("DarkCowl", (0.10, 0.11, 0.14), roughness=0.28, metallic=0.88)
    mat_copper = make_brushed_metal("Copper", (0.85, 0.45, 0.22), roughness=0.18, metallic=0.98)
    mat_spiral = make_spinner_spiral_mat()
    mat_glow = make_emissive("AmberGlow", (1.0, 0.55, 0.12), strength=14.0)

    # Root empty for rotor spin (axis = Y)
    rotor = bpy.data.objects.new("Rotor", None)
    bpy.context.collection.objects.link(rotor)

    # 1. Spinner cone
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=0.28, radius2=0.02, depth=0.45, location=(0, -0.22, 0), rotation=(math.radians(90), 0, 0))
    spinner = bpy.context.active_object
    spinner.name = "Spinner"
    spinner.data.materials.append(mat_spiral)
    add_bevel_and_smooth(spinner, 0.008, 3)
    spinner.parent = rotor

    # 2. Rotor hub
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.30, depth=0.35, location=(0, 0.12, 0), rotation=(math.radians(90), 0, 0))
    hub = bpy.context.active_object
    hub.name = "Hub"
    hub.data.materials.append(mat_titanium)
    add_bevel_and_smooth(hub, 0.006, 2)
    hub.parent = rotor

    # 3. 18 Swept fan blades (clean radial layout via per-blade pivot)
    num_blades = 18
    for i in range(num_blades):
        ang = (2.0 * math.pi * i) / num_blades
        pivot = bpy.data.objects.new(f"BladePivot_{i:02d}", None)
        bpy.context.collection.objects.link(pivot)
        pivot.rotation_euler = (0.0, ang, 0.0)
        pivot.parent = rotor

        bpy.ops.mesh.primitive_cube_add(size=1.0)
        blade = bpy.context.active_object
        blade.name = f"Blade_{i:02d}"
        blade.scale = (0.016, 0.15, 0.52)
        bpy.ops.object.transform_apply(scale=True)

        twist = blade.modifiers.new("Twist", "SIMPLE_DEFORM")
        twist.deform_method = "TWIST"
        twist.deform_axis = "Z"
        twist.angle = math.radians(24)

        blade.location = (0.0, 0.06, 0.53)
        blade.rotation_euler = (0.0, 0.0, math.radians(28))
        blade.data.materials.append(mat_titanium)
        add_bevel_and_smooth(blade, 0.004, 2)
        blade.parent = pivot

    # 4. Inner copper stator / glow core behind fan
    bpy.ops.mesh.primitive_torus_add(major_radius=0.58, minor_radius=0.045, major_segments=64, minor_segments=20, location=(0, 0.42, 0), rotation=(math.radians(90), 0, 0))
    coil = bpy.context.active_object
    coil.data.materials.append(mat_copper)
    for p in coil.data.polygons:
        p.use_smooth = True

    bpy.ops.mesh.primitive_torus_add(major_radius=0.45, minor_radius=0.018, major_segments=64, minor_segments=16, location=(0, 0.36, 0), rotation=(math.radians(90), 0, 0))
    glow_ring = bpy.context.active_object
    glow_ring.data.materials.append(mat_glow)

    # 5. Outer cowling with 90-deg cutaway (built as 270-deg lathe/extruded arc)
    bm = bmesh.new()
    segs = 60
    start_a = math.radians(20)
    end_a = math.radians(295)
    r_in, r_out = 0.84, 0.96
    y0, y1 = -0.22, 0.72
    verts_ring = []
    for i in range(segs + 1):
        a = start_a + (end_a - start_a) * (i / segs)
        ca, sa = math.cos(a), math.sin(a)
        v1 = bm.verts.new((ca * r_in, y0, sa * r_in))
        v2 = bm.verts.new((ca * r_out, y0, sa * r_out))
        v3 = bm.verts.new((ca * r_out, y1, sa * r_out))
        v4 = bm.verts.new((ca * r_in, y1, sa * r_in))
        verts_ring.append((v1, v2, v3, v4))
    for i in range(segs):
        a0, a1, a2, a3 = verts_ring[i]
        b0, b1, b2, b3 = verts_ring[i + 1]
        bm.faces.new((a0, a1, b1, b0))
        bm.faces.new((a1, a2, b2, b1))
        bm.faces.new((a2, a3, b3, b2))
        bm.faces.new((a3, a0, b0, b3))
    # Cap ends of cutaway
    bm.faces.new(verts_ring[0][::-1])
    bm.faces.new(verts_ring[-1])
    mesh = bpy.data.meshes.new("CowlingMesh")
    bm.to_mesh(mesh)
    bm.free()
    cowl = bpy.data.objects.new("Cowling", mesh)
    bpy.context.collection.objects.link(cowl)
    cowl.data.materials.append(mat_dark_cowl)
    add_bevel_and_smooth(cowl, 0.012, 3)

    # 6. Flange bolts along front lip (where cowl exists)
    for i in range(14):
        a = start_a + (end_a - start_a) * ((i + 0.5) / 14.0)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.022, depth=0.03, location=(math.cos(a) * 0.90, y0 - 0.01, math.sin(a) * 0.90), rotation=(math.radians(90), 0, 0))
        bolt = bpy.context.active_object
        bolt.data.materials.append(mat_titanium)

    # 7. Studio floor
    bpy.ops.mesh.primitive_plane_add(size=18.0, location=(0, 0, -1.02))
    floor = bpy.context.active_object
    floor.data.materials.append(make_brushed_metal("StudioFloor", (0.04, 0.045, 0.055), roughness=0.38, metallic=0.15, scale=8.0))

    # Animate rotor spin: accelerates smoothly
    rotor.rotation_euler = (0, 0, 0)
    rotor.keyframe_insert(data_path="rotation_euler", frame=1)
    rotor.rotation_euler = (0, math.radians(900), 0)
    rotor.keyframe_insert(data_path="rotation_euler", frame=90)


def setup_lighting_and_camera(scene):
    # Key warm softbox
    bpy.ops.object.light_add(type="AREA", location=(-2.4, -2.2, 2.6))
    key = bpy.context.active_object
    key.data.energy = 420
    key.data.size = 2.2
    key.data.color = (1.0, 0.94, 0.86)
    key.rotation_euler = Euler((math.radians(52), 0, math.radians(-42)), "XYZ")

    # Cool rim light
    bpy.ops.object.light_add(type="AREA", location=(2.6, 1.8, 2.0))
    rim = bpy.context.active_object
    rim.data.energy = 520
    rim.data.size = 1.6
    rim.data.color = (0.62, 0.80, 1.0)
    rim.rotation_euler = Euler((math.radians(60), 0, math.radians(128)), "XYZ")

    # Subtle fill
    bpy.ops.object.light_add(type="AREA", location=(2.0, -2.8, 0.4))
    fill = bpy.context.active_object
    fill.data.energy = 110
    fill.data.size = 3.0
    fill.data.color = (0.75, 0.84, 1.0)
    fill.rotation_euler = Euler((math.radians(82), 0, math.radians(34)), "XYZ")

    # Focus target
    target = bpy.data.objects.new("CamTarget", None)
    bpy.context.collection.objects.link(target)
    target.location = (0.05, 0.02, 0.0)

    # Camera
    bpy.ops.object.camera_add(location=(1.45, -2.05, -0.35))
    cam = bpy.context.active_object
    scene.camera = cam
    cam.data.lens = 50
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = target
    cam.data.dof.aperture_fstop = 2.4

    track = cam.constraints.new(type="TRACK_TO")
    track.target = target
    track.track_axis = "TRACK_NEGATIVE_Z"
    track.up_axis = "UP_Y"

    # Smooth orbital push-in (low 3/4 cutaway -> centered hero)
    cam.location = (2.05, -2.85, -0.55)
    cam.keyframe_insert(data_path="location", frame=1)
    cam.location = (1.20, -3.05, 0.35)
    cam.keyframe_insert(data_path="location", frame=45)
    cam.location = (-0.70, -2.75, 0.55)
    cam.keyframe_insert(data_path="location", frame=90)


def main():
    clear_scene()
    scene = bpy.context.scene
    setup_render(scene)
    setup_world(scene)
    build_turbine()
    setup_lighting_and_camera(scene)

    # 1. Render preview still at frame 45
    scene.frame_set(45)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = OUT_STILL
    bpy.ops.render.render(write_still=True)
    print(f"Saved preview still: {OUT_STILL}")

    # 2. Render PNG sequence for crisp FFmpeg encode
    frames_dir = os.path.join(OUT_DIR, "frames")
    os.makedirs(frames_dir, exist_ok=True)
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.join(frames_dir, "frame_")
    bpy.ops.render.render(animation=True)
    print(f"Rendered frames to: {frames_dir}")


if __name__ == "__main__":
    main()
