"""
FBX → GLB (Blender, фоновый режим).
blender --background --python fbx_to_glb.py -- <input.fbx> <output.glb>
"""
import sys
from pathlib import Path

import bpy


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if not bpy.context.window_manager.windows:
        bpy.ops.wm.window_new()


def main():
    if "--" not in sys.argv:
        raise SystemExit("Аргументы: input.fbx output.glb")
    args = sys.argv[sys.argv.index("--") + 1 :]
    input_fbx = str(Path(args[0]).resolve())
    output_glb = str(Path(args[1]).resolve())
    Path(output_glb).parent.mkdir(parents=True, exist_ok=True)

    clear_scene()
    bpy.ops.import_scene.fbx(filepath=input_fbx)

    bpy.ops.export_scene.gltf(
        filepath=output_glb,
        export_format="GLB",
        export_animations=True,
        export_skins=True,
        export_morph=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"OK: {output_glb}")


if __name__ == "__main__":
    main()
