import * as THREE from 'three';
import { AppScene } from './scene/AppScene.js';
import { CameraSystem } from './scene/CameraSystem.js';
import { RendererSystem } from './scene/RendererSystem.js';
import { LightingSystem } from './scene/LightingSystem.js';
import { Stage } from './scene/Stage.js';
import { CharacterManager } from './character/CharacterManager.js';
import { ControlPanel } from './ui/ControlPanel.js';
import { LoadingOverlay } from './ui/LoadingOverlay.js';

/**
 * Собирает сцену из модулей и запускает цикл рендера.
 */
export class App {
  constructor(container) {
    this._rafId = null;
    this._clock = new THREE.Clock();

    this.scene = new AppScene();
    this.renderer = new RendererSystem(container);
    this.camera = new CameraSystem(this.renderer.domElement);
    this.lighting = new LightingSystem(this.scene.three);
    this.stage = new Stage(this.scene.three);
    this.loading = new LoadingOverlay();
    this.controls = new ControlPanel();
    this.character = new CharacterManager(this.scene, this.stage.podium, {
      motion: this.controls.motion,
      loadingOverlay: this.loading,
    });
    this.controls.onMotionChange((motion) => this.character.setMotion(motion));

    this._bindResize();
  }

  start() {
    const tick = () => {
      this._rafId = requestAnimationFrame(tick);
      this.character.update(this._clock.getDelta());
      this.camera.update();
      this.renderer.render(this.scene.three, this.camera.camera);
    };
    tick();
  }

  dispose() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
    }
    window.removeEventListener('resize', this._onResize);
    this.controls?.dispose();
    this.loading?.dispose();
  }

  _bindResize() {
    this._onResize = () => {
      this.camera.onResize();
      this.renderer.onResize();
    };
    window.addEventListener('resize', this._onResize);
  }
}
