import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Перспективная камера и OrbitControls.
 */
export class CameraSystem {
  constructor(domElement) {
    this._camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    this._camera.position.set(2.85, 2.2, 4.55);

    this._controls = new OrbitControls(this._camera, domElement);
    this._controls.enableDamping = true;
    this._controls.target.set(0, 1.28, 0);
  }

  get camera() {
    return this._camera;
  }

  update() {
    this._controls.update();
  }

  onResize() {
    this._camera.aspect = window.innerWidth / window.innerHeight;
    this._camera.updateProjectionMatrix();
  }
}
