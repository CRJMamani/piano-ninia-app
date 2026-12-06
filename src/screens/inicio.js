import { el, mountView, wireNav, icon } from './dom.js';

const CARDS = [
  { go: 'busca', title: 'Busca la tecla', hint: 'Toca la tecla marcada', icon: 'teclas' },
  { go: 'canciones', title: 'Notas que caen', hint: 'Toca canciones', icon: 'caen' },
  { go: 'suma', title: 'Suma y resta', hint: 'Responde con el piano', icon: 'mate' },
  { go: 'mapa', title: 'Mi mapa', hint: 'Mira tu camino', icon: 'mapa' },
  { go: 'dedos', title: 'Mis dedos', hint: 'Aprende qué dedo usar', icon: 'dedos' },
];

export default function inicio(ctx) {
  ctx.showPiano(false);
  const view = mountView(ctx, 'inicio');
  view.append(
    el('h1', { class: 'title' }, 'Hoy toca practicar'),
    el(
      'div',
      { class: 'cards' },
      CARDS.map((card) =>
        el('button', { type: 'button', class: 'card', 'data-go': card.go }, icon(card.icon), el('strong', {}, card.title), el('span', { class: 'hint' }, card.hint)),
      ),
    ),
  );
  wireNav(view, ctx);
  return {};
}
