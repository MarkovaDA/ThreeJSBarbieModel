"""
Конвертация GLB → FBX для Mixamo (запуск через Blender в фоне).
Использование:
  blender --background --python glb_to_fbx.py -- <input.glb> <output_dir>
"""
import sys
from pathlib import Path

import bpy


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(path: str):
    bpy.ops.import_scene.gltf(filepath=path)


def export_fbx(path: str, *, mesh_only: bool):
    object_types = {"MESH"} if mesh_only else {"ARMATURE", "MESH"}
    bpy.ops.export_scene.fbx(
        filepath=path,
        use_selection=False,
        object_types=object_types,
        add_leaf_bones=False,
        bake_anim=False,
        path_mode="COPY",
        embed_textures=True,
    )


def remove_armatures():
    for obj in list(bpy.data.objects):
        if obj.type == "ARMATURE":
            bpy.data.objects.remove(obj, do_unlink=True)


def main():
    argv = sys.argv
    if "--" not in argv:
        raise SystemExit("Нужны аргументы после --: input.glb output_dir")
    args = argv[argv.index("--") + 1 :]
    if len(args) < 2:
        raise SystemExit("Аргументы: input.glb output_dir")

    input_glb = str(Path(args[0]).resolve())
    output_dir = Path(args[1]).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)

    stem = Path(input_glb).stem
    out_rigged = str(output_dir / f"{stem}.fbx")
    out_mesh = str(output_dir / f"{stem}_mesh_only.fbx")

    clear_scene()
    import_glb(input_glb)
    export_fbx(out_rigged, mesh_only=False)
    print(f"OK rigged: {out_rigged}")

    remove_armatures()
    export_fbx(out_mesh, mesh_only=False)
    print(f"OK mesh-only: {out_mesh}")


if __name__ == "__main__":
    main()
