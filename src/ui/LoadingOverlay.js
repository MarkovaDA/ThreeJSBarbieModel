import './loading-overlay.css';

/**
 * Оверлей с круглым спиннером при загрузке GLB.
 */
export class LoadingOverlay {
  constructor(container = document.body) {
    this._root = document.createElement('div');
    this._root.className = 'loading-overlay';
    this._root.setAttribute('role', 'status');
    this._root.setAttribute('aria-live', 'polite');
    this._root.setAttribute('aria-busy', 'false');

    const card = document.createElement('div');
    card.className = 'loading-overlay__card';

    const spinnerWrap = document.createElement('div');
    spinnerWrap.className = 'loading-overlay__spinner-wrap';

    const spinner = document.createElement('div');
    spinner.className = 'loading-overlay__spinner';
    spinner.setAttribute('aria-hidden', 'true');

    this._percent = document.createElement('span');
    this._percent.className = 'loading-overlay__percent';

    spinnerWrap.append(spinner, this._percent);

    this._label = document.createElement('span');
    this._label.className = 'loading-overlay__label';
    this._label.textContent = 'Loading';

    card.append(spinnerWrap, this._label);
    this._root.appendChild(card);
    container.appendChild(this._root);
  }

  show(label = 'Loading') {
    this._label.textContent = label;
    this._percent.textContent = '';
    this._root.classList.add('loading-overlay--visible');
    this._root.setAttribute('aria-busy', 'true');
  }

  /**
   * @param {number | null} ratio 0–1 или null без процента в центре
   * @param {string} [label]
   */
  setProgress(ratio, label) {
    if (label) this._label.textContent = label;

    if (ratio == null || !Number.isFinite(ratio)) {
      this._percent.textContent = '';
      return;
    }

    const clamped = Math.min(1, Math.max(0, ratio));
    this._percent.textContent = `${Math.round(clamped * 100)}%`;
  }

  hide() {
    this._root.classList.remove('loading-overlay--visible');
    this._root.setAttribute('aria-busy', 'false');
    this._percent.textContent = '';
  }

  dispose() {
    this._root.remove();
  }
}
