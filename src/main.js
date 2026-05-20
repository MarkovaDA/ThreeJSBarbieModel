import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const container = document.getElementById('canvas-container');

// ——— Сцена ———
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);
scene.fog = new THREE.Fog(0x1a1a2e, 8, 25);

// ——— Камера ———
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(3, 2.5, 5);

// ——— Рендерер ———
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

// ——— Управление камерой ———
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);

// ——— Освещение ———

// Мягкий общий свет (заполняет тени)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambientLight);

// Небо / земля — естественный градиент
const hemisphereLight = new THREE.HemisphereLight(0xb8c6ff, 0x3d2b1f, 0.5);
hemisphereLight.position.set(0, 10, 0);
scene.add(hemisphereLight);

// Основной направленный свет («солнце») с тенями
const directionalLight = new THREE.DirectionalLight(0xfff5e6, 1.2);
directionalLight.position.set(5, 8, 4);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.set(2048, 2048);
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 30;
directionalLight.shadow.camera.left = -8;
directionalLight.shadow.camera.right = 8;
directionalLight.shadow.camera.top = 8;
directionalLight.shadow.camera.bottom = -8;
directionalLight.shadow.bias = -0.0005;
scene.add(directionalLight);

// Дополнительный заполняющий свет с противоположной стороны
const fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.35);
fillLight.position.set(-4, 3, -3);
scene.add(fillLight);

// Точечный акцентный свет
const pointLight = new THREE.PointLight(0xff88cc, 0.6, 12);
pointLight.position.set(-2, 3, 2);
pointLight.castShadow = true;
scene.add(pointLight);

// Визуализация источников света (опционально, для отладки)
const lightHelper = new THREE.DirectionalLightHelper(directionalLight, 0.4);
// scene.add(lightHelper);

// ——— Объекты сцены (чтобы было видно свет) ———

// Пол
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({
    color: 0x2d2d44,
    roughness: 0.85,
    metalness: 0.05,
  })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Подиум (нужен до подгонки персонажа по высоте)
const podium = new THREE.Mesh(
  new THREE.CylinderGeometry(0.8, 0.9, 0.15, 32),
  new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.2,
  })
);
podium.position.y = 0.075;
podium.receiveShadow = true;
podium.castShadow = true;
scene.add(podium);

/** Модели по силуэту напоминают куклу: Quaternius (CC0 на Poly Pizza) и «женщина в платье». Оригинальный образ Barbie возможен только с вашего файла или лицензии. */
const CHARACTER_MODELS = {
  barbie: '/models/barbie__doll.glb',
  animated: '/models/quaternius_animated_woman.glb',
  animated2: '/models/quaternius_animated_woman_v2.glb',
  dress: '/models/woman.glb',
};

const MODEL_PARAM = new URLSearchParams(location.search).get('model');
const selectedModelUrl =
  (MODEL_PARAM && CHARACTER_MODELS[MODEL_PARAM]) || CHARACTER_MODELS.barbie;

function createFallbackFigure() {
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

/**
 * Ставим модель на подиум: масштаб по высоте, центр по XZ, нижняя грань на верх столбика.
 */
function fitFigureOnPodium(model, podiumMesh, targetHeight = 1.65) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  const s = targetHeight / Math.max(size.y, 1e-6);
  model.scale.setScalar(s);

  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  box2.getCenter(center);

  const h = podiumMesh.geometry.parameters?.height ?? 0.15;
  const podiumTopY = podiumMesh.position.y + h * 0.5;

  model.position.set(-center.x, podiumTopY - box2.min.y, -center.z);
}

function createShadowCastingCopy(modelScene) {
  const model = modelScene.clone(true);
  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return model;
}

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

function applyBarbieOutfitLook(model) {
  let changedByName = 0;

  model.traverse((obj) => {
    if (!obj.isMesh) return;

    const materials = toMaterialArray(obj.material);
    materials.forEach((mat) => {
      if (!mat || !mat.isMeshStandardMaterial) return;

      if (isOutfitMaterial(mat)) {
        mat.color.set(0xff5db1);
        mat.roughness = 0.35;
        mat.metalness = 0.08;
        mat.needsUpdate = true;
        changedByName += 1;
      }
    });
  });

  // Fallback: если имена материалов неинформативные, слегка тонируем ткани без текстур.
  if (changedByName === 0) {
    model.traverse((obj) => {
      if (!obj.isMesh) return;

      const materials = toMaterialArray(obj.material);
      materials.forEach((mat) => {
        if (!mat || !mat.isMeshStandardMaterial) return;
        if (mat.map) return;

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

let figureRoot = createFallbackFigure();
scene.add(figureRoot);
const lockedFigurePosition = figureRoot.position.clone();

/** @type {THREE.AnimationMixer | null} */
let figureMixer = null;

const gltfLoader = new GLTFLoader();

function loadFigureFromUrl(url) {
  figureMixer = null;
  gltfLoader.load(
    url,
    (gltf) => {
      const model = createShadowCastingCopy(gltf.scene);
      applyBarbieOutfitLook(model);

      if (Array.isArray(gltf.animations) && gltf.animations.length > 0) {
        figureMixer = null;
      }

      fitFigureOnPodium(model, podium, 1.65);
      lockedFigurePosition.copy(model.position);

      scene.remove(figureRoot);
      figureRoot = model;
      scene.add(figureRoot);
    },
    undefined,
    (error) => {
      console.warn(`Не удалось загрузить ${url}, остаётся заглушка.`, error);
    }
  );
}

loadFigureFromUrl(selectedModelUrl);

// ——— Анимационный цикл ———
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  clock.getDelta();
  if (figureRoot) {
    figureRoot.position.x = lockedFigurePosition.x;
    figureRoot.position.z = lockedFigurePosition.z;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ——— Ресайз окна ———
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
