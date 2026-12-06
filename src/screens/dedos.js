// Mis dedos: posición de cinco notas; derecha, luego izquierda, luego las dos manos.
// La app solo ve qué tecla suena, no qué dedo se usó: el número es una guía.
import { fingeringLesson, fingerFor } from '../fingering.js';
import { createFallingGame } from '../falling.js';
import { addStars } from '../progress.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const LESSON_STARS = 3;
const TITLES = { right: 'Mano derecha', left: 'Mano izquierda', both: 'Las dos manos' };

const fingerOf = (midi) => fingerFor('right', midi) ?? fingerFor('left', midi);
const handOf = (midi) => (fingerFor('right', midi) ? 'right' : 'left');

function handDiagram(hand) {
  return el(
    'div',
    { class: `hand ${hand}`, 'data-hand': hand },
    [1, 2, 3, 4, 5].map((n) => el('span', { class: 'finger', 'data-finger': n }, String(n))),
  );
}

export default function dedos(ctx) {
  ctx.showPiano(true);
  const steps = fingeringLesson();
  let stepIndex = 0;
  let game = null;

  const view = mountView(ctx, 'dedos');
  const title = el('h1', { class: 'title', 'data-role': 'step' });
  const hands = el('div', { class: 'hands' }, handDiagram('left'), handDiagram('right'));
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  view.append(goButton('Inicio', 'inicio', 'btn ghost back'), title, hands, el('p', { class: 'hint' }, 'Pulgar = 1 · Meñique = 5'), progress);
  wireNav(view, ctx);

  function startStep() {
    const step = steps[stepIndex];
    game = createFallingGame({ notes: step.notes });
    title.textContent = TITLES[step.hand];
    const labels = {};
    for (const midi of step.notes) labels[midi] = String(fingerOf(midi));
    ctx.piano.setLabels(labels);
    show();
  }

  function show() {
    const { index, total } = game.progress();
    progress.textContent = `${index}/${total}`;
    const next = game.upcoming()[0];
    ctx.piano.setTarget(next === undefined ? [] : [next]);
    for (const finger of hands.querySelectorAll('.finger')) finger.classList.remove('active');
    if (next !== undefined) {
      hands.querySelector(`[data-hand="${handOf(next)}"] [data-finger="${fingerOf(next)}"]`)?.classList.add('active');
    }
  }

  const offPress = ctx.input.onPress((midi) => {
    if (game.press(midi) !== 'correct') return;
    if (game.done()) {
      stepIndex += 1;
      if (stepIndex >= steps.length) {
        addStars(ctx.store, LESSON_STARS);
        ctx.router.go('premio', { stars: LESSON_STARS, from: 'dedos', fromParams: ctx.params ?? {} });
        return;
      }
      startStep();
      return;
    }
    show();
  });
  const offRelease = ctx.input.onRelease((midi) => game.release(midi));

  startStep();
  return {
    destroy() {
      offPress();
      offRelease();
      ctx.piano.clearMarks();
    },
  };
}
