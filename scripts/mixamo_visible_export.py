"""
FBX для Mixamo: один меш, ~170 см, центр в начале координат, стопы на уровне Y=0.
blender --background --python mixamo_visible_export.py -- <input.glb> <output.fbx>
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if not bpy.context.window_manager.windows:
        bpy.ops.wm.window_new()


def import_glb(path: str):
    bpy.ops.import_scene.gltf(filepath=path)


def mesh_objects():
    return [o for o in bpy.data.objects if o.type == "MESH"]


def remove_non_mesh():
    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            bpy.data.objects.remove(obj, do_unlink=True)


def world_bounds(objects):
    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    for obj in objects:
        for corner in obj.bound_box:
            world = obj.matrix_world @ Vector(corner)
            min_v.x = min(min_v.x, world.x)
            min_v.y = min(min_v.y, world.y)
            min_v.z = min(min_v.z, world.z)
            max_v.x = max(max_v.x, world.x)
            max_v.y = max(max_v.y, world.y)
            max_v.z = max(max_v.z, world.z)
    return min_v, max_v


def join_all_meshes():
    meshes = mesh_objects()
    if not meshes:
        raise RuntimeError("Нет mesh-объектов")

    if len(meshes) == 1:
        return meshes[0]

    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


def normalize_object(obj, target_height=1.7):
    """Центр в (0,0,0), высота target_height м, нижняя точка на Y=0 (Blender Z-up после glTF)."""
    bpy.context.view_layer.update()

    min_v, max_v = world_bounds([obj])
    center = (min_v + max_v) / 2
    size = max_v - min_v

    # glTF в Blender: обычно Z — высота персонажа
    height = max(size.z, 1e-6)
    scale = target_height / height

    obj.location -= center
    obj.scale *= scale
    bpy.context.view_layer.update()

    min_v, max_v = world_bounds([obj])
    obj.location.z -= min_v.z
    bpy.context.view_layer.update()


def export_fbx(path: str, obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.fbx(
        filepath=path,
        use_selection=True,
        object_types={"MESH"},
        add_leaf_bones=False,
        bake_anim=False,
        apply_scale_options="FBX_SCALE_ALL",
        axis_forward="-Z",
        axis_up="Y",
        path_mode="COPY",
        embed_textures=True,
    )


def main():
    if "--" not in sys.argv:
        raise SystemExit("Аргументы: input.glb output.fbx")
    args = sys.argv[sys.argv.index("--") + 1 :]
    input_glb = str(Path(args[0]).resolve())
    output_fbx = str(Path(args[1]).resolve())
    Path(output_fbx).parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    import_glb(input_glb)
    remove_non_mesh()
    obj = join_all_meshes()
    normalize_object(obj, target_height=1.7)

    min_v, max_v = world_bounds([obj])
    print(f"Bounds min={min_v}, max={max_v}")

    export_fbx(output_fbx, obj)
    print(f"OK: {output_fbx}")


if __name__ == "__main__":
    main()
