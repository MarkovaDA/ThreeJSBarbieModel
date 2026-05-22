import * as THREE from 'three';

/**
 * WebGL-рендерер и привязка canvas к контейнеру.
 */
export class RendererSystem {
  constructor(container) {
    this._renderer = new THREE.WebGLRenderer({ antialias: true });
    this._renderer.setSize(window.innerWidth, window.innerHeight);
    this._renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this._renderer.shadowMap.enabled = true;
    this._renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = 1.1;

    container.appendChild(this._renderer.domElement);
  }

  get domElement() {
    return this._renderer.domElement;
  }

  render(scene, camera) {
    this._renderer.render(scene, camera);
  }

  onResize() {
    this._renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
