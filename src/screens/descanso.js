// Aviso suave al llegar al tiempo sugerido del día. Nunca bloquea: "Seguir" siempre vuelve.
import { el, mountView, wireNav, goButton } from './dom.js';

export default function descanso(ctx) {
  ctx.showPiano(false);
  const from = ctx.params?.from ?? 'inicio';
  const fromParams = ctx.params?.fromParams ?? {};
  const view = mountView(ctx, 'descanso');
  view.append(
    el('h1', { class: 'title' }, 'Un descanso'),
    el('p', { class: 'hint' }, 'Ya practicaste un buen rato. Estira las manos y toma agua.'),
    el('div', { class: 'row' }, goButton('Seguir', 'seguir'), goButton('Terminar', 'inicio', 'btn ghost')),
  );
  wireNav(view, ctx, { seguir: () => [from, fromParams] });
  return {};
}
