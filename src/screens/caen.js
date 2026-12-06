// Notas que caen: bloques de color bajan hacia la tecla correcta; el juego espera, no castiga.
import { SONGS } from '../songs.js';
import { createFallingGame } from '../falling.js';
import { addStars } from '../progress.js';
import { buildLayout } from '../keyboard-model.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const SONG_STARS = 5;
const LAYOUT = new Map(buildLayout().map((key) => [key.midi, key]));

export default function caen(ctx) {
  const song = SONGS.find((s) => s.id === ctx.params?.songId);
  if (!song) {
    ctx.router.go('canciones');
    return {};
  }
  ctx.showPiano(true);
  const game = createFallingGame(song);

  const view = mountView(ctx, 'caen');
  const lane = el('div', { class: 'lane', 'aria-hidden': 'true' });
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  const feedback = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  view.append(goButton('Canciones', 'canciones', 'btn ghost back'), el('h1', { class: 'title' }, song.title), lane, feedback, progress);
  wireNav(view, ctx);

  function show() {
    const { index, total } = game.progress();
    progress.textContent = `${index}/${total}`;
    const upcoming = game.upcoming();
    lane.replaceChildren(
      ...upcoming.map((midi, i) => {
        const key = LAYOUT.get(midi);
        return el(
          'div',
          { class: `block n-${midi % 12}${key.isBlack ? ' sharp' : ''}`, style: `left:${key.leftPct + key.widthPct / 2}%;transform:translateX(-50%);bottom:${i * 18}%`, 'data-midi': midi },
          key.name,
        );
      }),
    );
    ctx.piano.setTarget(upcoming.slice(0, 1));
  }

  const offPress = ctx.input.onPress((midi) => {
    const result = game.press(midi);
    feedback.textContent = result === 'wrong' ? 'Busca la tecla marcada' : '';
    show();
    if (game.done()) {
      addStars(ctx.store, SONG_STARS);
      ctx.router.go('premio', { stars: SONG_STARS, from: 'caen', fromParams: ctx.params });
    }
  });
  const offRelease = ctx.input.onRelease((midi) => game.release(midi));

  show();
  return {
    destroy() {
      offPress();
      offRelease();
      ctx.piano.clearMarks();
    },
  };
}
