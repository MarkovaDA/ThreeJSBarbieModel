import * as THREE from 'three';

/**
 * Окружение сцены: пол и подиум.
 */
export class Stage {
  constructor(scene) {
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshStandardMaterial({
        color: 0x2d2d44,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;

    this.podium = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.9, 0.15, 32),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.2,
      })
    );
    this.podium.position.y = 0.075;
    this.podium.receiveShadow = true;
    this.podium.castShadow = true;

    scene.add(this.floor, this.podium);
  }
}
