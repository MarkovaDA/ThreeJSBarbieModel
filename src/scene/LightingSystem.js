import * as THREE from 'three';

/**
 * Все источники света сцены.
 */
export class LightingSystem {
  constructor(scene) {
    this._ambient = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(this._ambient);

    this._hemisphere = new THREE.HemisphereLight(0xb8c6ff, 0x3d2b1f, 0.5);
    this._hemisphere.position.set(0, 10, 0);
    scene.add(this._hemisphere);

    this._directional = new THREE.DirectionalLight(0xfff5e6, 1.2);
    this._directional.position.set(5, 8, 4);
    this._directional.castShadow = true;
    this._directional.shadow.mapSize.set(2048, 2048);
    this._directional.shadow.camera.near = 0.5;
    this._directional.shadow.camera.far = 30;
    this._directional.shadow.camera.left = -8;
    this._directional.shadow.camera.right = 8;
    this._directional.shadow.camera.top = 8;
    this._directional.shadow.camera.bottom = -8;
    this._directional.shadow.bias = -0.0005;
    scene.add(this._directional);

    this._fill = new THREE.DirectionalLight(0x9ec5ff, 0.35);
    this._fill.position.set(-4, 3, -3);
    scene.add(this._fill);

    this._point = new THREE.PointLight(0xff88cc, 0.6, 12);
    this._point.position.set(-2, 3, 2);
    this._point.castShadow = true;
    scene.add(this._point);

    // Отладочный хелпер (по умолчанию не в сцене)
    this._helper = new THREE.DirectionalLightHelper(this._directional, 0.4);
  }

  /** Включить визуализацию направления основного света */
  showDirectionalHelper(scene) {
    scene.add(this._helper);
  }
}
