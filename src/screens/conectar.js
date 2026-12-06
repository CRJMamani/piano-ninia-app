import { statusText } from '../status-text.js';
import { el, mountView, wireNav, goButton } from './dom.js';

export default function conectar(ctx) {
  ctx.showPiano(false);
  const { label, tone } = statusText(ctx.midi);
  const view = mountView(ctx, 'conectar');
  view.append(
    el('div', { class: 'emblem', 'aria-hidden': 'true' }, '♪'),
    el('h1', { class: 'title' }, 'Piano Niña'),
    el('div', { class: `chip ${tone}` }, el('span', { class: 'dot' }), el('span', {}, label)),
    el('div', { class: 'row' }, goButton('Entrar', 'inicio')),
  );
  wireNav(view, ctx);
  return {};
}
