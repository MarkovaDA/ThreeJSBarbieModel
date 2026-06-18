import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedScene } from 'three/addons/utils/SkeletonUtils.js';
import {
  applyCharacterLook,
  assignSilkstoneMaterialsToWalkingMesh,
  captureSilkstoneMaterialCache,
  findPrimarySkinnedMesh,
  loadCharacterTextures,
} from './CharacterMaterials.js';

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

const DEFAULT_MODEL_KEY = 'barbie_silkstone';
const WALKING_MODEL_KEY = 'barbie';

const ASSET_BASE = import.meta.env.BASE_URL;

const CHARACTER_MODELS = {
  barbie: `${ASSET_BASE}models/walking_barbie_with_riggle.glb`,
  barbie_silkstone: `${ASSET_BASE}models/silkstone_barbie_doll_rigged.glb`,
  barbie_scan: `${ASSET_BASE}models/barbie__doll.glb`,
  animated: `${ASSET_BASE}models/quaternius_animated_woman.glb`,
  animated2: `${ASSET_BASE}models/quaternius_animated_woman_v2.glb`,
  dress: `${ASSET_BASE}models/woman.glb`,
};

/**
 * Загрузка персонажа, fallback-заглушка, подгонка на подиум, фиксация по XZ.
 */
export class CharacterManager {
  constructor(appScene, podium, options = {}) {
    this._scene = appScene;
    this._podium = podium;
    this._targetHeight = options.targetHeight ?? 1.65;
    this._fitVerticalInset = options.fitVerticalInset ?? 0.16;

    this._materialCache = new Map();
    this._silkstoneTemplate = null;
    this._textures = loadCharacterTextures(() => {
      if (!this._root) return;
      if (this._walkingModeActive) {
        this._applyWalkingMaterialsIfNeeded();
      } else {
        applyCharacterLook(this._root, this._textures, this._lookOptions());
      }
    });
    this._loader = new GLTFLoader();
    this._cacheLoader = new GLTFLoader();
    this._loading = options.loadingOverlay ?? null;
    this._loadGeneration = 0;
    this._mixer = null;
    this._walkAction = null;
    this._loadedUrl = null;
    this._walkingModeActive = false;

    const params = new URLSearchParams(location.search);
    this._defaultModelKey =
      options.modelKey ?? params.get('model') ?? DEFAULT_MODEL_KEY;

    this._root = this._createFallbackFigure();
    this._lockedPosition = this._root.position.clone();
    this._scene.add(this._root);

    this._activeModelKey = DEFAULT_MODEL_KEY;
    this._warmSilkstoneMaterialCache();
    this.setMotion(options.motion ?? 'default');
  }

  get root() {
    return this._root;
  }

  _lookOptions() {
    return {
      materialCache: this._materialCache,
      modelKey: this._activeModelKey,
    };
  }

  _storeSilkstoneTemplate(scene) {
    this._silkstoneTemplate = cloneSkinnedScene(scene);
    captureSilkstoneMaterialCache(this._silkstoneTemplate, this._materialCache);
  }

  _warmSilkstoneMaterialCache() {
    const url = CHARACTER_MODELS[DEFAULT_MODEL_KEY];
    this._cacheLoader.load(url, (gltf) => {
      this._storeSilkstoneTemplate(gltf.scene);
      this._applyWalkingMaterialsIfNeeded();
    });
  }

  _applyWalkingMaterialsIfNeeded() {
    if (!this._walkingModeActive || !this._root || !this._silkstoneTemplate) return;

    const mesh = findPrimarySkinnedMesh(this._root);
    if (mesh) {
      assignSilkstoneMaterialsToWalkingMesh(
        mesh,
        this._silkstoneTemplate,
        this._textures
      );
    }
  }

  _applyWalkingLook(model) {
    const mesh = findPrimarySkinnedMesh(model);
    if (mesh && this._silkstoneTemplate) {
      const applied = assignSilkstoneMaterialsToWalkingMesh(
        mesh,
        this._silkstoneTemplate,
        this._textures
      );
      if (applied) return;
    }

    applyCharacterLook(model, this._textures, {
      materialCache: this._materialCache,
      modelKey: WALKING_MODEL_KEY,
    });
  }

  /** Default — Silkstone; Walking — та же модель + анимация из barbie */
  setMotion(motion) {
    if (motion === 'walking') {
      this._loadWalkingMotion();
      return;
    }
    if (motion === 'default' || motion === 'dancing') {
      this._loadByKey(this._defaultModelKey, false);
    }
  }

  _loadByKey(modelKey, walkEnabled) {
    const url =
      CHARACTER_MODELS[modelKey] ?? CHARACTER_MODELS[DEFAULT_MODEL_KEY];
    if (
      !this._walkingModeActive &&
      this._loadedUrl === url &&
      this._walkEnabled === walkEnabled
    ) {
      return;
    }

    this._walkingModeActive = false;
    this._activeModelKey = modelKey;
    this._walkEnabled = walkEnabled;
    this.load(url);
  }

  _loadWalkingMotion() {
    const url = CHARACTER_MODELS[WALKING_MODEL_KEY];

    if (this._walkingModeActive && this._loadedUrl === url) {
      return;
    }

    this._walkingModeActive = true;
    this._activeModelKey = WALKING_MODEL_KEY;
    this._walkEnabled = true;
    this.load(url);
  }

  load(url) {
    this._loadedUrl = url;
    const generation = ++this._loadGeneration;
    this._loading?.show('Loading');

    this._loader.load(
      url,
      (gltf) => {
        if (generation !== this._loadGeneration) return;
        this._loading?.hide();
        this._onModelLoaded(gltf);
      },
      (progress) => {
        if (generation !== this._loadGeneration) return;
        if (progress.total > 0) {
          const ratio = progress.loaded / progress.total;
          this._loading?.setProgress(ratio, 'Loading');
        } else {
          this._loading?.setProgress(null, 'Loading');
        }
      },
      (error) => {
        if (generation !== this._loadGeneration) return;
        this._loading?.hide();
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

  _mountModel(model) {
    this._fitOnPodium(model);
    this._lockedPosition.copy(model.position);
    this._scene.remove(this._root);
    this._root = model;
    this._scene.add(this._root);
  }

  _applyDefaultLook(model, templateScene) {
    const isSilkstone =
      this._defaultModelKey === DEFAULT_MODEL_KEY ||
      this._loadedUrl === CHARACTER_MODELS[DEFAULT_MODEL_KEY];

    if (isSilkstone && templateScene) {
      this._storeSilkstoneTemplate(templateScene);
    }

    applyCharacterLook(model, this._textures, {
      materialCache: this._materialCache,
      modelKey: this._defaultModelKey,
    });
  }

  _onModelLoaded(gltf) {
    const hasAnimations = Array.isArray(gltf.animations) && gltf.animations.length > 0;
    const model = hasAnimations
      ? this._cloneSkinnedWithShadows(gltf.scene)
      : this._cloneWithShadows(gltf.scene);

    if (this._walkingModeActive) {
      this._applyWalkingLook(model);
      this._mountModel(model);
      this._disposeWalkAnimation();

      if (hasAnimations) {
        this._startWalkAnimation(model, gltf.animations);
      }
      return;
    }

    this._applyDefaultLook(model, gltf.scene);
    this._mountModel(model);
    this._disposeWalkAnimation();

    if (hasAnimations && this._walkEnabled) {
      const started = this._startWalkAnimation(model, gltf.animations);
      if (!started) {
        const names = gltf.animations.map((c) => c.name).join(', ');
        console.info(
          `В GLB есть клипы (${names}), но нет ходьбы. ` +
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

    model.position.set(
      -center.x,
      podiumTopY - box2.min.y - this._fitVerticalInset,
      -center.z
    );
  }
}
