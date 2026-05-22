import * as THREE from 'three';

const FACE_TEXTURE_URL = '/models/material_0.png';

/** Порядок мешей в объединённом GLB (совпадает с walking_barbie) */
const SILKSTONE_MESH_ORDER = [
  'Bodice_Fabric_Black_0',
  'Shoulder_Ribbon_Fabric_Black_0',
  'Skirt_Fabric_Black_0',
  'Belt_Fabric_Black_0',
  'Bicep_Barbie_0',
  'Boots_Silkie_Art_Boots_0',
  'Bust_Barbie_0',
  'Elbow_Barbie_0',
  'Forearm_Barbie_0',
  'Hands_Barbie_Art_Arm_0',
  'Head_Barbie_Art_Head_0',
  'Knee_Barbie_0',
  'Midriff_Barbie_0',
  'Pelvis_Barbie_0',
  'Shin_Barbie_0',
  'Thigh_Barbie_0',
  'Hair_Hair_0',
];

/** Число индексов каждого меша в объединённом GLB (порядок слияния) */
const SILKSTONE_INDEX_COUNTS = [
  9384, 9888, 21516, 2880, 5952, 8352, 13392, 1776, 10560, 27024, 21996, 1776,
  7920, 12660, 11544, 10392, 67833,
];

/** Палитра Barbie: кожа, волосы, платье, акценты */
export const CHARACTER_COLORS = {
  skin: 0xf5d4c8,
  skinWarm: 0xeeb8a8,
  hair: 0xd4a85c,
  hairHighlight: 0xf0d090,
  dress: 0xff5db1,
  dressDeep: 0xe8489a,
  fabricBlack: 0x1c1c24,
  boots: 0xf8f4f0,
  lips: 0xe87898,
  eyes: 0x4a90c4,
};

function toMaterialArray(material) {
  if (!material) return [];
  return Array.isArray(material) ? material : [material];
}

function ensureStandardMaterial(mat) {
  if (!mat) return null;
  if (mat.isMeshStandardMaterial) return mat;

  const standard = new THREE.MeshStandardMaterial({
    name: mat.name,
    color: mat.color?.clone() ?? new THREE.Color(CHARACTER_COLORS.skin),
    map: mat.map ?? null,
    normalMap: mat.normalMap ?? null,
    emissiveMap: mat.emissiveMap ?? null,
    emissive: mat.emissive?.clone() ?? new THREE.Color(0x000000),
    roughness: mat.roughness ?? 0.55,
    metalness: mat.metalness ?? 0.05,
    transparent: mat.transparent ?? false,
    opacity: mat.opacity ?? 1,
    side: mat.side ?? THREE.FrontSide,
  });
  if (mat.map) {
    standard.map.colorSpace = THREE.SRGBColorSpace;
  }
  mat.dispose?.();
  return standard;
}

/**
 * @param {'skin'|'hair'|'outfit'|'fabricBlack'|'boots'|'face'|'default'} kind
 */
export function classifyCharacterPart(mat, meshName = '') {
  const matName = (mat?.name || '').toLowerCase();
  const mesh = (meshName || '').toLowerCase();
  const name = `${matName} ${mesh}`;

  if (
    matName.includes('art_head') ||
    matName.includes('barbie_art_head') ||
    mesh.includes('art_head')
  ) {
    return 'face';
  }

  if (
    name.includes('lip') ||
    name.includes('mouth') ||
    name.includes('rouge')
  ) {
    return 'lips';
  }

  if (
    name.includes('hair') ||
    name.includes('wig') ||
    name.includes('ponytail')
  ) {
    return 'hair';
  }

  if (
    name.includes('boot') ||
    name.includes('shoe') ||
    name.includes('heel')
  ) {
    return 'boots';
  }

  if (
    name.includes('fabric_black') ||
    name.includes('bodice') ||
    name.includes('skirt') ||
    name.includes('belt') ||
    name.includes('ribbon') ||
    (name.includes('fabric') && name.includes('black'))
  ) {
    return 'fabricBlack';
  }

  if (
    name.includes('head') ||
    name.includes('face') ||
    name.includes('art_head')
  ) {
    return 'face';
  }

  if (
    name.includes('eye') ||
    name.includes('lash') ||
    name.includes('brow')
  ) {
    return 'face';
  }

  if (
    name.includes('dress') ||
    name.includes('cloth') ||
    name.includes('clothes') ||
    name.includes('outfit') ||
    name.includes('garment') ||
    name.includes('shirt') ||
    name.includes('top') ||
    name.includes('skirt') ||
    name.includes('fabric')
  ) {
    return 'outfit';
  }

  if (
    name.includes('skin') ||
    name.includes('body') ||
    (name.includes('arm') && !name.includes('art_arm')) ||
    name.includes('leg') ||
    (name.includes('hand') && !name.includes('art_arm')) ||
    name.includes('torso') ||
    (name.includes('barbie') &&
      !name.includes('art_head') &&
      !name.includes('art_arm')) ||
    name.includes('bust') ||
    name.includes('midriff') ||
    name.includes('pelvis') ||
    name.includes('thigh') ||
    name.includes('shin') ||
    name.includes('knee') ||
    name.includes('elbow') ||
    name.includes('forearm') ||
    name.includes('bicep')
  ) {
    return 'skin';
  }

  if (
    name.includes('unamed') ||
    name.includes('unnamed') ||
    name.trim() === 'mesh'
  ) {
    return 'face';
  }

  return 'default';
}

function createFabricTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, '#ff7ec8');
  base.addColorStop(0.5, '#ff5db1');
  base.addColorStop(1, '#e8489a');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.globalAlpha = 0.12;
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const v = ((x + y) % 8) / 8;
      ctx.fillStyle = v > 0.5 ? '#ffffff' : '#c03080';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#ffffff';
  for (let i = -size; i < size * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  return texture;
}

function createSkinTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5d4c8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.4 + Math.random() * 0.8;
    ctx.fillStyle = `rgba(${220 + Math.random() * 20}, ${170 + Math.random() * 30}, ${150 + Math.random() * 25}, 0.06)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function cloneFaceMap(source) {
  if (!source?.isTexture) return null;
  const map = source.clone();
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/**
 * Загружает UV-атлас лица и создаёт процедурные текстуры ткани/кожи.
 * @param {() => void} [onFaceReady] — повторно применить материалы после загрузки PNG.
 */
export function loadCharacterTextures(onFaceReady) {
  const loader = new THREE.TextureLoader();
  const faceMap = loader.load(
    FACE_TEXTURE_URL,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = true;
      onFaceReady?.();
    },
    undefined,
    (err) => console.warn('Текстура лица не загружена:', FACE_TEXTURE_URL, err)
  );
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.flipY = true;

  return {
    faceMap,
    fabricMap: createFabricTexture(),
    skinMap: createSkinTexture(),
  };
}

function applyPinkDressMaterial(mat, textures) {
  mat.map = textures.fabricMap;
  mat.color.setHex(CHARACTER_COLORS.dress);
  mat.roughness = 0.32;
  mat.metalness = 0.1;
  mat.needsUpdate = true;
}

function isHeadMaterial(mat, meshName = '') {
  const matName = (mat?.name || '').toLowerCase();
  const mesh = (meshName || '').toLowerCase();

  return (
    matName.includes('art_head') ||
    matName.includes('barbie_art_head') ||
    mesh.includes('art_head') ||
    mesh.includes('head_barbie')
  );
}

function applyFaceMaterial(mat, textures, { lipBoost = false } = {}) {
  const hadMap = !!mat.map;

  if (hadMap) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.flipY = false;
  } else {
    mat.map = cloneFaceMap(textures.faceMap) ?? textures.faceMap;
    if (mat.map) mat.map.flipY = true;
  }

  mat.color.setHex(0xffffff);
  mat.roughness = 0.4;
  mat.metalness = 0.03;

  if (lipBoost) {
    mat.emissive.setHex(CHARACTER_COLORS.lips);
    mat.emissiveIntensity = 0.18;
  } else {
    mat.emissive?.setHex(0x000000);
    mat.emissiveIntensity = 0;
  }

  mat.needsUpdate = true;
}

function createWalkingHeadMaterial(sourceMat, textures, materialCache) {
  const mat = new THREE.MeshStandardMaterial({ name: 'Barbie_Art_Head' });
  const cached = materialCache?.get('Barbie_Art_Head');
  const sourceMap = sourceMat?.map ?? cached?.map ?? null;

  if (sourceMap) {
    mat.map = sourceMap.clone();
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.flipY = false;
    mat.map.needsUpdate = true;
  } else {
    mat.map = cloneFaceMap(textures.faceMap) ?? textures.faceMap;
    if (mat.map) {
      mat.map.flipY = true;
      mat.map.needsUpdate = true;
    }
  }

  mat.color.setHex(0xffffff);
  mat.roughness = 0.4;
  mat.metalness = 0.03;
  mat.emissive.setHex(CHARACTER_COLORS.lips);
  mat.emissiveIntensity = 0.1;
  mat.needsUpdate = true;
  return mat;
}

function cloneSilkstoneMaterial(mat, textures, meshName = '', materialCache = null) {
  if (isHeadMaterial(mat, meshName)) {
    return createWalkingHeadMaterial(mat, textures, materialCache);
  }

  const cloned = mat.clone();
  const matName = (mat?.name || '').toLowerCase();
  const standard = cloned.isMeshStandardMaterial
    ? cloned
    : ensureStandardMaterial(cloned);

  if (matName.includes('fabric_black')) {
    applyPinkDressMaterial(standard, textures);
    return standard;
  }

  if (standard.map) {
    standard.map = standard.map.clone();
    standard.map.colorSpace = THREE.SRGBColorSpace;
    standard.map.flipY = false;
    standard.map.needsUpdate = true;
    standard.color.setHex(0xffffff);
  }
  standard.needsUpdate = true;
  return standard;
}

/**
 * Собирает меши Silkstone в точном порядке слияния GLB (по числу индексов + имени).
 */
function collectSilkstoneMeshesForWalking(scene) {
  const pool = [];
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry) return;
    const count = obj.geometry.index
      ? obj.geometry.index.count
      : obj.geometry.attributes.position.count;
    pool.push({ mesh: obj, count, name: obj.name || '' });
  });

  const used = new Set();
  const ordered = [];

  SILKSTONE_INDEX_COUNTS.forEach((targetCount, orderIndex) => {
    const expectedName = SILKSTONE_MESH_ORDER[orderIndex];
    const candidates = pool
      .map((entry, index) => ({ ...entry, index }))
      .filter((entry) => !used.has(entry.index) && entry.count === targetCount);

    if (candidates.length === 0) return;

    let pick =
      candidates.find((entry) => entry.name === expectedName) ??
      candidates.find((entry) => entry.name.includes(expectedName.replace(/_\d+$/, ''))) ??
      candidates[0];

    used.add(pick.index);
    ordered.push(pick.mesh);
  });

  return ordered;
}

function applyLookToMaterial(mat, kind, textures, options = {}) {
  mat.flatShading = false;

  switch (kind) {
    case 'face':
      applyFaceMaterial(mat, textures);
      break;
    case 'lips':
      applyFaceMaterial(mat, textures, { lipBoost: true });
      break;
    case 'hair':
      mat.map = null;
      mat.color.setHex(CHARACTER_COLORS.hair);
      mat.roughness = 0.55;
      mat.metalness = 0.12;
      mat.emissive?.setHex(0x000000);
      break;
    case 'outfit':
    case 'fabricBlack':
      applyPinkDressMaterial(mat, textures);
      break;
    case 'boots':
      mat.map = null;
      mat.color.setHex(CHARACTER_COLORS.boots);
      mat.roughness = 0.25;
      mat.metalness = 0.35;
      break;
    case 'skin':
      mat.map = textures.skinMap;
      mat.color.setHex(CHARACTER_COLORS.skin);
      mat.roughness = 0.48;
      mat.metalness = 0.06;
      break;
    default:
      mat.map = textures.skinMap;
      mat.color.setHex(CHARACTER_COLORS.skinWarm);
      mat.roughness = 0.5;
      mat.metalness = 0.06;
      break;
  }

  mat.needsUpdate = true;
}

/**
 * Сохраняет материалы Silkstone (карты и цвета) для идущей модели.
 */
export function captureSilkstoneMaterialCache(scene, cache = new Map()) {
  scene.traverse((obj) => {
    if (!obj.isMesh) return;

    toMaterialArray(obj.material).forEach((mat) => {
      if (!mat?.name || cache.has(mat.name)) return;

      cache.set(mat.name, {
        color: mat.color?.clone() ?? new THREE.Color(CHARACTER_COLORS.skin),
        map: mat.map ?? null,
        normalMap: mat.normalMap ?? null,
        roughness: mat.roughness ?? 0.5,
        metalness: mat.metalness ?? 0.05,
      });
    });
  });

  return cache;
}

function collectSilkstoneMeshesByName(scene) {
  const byName = new Map();
  scene.traverse((obj) => {
    if (obj.isMesh && obj.name) byName.set(obj.name, obj);
  });
  return byName;
}

function resolveSilkstoneMesh(byName, orderedName) {
  if (byName.has(orderedName)) return byName.get(orderedName);

  const base = orderedName.replace(/_\d+$/, '');
  for (const [name, mesh] of byName) {
    if (name === base || name.startsWith(`${base}_`) || name.includes(base)) {
      return mesh;
    }
  }

  return null;
}

/**
 * Находит основной skinned-mesh (объединённый меш Silkstone / Walking).
 */
export function findPrimarySkinnedMesh(root) {
  let best = null;
  let maxVerts = 0;

  root.traverse((obj) => {
    if (!obj.isSkinnedMesh && !obj.isMesh) return;
    const count = obj.geometry?.attributes?.position?.count ?? 0;
    if (count > maxVerts) {
      maxVerts = count;
      best = obj;
    }
  });

  return best;
}

/**
 * Копирует все 17 материалов Silkstone на объединённый меш Walking (те же UV/индексы).
 */
export function assignSilkstoneMaterialsToWalkingMesh(
  targetMesh,
  silkstoneScene,
  textures,
  materialCache = null
) {
  const sources = collectSilkstoneMeshesForWalking(silkstoneScene);

  if (sources.length === 0) return false;

  const groups = [];
  const materials = [];
  let indexOffset = 0;
  let headMaterialIndex = -1;

  sources.forEach((source, orderIndex) => {
    const indexCount = source.geometry.index
      ? source.geometry.index.count
      : source.geometry.attributes.position.count;

    const materialIndex = materials.length;
    if (SILKSTONE_MESH_ORDER[orderIndex] === 'Head_Barbie_Art_Head_0') {
      headMaterialIndex = materialIndex;
    }

    groups.push({
      start: indexOffset,
      count: indexCount,
      materialIndex,
    });
    indexOffset += indexCount;

    toMaterialArray(source.material).forEach((mat) => {
      materials.push(
        cloneSilkstoneMaterial(mat, textures, source.name, materialCache)
      );
    });
  });

  const expectedTotal = SILKSTONE_INDEX_COUNTS.reduce((a, b) => a + b, 0);
  const targetTotal = targetMesh.geometry.index
    ? targetMesh.geometry.index.count
    : 0;

  if (indexOffset !== expectedTotal || targetTotal !== expectedTotal) {
    console.warn(
      `Walking: индексы ${indexOffset}/${expectedTotal}, меш ${targetTotal}.`
    );
  }

  if (groups.length === 0) return false;

  targetMesh.geometry.clearGroups();
  groups.forEach((g) => {
    targetMesh.geometry.addGroup(g.start, g.count, g.materialIndex);
  });

  targetMesh.material = materials.length === 1 ? materials[0] : materials;
  targetMesh.castShadow = true;
  targetMesh.receiveShadow = true;

  if (headMaterialIndex >= 0 && materials[headMaterialIndex]) {
    const headSource = sources.find((m) =>
      toMaterialArray(m.material).some((mat) => isHeadMaterial(mat, m.name))
    );
    const headMat = materials[headMaterialIndex];
    createWalkingHeadMaterial(
      headSource ? toMaterialArray(headSource.material)[0] : null,
      textures,
      materialCache
    );
    Object.assign(headMat, createWalkingHeadMaterial(
      headSource ? toMaterialArray(headSource.material)[0] : null,
      textures,
      materialCache
    ));
    // Fix: don't use Object.assign on Material - replace in array
    materials[headMaterialIndex] = createWalkingHeadMaterial(
      headSource ? toMaterialArray(headSource.material)[0] : null,
      textures,
      materialCache
    );
    targetMesh.material = materials.length === 1 ? materials[0] : materials;
  }

  return groups.length >= SILKSTONE_INDEX_COUNTS.length - 1;
}

/**
 * Назначает текстуры и цвета всем мешам модели.
 * @param {object} [options]
 * @param {Map} [options.materialCache] — материалы Default (Silkstone)
 * @param {string} [options.modelKey] — ключ модели (`barbie` = Walking)
 */
export function applyCharacterLook(model, textures, options = {}) {
  model.traverse((obj) => {
    if (!obj.isMesh) return;

    if (!obj.material) {
      obj.material = new THREE.MeshStandardMaterial({ name: obj.name });
    }

    const materials = toMaterialArray(obj.material).map((mat) => {
      const standard = ensureStandardMaterial(mat);
      const kind = classifyCharacterPart(standard, obj.name);
      applyLookToMaterial(standard, kind, textures, options);
      return standard;
    });

    obj.material = materials.length === 1 ? materials[0] : materials;
  });
}
