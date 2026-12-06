// Suma y resta: la respuesta se toca en la tecla blanca numerada del 1 al 20 desde el Do central.
import { generateProblem, midiForAnswer, answerForMidi } from '../math.js';
import { createRound } from '../round.js';
import { addStars } from '../progress.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const ROUND_SIZE = 5;

export default function suma(ctx) {
  const rng = ctx.rng ?? Math.random;
  const { settings } = ctx.store.get();
  const ops = ctx.params?.op ? [ctx.params.op] : settings.ops;
  ctx.showPiano(true);

  const round = createRound({
    size: ROUND_SIZE,
    isIgnorable: (midi) => answerForMidi(midi) === null,
    next: () => {
      const problem = generateProblem({ ops, max: settings.max, rng });
      return { prompt: problem, expectedMidi: midiForAnswer(problem.answer) };
    },
  });

  const view = mountView(ctx, 'suma');
  const prompt = el('div', { class: 'big-sum', 'data-role': 'prompt' });
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  const feedback = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  view.append(goButton('Inicio', 'inicio', 'btn ghost back'), prompt, feedback, progress);
  wireNav(view, ctx);

  const labels = {};
  for (let n = 1; n <= 20; n++) labels[midiForAnswer(n)] = String(n);
  ctx.piano.setLabels(labels);

  function show() {
    progress.textContent = `${round.index()}/${ROUND_SIZE}`;
    const current = round.current();
    if (!current) return;
    const { a, b, op } = current.prompt;
    prompt.textContent = `${a} ${op === 'add' ? '+' : '−'} ${b} = ?`;
  }

  const off = ctx.input.onPress((midi) => {
    const result = round.press(midi);
    if (result === 'wrong') feedback.textContent = 'Intenta otra vez';
    if (result === 'correct') feedback.textContent = '¡Correcto!';
    if (result === 'ignored') return;
    show();
    if (round.done()) {
      addStars(ctx.store, round.stars());
      ctx.router.go('premio', { stars: round.stars(), from: 'suma', fromParams: ctx.params ?? {} });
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
