"""
OBJ для Mixamo — масштаб в сантиметрах (Mixamo часто «не видит» модель, если она слишком мелкая).
python scripts/export_mixamo_obj.py
"""
from pathlib import Path

import trimesh

ROOT = Path(__file__).resolve().parents[1]
INPUT_GLB = ROOT / "public/models/silkstone_barbie_doll_rigged.glb"

# (имя файла, с волосами?, высота в см)
EXPORT_VARIANTS = [
    ("silkstone_mixamo_upload.obj", True, 1000),
    ("silkstone_mixamo_upload_500.obj", True, 500),
    ("silkstone_mixamo_upload_2000.obj", True, 2000),
    ("silkstone_mixamo_no_hair.obj", False, 170),
]


def load_combined_mesh(include_hair=True):
    scene = trimesh.load(INPUT_GLB, force="scene")
    parts = []
    for name, geom in scene.geometry.items():
        if not include_hair and "hair" in name.lower():
            continue
        parts.append(geom.copy())
    if not parts:
        raise RuntimeError("Не осталось mesh-частей для экспорта")
    return trimesh.util.concatenate(parts)


def prepare_for_mixamo(mesh, target_height_cm):
    verts = mesh.vertices.copy()
    centroid = mesh.centroid
    verts -= centroid

    height = verts[:, 1].max() - verts[:, 1].min()
    if height < 1e-6:
        raise RuntimeError("Нулевая высота модели")

    scale = target_height_cm / height
    verts *= scale
    verts[:, 1] -= verts[:, 1].min()
    mesh.vertices = verts
    return mesh


def main():
    out_dir = ROOT / "public/models"
    print("Mixamo: высота в сантиметрах (Y-up)\n")

    for filename, with_hair, height_cm in EXPORT_VARIANTS:
        mesh = load_combined_mesh(include_hair=with_hair)
        mesh = prepare_for_mixamo(mesh, height_cm)
        path = out_dir / filename
        mesh.export(path)
        label = "с волосами" if with_hair else "без волос"
        print(
            f"{filename} — {label}, {height_cm} см, "
            f"размеры {mesh.extents.round(1)}, {path.stat().st_size // 1024} KB"
        )


if __name__ == "__main__":
    main()
