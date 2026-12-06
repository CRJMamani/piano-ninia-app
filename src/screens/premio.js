import { el, mountView, wireNav, goButton } from './dom.js';

export default function premio(ctx) {
  ctx.showPiano(false);
  const { stars = 0, from, fromParams = {} } = ctx.params ?? {};
  const view = mountView(ctx, 'premio');
  view.append(
    el('div', { class: 'medal', 'aria-hidden': 'true' }, '★'),
    el('h1', { class: 'title' }, 'Muy bien'),
    el('p', { class: 'big-stars', 'data-role': 'stars' }, `+${stars} ${stars === 1 ? 'estrella' : 'estrellas'}`),
    el('p', { class: 'hint' }, `Llevas ${ctx.store.get().stars} en total`),
    el('div', { class: 'row' }, from ? goButton('Otra vez', from) : '', goButton('Inicio', 'inicio', 'btn ghost')),
  );
  wireNav(view, ctx, from ? { [from]: () => [from, fromParams] } : {});
  return {};
}
