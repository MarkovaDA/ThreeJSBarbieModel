import * as THREE from 'three';

/**
 * Обёртка над THREE.Scene: фон, туман, добавление объектов.
 */
export class AppScene {
  constructor() {
    this._scene = new THREE.Scene();
    this._scene.background = new THREE.Color(0x1a1a2e);
    this._scene.fog = new THREE.Fog(0x1a1a2e, 8, 25);
  }

  get three() {
    return this._scene;
  }

  add(...objects) {
    objects.forEach((obj) => this._scene.add(obj));
  }

  remove(object) {
    this._scene.remove(object);
  }
}
