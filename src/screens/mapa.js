import { MAP_STOPS, unlockedStops } from '../progress.js';
import { el, mountView, goButton, wireNav } from './dom.js';

export default function mapa(ctx) {
  ctx.showPiano(false);
  const { stars } = ctx.store.get();
  const open = new Set(unlockedStops(stars));
  const view = mountView(ctx, 'mapa');
  view.append(
    goButton('Inicio', 'inicio', 'btn ghost back'),
    el('h1', { class: 'title' }, 'Mi mapa'),
    el('p', { class: 'hint' }, `${stars} estrellas`),
    el(
      'ol',
      { class: 'stops' },
      MAP_STOPS.map((stop, i) =>
        el('li', { class: `stop ${open.has(stop.id) ? 'unlocked' : 'locked'}`, 'data-stop': stop.id }, el('span', { class: 'num' }, String(i + 1)), el('strong', {}, stop.label), el('span', { class: 'hint' }, `${stop.starsNeeded} ★`)),
      ),
    ),
  );
  wireNav(view, ctx);
  return {};
}
