import { App } from './App.js';

const container = document.getElementById('canvas-container');

if (!container) {
  throw new Error('Не найден элемент #canvas-container');
}

const app = new App(container);
app.start();
