import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CHARACTER_MODELS = {
  barbie: '/models/barbie__doll.glb',
  animated: '/models/quaternius_animated_woman.glb',
  animated2: '/models/quaternius_animated_woman_v2.glb',
  dress: '/models/woman.glb',
};

function toMaterialArray(material) {
  if (!material) return [];
  return Array.isArray(material) ? material : [material];
}

function isOutfitMaterial(mat) {
  const name = (mat.name || '').toLowerCase();
  const hints = [
    'dress',
    'cloth',
    'clothes',
    'outfit',
    'garment',
    'shirt',
    'top',
    'skirt',
    'fabric',
  ];
  return hints.some((part) => name.includes(part));
}

/**
 * Загрузка персонажа, fallback-заглушка, подгонка на подиум, фиксация по XZ.
 */
export class CharacterManager {
  constructor(appScene, podium, options = {}) {
    this._scene = appScene;
    this._podium = podium;
    this._targetHeight = options.targetHeight ?? 1.65;
    this._loader = new GLTFLoader();

    this._root = this._createFallbackFigure();
    this._lockedPosition = this._root.position.clone();
    this._scene.add(this._root);

    const modelKey =
      options.modelKey ??
      new URLSearchParams(location.search).get('model') ??
      'barbie';
    const url =
      CHARACTER_MODELS[modelKey] ?? CHARACTER_MODELS.barbie;

    this.load(url);
  }

  get root() {
    return this._root;
  }

  load(url) {
    this._loader.load(
      url,
      (gltf) => this._onModelLoaded(gltf),
      undefined,
      (error) => {
        console.warn(`Не удалось загрузить ${url}, остаётся заглушка.`, error);
      }
    );
  }

  /** Удерживает модель на месте по горизонтали */
  update() {
    if (!this._root) return;
    this._root.position.x = this._lockedPosition.x;
    this._root.position.z = this._lockedPosition.z;
  }

  _createFallbackFigure() {
    const fallback = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35, 1.2, 8, 16),
      new THREE.MeshStandardMaterial({
        color: 0xff69b4,
        roughness: 0.4,
        metalness: 0.1,
      })
    );
    fallback.position.y = 1.1;
    fallback.castShadow = true;
    fallback.receiveShadow = true;
    return fallback;
  }

  _onModelLoaded(gltf) {
    const model = this._cloneWithShadows(gltf.scene);
    this._applyBarbieOutfitLook(model);
    this._fitOnPodium(model);
    this._lockedPosition.copy(model.position);

    this._scene.remove(this._root);
    this._root = model;
    this._scene.add(this._root);
  }

  _cloneWithShadows(modelScene) {
    const model = modelScene.clone(true);
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return model;
  }

  _fitOnPodium(model) {
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);

    const s = this._targetHeight / Math.max(size.y, 1e-6);
    model.scale.setScalar(s);

    model.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    box2.getCenter(center);

    const h = this._podium.geometry.parameters?.height ?? 0.15;
    const podiumTopY = this._podium.position.y + h * 0.5;

    model.position.set(-center.x, podiumTopY - box2.min.y, -center.z);
  }

  _applyBarbieOutfitLook(model) {
    let changedByName = 0;

    model.traverse((obj) => {
      if (!obj.isMesh) return;

      toMaterialArray(obj.material).forEach((mat) => {
        if (!mat?.isMeshStandardMaterial) return;

        if (isOutfitMaterial(mat)) {
          mat.color.set(0xff5db1);
          mat.roughness = 0.35;
          mat.metalness = 0.08;
          mat.needsUpdate = true;
          changedByName += 1;
        }
      });
    });

    if (changedByName === 0) {
      model.traverse((obj) => {
        if (!obj.isMesh) return;

        toMaterialArray(obj.material).forEach((mat) => {
          if (!mat?.isMeshStandardMaterial || mat.map) return;

          const name = (mat.name || '').toLowerCase();
          if (
            name.includes('skin') ||
            name.includes('face') ||
            name.includes('eye') ||
            name.includes('hair')
          ) {
            return;
          }

          mat.color.lerp(new THREE.Color(0xff69b4), 0.45);
          mat.roughness = Math.min(mat.roughness ?? 0.7, 0.45);
          mat.metalness = Math.min(mat.metalness ?? 0.1, 0.12);
          mat.needsUpdate = true;
        });
      });
    }
  }
}
