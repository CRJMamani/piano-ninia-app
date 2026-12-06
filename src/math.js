// Sumas y restas; las teclas blancas se numeran del 1 al 20 desde el Do central.
import { MIDDLE_C, buildLayout } from './keyboard-model.js';

const MAX_KEYS = 20;

const NUMBERED = buildLayout()
  .filter((key) => !key.isBlack && key.midi >= MIDDLE_C)
  .slice(0, MAX_KEYS)
  .map((key) => key.midi);

export function midiForAnswer(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_KEYS) return null;
  return NUMBERED[n - 1];
}

export function answerForMidi(midi) {
  const index = NUMBERED.indexOf(midi);
  return index === -1 ? null : index + 1;
}

const randomInt = (min, max, rng) => min + Math.floor(rng() * (max - min + 1));

export function generateProblem({ ops, max, rng = Math.random }) {
  const limit = Math.min(max, MAX_KEYS);
  const op = ops.length === 0 ? 'add' : ops[Math.floor(rng() * ops.length)];
  if (op === 'sub') {
    // a - b >= 1 y a <= límite
    const a = randomInt(2, limit, rng);
    const b = randomInt(1, a - 1, rng);
    return { a, b, op, answer: a - b };
  }
  // a + b <= límite, ambos >= 1
  const answer = randomInt(2, limit, rng);
  const a = randomInt(1, answer - 1, rng);
  return { a, b: answer - a, op, answer };
}
