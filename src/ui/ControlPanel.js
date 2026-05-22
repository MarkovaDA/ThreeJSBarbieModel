import './control-panel.css';

const MOTION_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'walking', label: 'Walking' },
  { value: 'dancing', label: 'Dancing' },
];

/**
 * Полупрозрачная панель управления справа (только UI, без логики сцены).
 */
export class ControlPanel {
  constructor(container = document.body) {
    this._root = document.createElement('aside');
    this._root.className = 'control-panel';
    this._root.setAttribute('aria-label', 'Панель управления');

    const field = document.createElement('div');
    field.className = 'control-panel__field';

    const label = document.createElement('label');
    label.className = 'control-panel__label';
    label.htmlFor = 'motion-select';
    label.textContent = 'Motion';

    this._select = document.createElement('select');
    this._select.id = 'motion-select';
    this._select.className = 'control-panel__select';
    this._select.name = 'motion';

    MOTION_OPTIONS.forEach(({ value, label: text }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      this._select.appendChild(option);
    });

    field.append(label, this._select);
    this._root.appendChild(field);
    container.appendChild(this._root);
  }

  get element() {
    return this._root;
  }

  get motion() {
    return this._select.value;
  }

  set motion(value) {
    this._select.value = value;
  }

  onMotionChange(handler) {
    this._select.addEventListener('change', () => handler(this.motion));
    return this;
  }

  dispose() {
    this._root.remove();
  }
}
