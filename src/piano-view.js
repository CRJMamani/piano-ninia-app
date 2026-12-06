// Dibuja las 61 teclas y permite marcarlas como presionadas.
import { buildLayout } from './keyboard-model.js';

export function createPianoView(container, { onKeyPress, onKeyRelease } = {}) {
  const elements = new Map();

  // Blancas primero, negras después: las negras quedan encima.
  const layout = buildLayout();
  const ordered = [...layout.filter((k) => !k.isBlack), ...layout.filter((k) => k.isBlack)];

  for (const key of ordered) {
    const el = document.createElement('div');
    el.className = `key ${key.isBlack ? 'black' : 'white'}`;
    el.dataset.midi = String(key.midi);
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', key.name);
    el.style.left = `${key.leftPct}%`;
    el.style.width = `${key.widthPct}%`;

    el.addEventListener('pointerdown', () => onKeyPress?.(key.midi));
    el.addEventListener('pointerup', () => onKeyRelease?.(key.midi));
    el.addEventListener('pointerleave', () => onKeyRelease?.(key.midi));

    container.appendChild(el);
    elements.set(key.midi, el);
  }

  return {
    setKeyDown(midi, down) {
      elements.get(midi)?.classList.toggle('down', Boolean(down));
    },
    releaseAll() {
      for (const el of elements.values()) el.classList.remove('down');
    },
  };
}
