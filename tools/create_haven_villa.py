import bpy, math, os, base64, json
from mathutils import Vector
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "public" / "models"
RENDER_DIR = ROOT / "public" / "renders"
MODEL_DIR.mkdir(parents=True, exist_ok=True)
RENDER_DIR.mkdir(parents=True, exist_ok=True)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

def material(name, color, roughness=0.75, metallic=0.0, transmission=0.0, texture_scale=5.0, bump_strength=0.12):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if "IOR" in bsdf.inputs:
        bsdf.inputs["IOR"].default_value = 1.46
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.18 if transmission == 0 else 0.32
    if texture_scale > 0 and bump_strength > 0:
        texcoord = nodes.new("ShaderNodeTexCoord")
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = texture_scale
        noise.inputs["Detail"].default_value = 4.0
        noise.inputs["Roughness"].default_value = 0.72
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.075
        links.new(texcoord.outputs["Generated"], noise.inputs["Vector"])
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        # Keep Base Color as a glTF-exportable constant; the web shader adds spatial variation.\n    return mat

ivory = material("Ivory limestone", (.72, .69, .61), .84, texture_scale=18, bump_strength=.19)
concrete = material("Board-formed concrete", (.37, .39, .36), .9, texture_scale=12, bump_strength=.24)
teak = material("Natural teak", (.27, .13, .065), .58, texture_scale=4.5, bump_strength=.2)
bronze = material("Bronze metal", (.05, .07, .06), .32, .7)
glass = material("Low-iron glazing", (.22, .42, .44), .12, .08, .62, 0, 0)
water = material("Pool water", (.025, .24, .28), .1, .16, .22, 3.2, .055)
foliage = material("Tropical foliage", (.08, .23, .11), .95, texture_scale=7, bump_strength=.28)
stone = material("Pale limestone paving", (.62, .58, .49), .9, texture_scale=24, bump_strength=.14)

def cube(name, location, dimensions, mat, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Soft architectural arris", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj

def beam(name, start, end, radius, mat):
    direction = Vector(end) - Vector(start)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=radius, depth=direction.length,
                                        location=(Vector(start) + Vector(end)) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    obj.data.materials.append(mat)
    return obj

# Tropical site, limestone arrival court and raised villa podium.
cube("Tropical landscape", (0, 0, -.45), (46, 46, .7), foliage, .25)
cube("Arrival court", (-10, -8, -.02), (10, 17, .16), stone, .12)
cube("Villa podium", (0, 0, -.05), (18, 12, .5), stone, .12)
cube("Pool terrace", (3, -10, .02), (22, 8, .2), stone, .1)
cube("Pool basin", (11, -11, -.3), (9, .65, 6.5), bronze, .1)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=40, y_subdivisions=28, size=1, location=(11, -11, .05))
pool_surface = bpy.context.object
pool_surface.name = "Reflecting pool water"
pool_surface.dimensions = (8.7, 6.2, .035)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
pool_surface.data.materials.append(water)

# Two-storey contemporary villa with cantilevered roof plates.
cube("West limestone core", (-4, 1, 1.65), (7, 8, 3.3), ivory, .08)
cube("Living pavilion", (3, 1, 1.65), (10, 8, 3.3), concrete, .08)
cube("Upper private wing", (-1, 1, 4.45), (10, 6.7, 2.3), ivory, .07)
cube("Floating roof", (0, 1, 3.48), (18, .4, 10.2), bronze, .06)
cube("Upper teak roof", (-1, 1, 5.72), (11, .32, 7.8), teak, .06)
cube("Timber soffit", (2, -3.6, 3.28), (11, .16, 2), teak, .03)
cube("Panoramic glazing", (3, -3.08, 1.8), (9.6, .06, 2.75), glass)
cube("Upper glazing", (-1, -2.42, 4.45), (8.6, .06, 1.75), glass)
for x in [-1.7, .5, 2.7, 4.9, 7.1, 8]:
    cube("Bronze mullion", (x, -3.15, 1.8), (.065, .12, 2.85), bronze)
for i in range(14):
    cube("Teak brise soleil", (-6.3 + i * .38, -3.18, 1.75), (.14, .18, 3), teak)
cube("Cantilevered balcony", (-1, -3.55, 3.55), (9.8, 2.1, .2), stone, .05)
cube("Balcony glass", (-1, -4.55, 4.05), (9.5, .05, .95), glass)
cube("Balcony handrail", (-1, -4.55, 4.55), (9.6, .07, .07), bronze)

# A restrained interior silhouette visible through the glazing.
cube("Living rug", (1, .1, .23), (4.7, 3, .08), stone)
cube("Sectional sofa", (1, -.25, .75), (3.5, .85, .9), ivory, .14)
cube("Coffee table", (3.8, -.35, .58), (1.5, .85, .16), teak, .06)
cube("Dining table", (-2.5, .2, .95), (2.8, 1.15, .16), teak)
cube("Kitchen island", (-4, -1.25, 1.05), (2.3, 1, .9), stone, .08)

# Tropical palms with curved trunks and broad radial fronds.
for palm_index, (tx, ty, height) in enumerate([(-17, -16, 7), (-15, 14, 6), (-9, 17, 6.5),
                       (19, -16, 7.4), (19, 13, 6.6), (8, 18, 5.8)]):
    beam("Palm trunk", (tx, ty, 0), (tx + .25, ty, height), .2, teak)
    crown = bpy.data.objects.new("Palm Crown %02d" % (palm_index + 1), None)
    bpy.context.collection.objects.link(crown)
    crown.location = (tx + .25, ty, height)
    for j in range(9):
        angle = math.tau * j / 9
        length = 2.45 + .28 * math.sin(j * 1.7)
        end = (tx + .25 + math.cos(angle) * length,
               ty + math.sin(angle) * length, height - .92 - .18 * (j % 3))
        frond = beam("Palm frond", (tx + .25, ty, height), end, .055, foliage)
        world_matrix = frond.matrix_world.copy()
        frond.parent = crown
        frond.matrix_world = world_matrix
    for frame, sway in [(1, -.012), (36, .012), (72, -.012), (108, .012), (144, -.012)]:
        crown.rotation_euler.y = sway
        crown.rotation_euler.x = sway * .7
        crown.keyframe_insert(data_path="rotation_euler", frame=frame, group="Gentle palm movement")

# Cinematic hero camera and soft tropical lighting.
world = bpy.data.worlds.new("HAVEN tropical sky") if not bpy.data.worlds else bpy.data.worlds[0]
bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.32, .42, .48, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .55
bpy.ops.object.camera_add(location=(27, -34, 19))
camera = bpy.context.object
camera.name = "HAVEN cinematic hero camera"
camera.data.lens = 48
camera.rotation_euler = (Vector((0, 0, 2)) - camera.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.camera = camera
bpy.ops.object.light_add(type="AREA", location=(2, -3, 18))
key = bpy.context.object
key.data.energy = 5200
key.data.shape = "DISK"
key.data.size = 10
key.rotation_euler = (Vector((0, 0, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()

bpy.ops.object.light_add(type="AREA", location=(-12, 5, 9))
fill = bpy.context.object
fill.name = "Soft sky fill"
fill.data.energy = 1800
fill.data.shape = "DISK"
fill.data.size = 14
fill.rotation_euler = (Vector((0, 0, 2)) - fill.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.light_add(type="AREA", location=(12, 8, 7))
rim = bpy.context.object
rim.name = "Warm garden rim light"
rim.data.energy = 2300
rim.data.color = (1.0, .72, .46)
rim.data.shape = "DISK"
rim.data.size = 9
rim.rotation_euler = (Vector((0, 0, 2)) - rim.location).to_track_quat("-Z", "Y").to_euler()

scene = bpy.context.scene
scene.frame_start, scene.frame_end, scene.render.fps = 1, 144, 24
camera.keyframe_insert(data_path="location", frame=1)
camera.keyframe_insert(data_path="rotation_euler", frame=1)
camera.location = (-25, -30, 16)
camera.rotation_euler = (Vector((0, 0, 2)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.keyframe_insert(data_path="location", frame=144)
camera.keyframe_insert(data_path="rotation_euler", frame=144)
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 1800, 1125
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = str(RENDER_DIR / "haven-villa-preview.png")
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.color_mode = "RGBA"
scene.render.resolution_percentage = 100

# Layered tropical understorey adds depth around the arrival court and pool.
for index in range(34):
    angle = index * 2.399
    radius = 10.5 + (index % 6) * .85
    x, y = math.cos(angle) * radius, math.sin(angle) * radius
    if abs(x) < 8 and -5 < y < 8:
        continue
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8,
                                         radius=.48 + (index % 4) * .12,
                                         location=(x, y, .24))
    shrub = bpy.context.object
    shrub.name = "Layered tropical understorey"
    shrub.scale = (1.0, .82, .62 + (index % 3) * .12)
    shrub.data.materials.append(foliage)

# Subtle bronze reveals articulate the floor-to-ceiling glazing.
for x in [-1.7, .5, 2.7, 4.9, 7.1]:
    cube("Bronze window mullion", (x, -3.13, 1.8), (.045, .12, 2.72), bronze, .012)
for x in [-5.4, -3.9, -2.4, -.9, .6, 2.1]:
    cube("Upper window mullion", (x, -2.47, 4.45), (.045, .1, 1.72), bronze, .012)

bpy.ops.wm.save_as_mainfile(filepath=str(MODEL_DIR / "haven-original-villa.blend"))
bpy.ops.render.render(write_still=True)
# Merge static objects by material to keep draw calls low without losing PBR finishes.
palm_crowns = [obj for obj in scene.objects
               if obj.type == "EMPTY" and obj.name.startswith("Palm Crown")]
palm_fronds = [obj for obj in scene.objects
               if obj.type == "MESH" and obj.parent in palm_crowns]
pool_mesh = next(obj for obj in scene.objects
                 if obj.type == "MESH" and obj.name == "Reflecting pool water")
static_meshes = [obj for obj in scene.objects
                 if obj.type == "MESH" and obj is not pool_mesh and obj not in palm_fronds]
static_by_material = {}
for obj in static_meshes:
    material_slot = next((item for item in obj.data.materials if item is not None), None)
    material_name = material_slot.name if material_slot else stone.name
    static_by_material.setdefault(material_name, []).append(obj)

architecture_meshes = []
for material_name, objects in static_by_material.items():
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    merged = bpy.context.object
    merged.name = "HAVEN Surface - " + material_name
    architecture_meshes.append(merged)

bpy.ops.object.select_all(action="DESELECT")
export_objects = architecture_meshes + [pool_mesh] + palm_crowns + palm_fronds
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = architecture_meshes[0]
bpy.ops.export_scene.gltf(filepath=str(MODEL_DIR / "haven-original-villa.glb"),
                          export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_texcoords=False, export_materials="EXPORT")

# Export a self-contained glTF for the website as well as the binary GLB.
# Embedding the buffer keeps deployment to Vercel as a single static asset.
temporary_gltf = MODEL_DIR / "haven-original-villa-export.gltf"
bpy.ops.export_scene.gltf(filepath=str(temporary_gltf), export_format="GLTF_SEPARATE",
                          use_selection=True, export_apply=True, export_yup=True, export_texcoords=False, export_materials="EXPORT")
gltf = json.loads(temporary_gltf.read_text())

# Assign explicit glTF PBR materials by exported object name. This keeps the
# web asset faithful even when Blender procedural nodes are not glTF-exportable.
material_sources = [ivory, concrete, teak, bronze, glass, water, foliage, stone]
gltf_materials = []
material_indices = {}
for mat in material_sources:
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    base = list(mat.diffuse_color)
    transmission = float(bsdf.inputs["Transmission Weight"].default_value) if "Transmission Weight" in bsdf.inputs else 0.0
    roughness = float(bsdf.inputs["Roughness"].default_value)
    metallic = float(bsdf.inputs["Metallic"].default_value)
    if mat == glass:
        base[3] = 0.58
    elif mat == water:
        base[3] = 0.88
    entry = {
        "name": mat.name,
        "pbrMetallicRoughness": {
            "baseColorFactor": base,
            "metallicFactor": metallic,
            "roughnessFactor": roughness
        }
    }
    extensions = {}
    if transmission > 0:
        extensions["KHR_materials_transmission"] = {"transmissionFactor": transmission}
        extensions["KHR_materials_ior"] = {"ior": 1.46}
        extensions["KHR_materials_clearcoat"] = {"clearcoatFactor": 0.32, "clearcoatRoughnessFactor": 0.12}
    if extensions:
        entry["extensions"] = extensions
    if mat in (glass, water):
        entry["alphaMode"] = "BLEND"
        entry["doubleSided"] = True
    material_indices[mat.name] = len(gltf_materials)
    gltf_materials.append(entry)

gltf["materials"] = gltf_materials
used_extensions = set(gltf.get("extensionsUsed", []))
for name in ("KHR_materials_transmission", "KHR_materials_ior", "KHR_materials_clearcoat"):
    if any(name in material.get("extensions", {}) for material in gltf_materials):
        used_extensions.add(name)
if used_extensions:
    gltf["extensionsUsed"] = sorted(used_extensions)

for node in gltf.get("nodes", []):
    if "mesh" not in node:
        continue
    node_name = node.get("name", "")
    if node_name.startswith("HAVEN Surface - "):
        material_name = node_name.replace("HAVEN Surface - ", "", 1)
    elif node_name == "Reflecting pool water":
        material_name = water.name
    elif node_name.startswith("Palm frond"):
        material_name = foliage.name
    else:
        material_name = teak.name
    material_index = material_indices.get(material_name, material_indices[stone.name])
    for primitive in gltf["meshes"][node["mesh"]]["primitives"]:
        primitive["material"] = material_index

for buffer in gltf.get("buffers", []):
    uri = buffer.get("uri")
    if uri:
        binary_path = MODEL_DIR / uri
        binary = binary_path.read_bytes()
        buffer["uri"] = "data:application/octet-stream;base64," + base64.b64encode(binary).decode("ascii")
        buffer["byteLength"] = len(binary)
        binary_path.unlink(missing_ok=True)
(MODEL_DIR / "haven-original-villa.gltf").write_text(json.dumps(gltf, separators=(",", ":")))
temporary_gltf.unlink(missing_ok=True)
print("HAVEN_BLENDER_EXPORT_COMPLETE")
