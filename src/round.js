// Ronda de retos: una estrella por reto acertado a la primera; el error no castiga.
export function createRound({ size = 5, next, isIgnorable = () => false }) {
  let index = 0;
  let stars = 0;
  let missed = false;
  let challenge = next();

  const done = () => index >= size;

  return {
    current: () => (done() ? null : challenge),
    done,
    index: () => index,
    stars: () => stars,
    press(midi) {
      if (done()) return 'done';
      if (isIgnorable(midi)) return 'ignored';
      if (midi !== challenge.expectedMidi) {
        missed = true;
        return 'wrong';
      }
      if (!missed) stars += 1;
      missed = false;
      index += 1;
      if (!done()) challenge = next();
      return 'correct';
    },
  };
}
