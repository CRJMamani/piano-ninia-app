import { SONGS } from '../songs.js';
import { el, mountView, goButton } from './dom.js';

export default function canciones(ctx) {
  ctx.showPiano(false);
  const view = mountView(ctx, 'canciones');
  view.append(
    goButton('Inicio', 'inicio', 'btn ghost back'),
    el('h1', { class: 'title' }, 'Elige una canción'),
    el(
      'div',
      { class: 'cards' },
      SONGS.map((song) => el('button', { type: 'button', class: 'card', 'data-song': song.id }, el('strong', {}, song.title), el('span', { class: 'hint' }, `${song.notes.length} notas`))),
    ),
  );
  view.addEventListener('click', (event) => {
    const target = event.target.closest?.('[data-song]');
    if (target) ctx.router.go('tocar', { songId: target.dataset.song });
    if (event.target.closest?.('[data-go]')) ctx.router.go(event.target.closest('[data-go]').dataset.go);
  });
  return {};
}
