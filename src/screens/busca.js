// Busca la tecla: se marca una tecla y ella la toca. Rondas de 5; acierto = estrella.
import { buildLayout, keyForMidi } from '../keyboard-model.js';
import { createRound } from '../round.js';
import { fingerFor } from '../fingering.js';
import { addStars } from '../progress.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const ROUND_SIZE = 5;
const WHITES = buildLayout()
  .filter((key) => !key.isBlack && key.midi >= 48 && key.midi <= 84)
  .map((key) => key.midi);

export default function busca(ctx) {
  const rng = ctx.rng ?? Math.random;
  ctx.showPiano(true);
  const round = createRound({
    size: ROUND_SIZE,
    next: () => {
      const midi = WHITES[Math.floor(rng() * WHITES.length)];
      return { prompt: keyForMidi(midi).name, expectedMidi: midi };
    },
  });

  const view = mountView(ctx, 'busca');
  const note = el('div', { class: 'big-note', 'data-role': 'prompt' });
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  const feedback = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  view.append(goButton('Inicio', 'inicio', 'btn ghost back'), el('p', { class: 'hint' }, 'Toca la tecla marcada'), note, feedback, progress);
  wireNav(view, ctx);

  function show() {
    const current = round.current();
    progress.textContent = `${round.index()}/${ROUND_SIZE}`;
    if (!current) return;
    note.textContent = current.prompt;
    ctx.piano.setTarget([current.expectedMidi]);
    const finger = fingerFor('right', current.expectedMidi);
    ctx.piano.setLabels(finger ? { [current.expectedMidi]: String(finger) } : {});
  }

  const off = ctx.input.onPress((midi) => {
    const result = round.press(midi);
    if (result === 'wrong') feedback.textContent = 'Casi, prueba otra vez';
    if (result === 'correct') feedback.textContent = '¡Muy bien!';
    show();
    if (round.done()) {
      addStars(ctx.store, round.stars());
      ctx.router.go('premio', { stars: round.stars(), from: 'busca', fromParams: ctx.params ?? {} });
    }
  });

  show();
  return {
    destroy() {
      off();
      ctx.piano.clearMarks();
    },
  };
}
