import { el, mountView, wireNav, goButton } from './dom.js';

export default function desconectado(ctx) {
  ctx.showPiano(false);
  const from = ctx.params?.from ?? 'inicio';
  const fromParams = ctx.params?.fromParams ?? {};
  const view = mountView(ctx, 'desconectado');
  view.append(
    el('h1', { class: 'title' }, 'Piano desconectado'),
    el('p', { class: 'hint' }, 'Revisa el cable USB y que el piano esté encendido. Mientras, puedes tocar las teclas de la pantalla.'),
    el('div', { class: 'row' }, goButton('Seguir con la pantalla', 'seguir'), goButton('Inicio', 'inicio', 'btn ghost')),
  );
  wireNav(view, ctx, { seguir: () => [from, fromParams] });
  return {};
}
