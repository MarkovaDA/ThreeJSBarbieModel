import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';

const WALK_CLIP_HINTS = [
  'walk',
  'walking',
  'run',
  'running',
  'jog',
  'stride',
  'move',
  'mixamo',
  'layer0',
];
const NON_WALK_CLIP_HINTS = [
  'static',
  'idle',
  'bind',
  'rest',
  'tpose',
  'pose',
  'sit',
  'death',
  'jump',
];

const CHARACTER_MODELS = {
  barbie: '/models/walking_barbie_with_riggle.glb',
  barbie_silkstone: '/models/silkstone_barbie_doll_rigged.glb',
  barbie_scan: '/models/barbie__doll.glb',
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

    const params = new URLSearchParams(location.search);
    const walkParam = params.get('walk');
    const staticParam = params.get('static');
    const walkFromUrl =
      walkParam !== '0' &&
      walkParam !== 'false' &&
      staticParam !== '1';
    this._walkEnabled = options.walkEnabled ?? walkFromUrl;
    this._loader = new GLTFLoader();
    this._mixer = null;
    this._walkAction = null;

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

  /** Анимация ходьбы + фиксация позиции по горизонтали (без смещения по сцене) */
  update(delta) {
    if (this._mixer) {
      this._mixer.update(delta);
    }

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
    const hasAnimations = Array.isArray(gltf.animations) && gltf.animations.length > 0;
    const model = hasAnimations
      ? this._cloneSkinnedWithShadows(gltf.scene)
      : this._cloneWithShadows(gltf.scene);

    this._applyBarbieOutfitLook(model);
    this._fitOnPodium(model);
    this._lockedPosition.copy(model.position);

    this._scene.remove(this._root);
    this._root = model;
    this._scene.add(this._root);

    this._disposeWalkAnimation();

    if (hasAnimations && this._walkEnabled) {
      const started = this._startWalkAnimation(model, gltf.animations);
      if (!started) {
        const names = gltf.animations.map((c) => c.name).join(', ');
        console.info(
          `В GLB есть клипы (${names}), но нет ходьбы. ` +
            'Silkstone Rigged обычно содержит только "Static" (риг без шага). ' +
            'Для демо ходьбы: http://localhost:5173/?model=animated ' +
            'или добавьте Walk через Mixamo и пересохраните GLB.'
        );
      }
    } else if (this._walkEnabled) {
      console.info(
        'В этой модели нет анимаций. Попробуйте: http://localhost:5173/?model=animated'
      );
    }
  }

  _disposeWalkAnimation() {
    if (this._walkAction) {
      this._walkAction.stop();
      this._walkAction = null;
    }
    if (this._mixer) {
      this._mixer.stopAllAction();
      this._mixer = null;
    }
  }

  _isNonWalkClip(name) {
    const n = name.toLowerCase();
    return NON_WALK_CLIP_HINTS.some((hint) => n.includes(hint));
  }

  _pickWalkClip(animations) {
    const walkClip = animations.find((clip) => {
      const n = clip.name.toLowerCase();
      return WALK_CLIP_HINTS.some((hint) => n.includes(hint));
    });
    if (walkClip) return walkClip;

    const fallback = animations.find((clip) => !this._isNonWalkClip(clip.name));
    if (fallback) return fallback;

    return animations.length === 1 ? animations[0] : null;
  }

  _startWalkAnimation(model, animations) {
    const clip = this._pickWalkClip(animations);
    if (!clip) return false;

    this._mixer = new THREE.AnimationMixer(model);
    this._walkAction = this._mixer.clipAction(clip);
    this._walkAction.setLoop(THREE.LoopRepeat);
    this._walkAction.play();

    console.info(`Анимация ходьбы: "${clip.name}" (всего клипов: ${animations.length})`);
    return true;
  }

  _cloneSkinnedWithShadows(modelScene) {
    const model = cloneSkinnedScene(modelScene);
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return model;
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
