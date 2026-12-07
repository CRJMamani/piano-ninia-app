// Juego de notas que caen, al compás de la canción. Dos modos:
//  - 'wait' (por defecto): si ella no toca a tiempo, la nota espera en la línea; no hay castigo.
//  - 'flow': la canción sigue; una nota que pasa sin tocarse cuenta como fallo.
// Las notas largas se tocan manteniendo la tecla hasta que termina la nota.
const LEAD_BEATS = 3; // pulsos de entrada antes de la primera nota
const DEFAULT_BPM = 72;
const HOLD_MIN_BEATS = 1.5; // desde esta duración hay que mantener la tecla
const HOLD_TOLERANCE = 0.3; // pulsos antes del final en que soltar ya vale
const FLOW_GRACE = 0.75; // pulsos de margen tras la línea antes de contar un fallo
const FLOW_EARLY = 1.5; // pulsos antes de la línea desde los que una tecla ya cuenta

export function createFallingGame(song, { lookahead = 4, mode = 'wait' } = {}) {
  const { notes } = song;
  const beats = song.beats ?? notes.map(() => 1);
  const bpm = song.bpm ?? DEFAULT_BPM;
  const flow = mode === 'flow';

  const starts = [];
  let t = LEAD_BEATS;
  for (const b of beats) {
    starts.push(t);
    t += b;
  }

  let index = 0;
  let clock = 0;
  let hits = 0;
  let misses = 0;
  // Nota que sigue sostenida desde el último acierto (evita contar dos veces una nota repetida).
  let held = null;
  // Nota larga que se está manteniendo: { index, note, end }.
  let holding = null;

  return {
    bpm,
    startBeat: (i) => starts[i],
    clock: () => clock,
    waiting: () => !flow && index < notes.length && clock >= starts[index],
    hits: () => hits,
    misses: () => misses,
    // El reloj avanza con el tiempo. En modo 'wait' se detiene en la línea de la próxima nota;
    // en 'flow' sigue y devuelve los índices de las notas que acaban de pasarse sin tocar.
    advance(ms) {
      const limit = !flow && index < notes.length ? starts[index] : Infinity;
      clock = Math.min(clock + (ms * bpm) / 60000, limit);
      const missed = [];
      if (flow) {
        while (index < notes.length && clock >= starts[index] + FLOW_GRACE) {
          missed.push(index);
          misses += 1;
          index += 1;
        }
      }
      if (holding && clock >= holding.end) holding = null;
      return missed;
    },
    // Notas que se dibujan: la que se mantiene (ya cruzó la línea) y las que faltan a menos de `lookBeats`.
    visible(lookBeats) {
      const out = [];
      if (holding) out.push({ index: holding.index, note: holding.note, beats: beats[holding.index], offset: starts[holding.index] - clock, holding: true });
      for (let i = index; i < notes.length; i++) {
        const offset = starts[i] - clock;
        if (offset >= lookBeats) break;
        out.push({ index: i, note: notes[i], beats: beats[i], offset });
      }
      return out;
    },
    upcoming: () => notes.slice(index, index + lookahead),
    done: () => index >= notes.length && !holding,
    progress: () => ({ index, total: notes.length }),
    press(midi) {
      if (index >= notes.length) return 'wrong';
      if (midi !== notes[index] || midi === held) return 'wrong';
      if (flow && starts[index] - clock > FLOW_EARLY) return 'wrong';
      held = midi;
      if (beats[index] >= HOLD_MIN_BEATS) holding = { index, note: midi, end: starts[index] + beats[index] };
      index += 1;
      hits += 1;
      return 'correct';
    },
    // Devuelve { broken: índice } si soltó una nota larga antes de que terminara.
    release(midi) {
      if (held === midi) held = null;
      if (holding && holding.note === midi && clock < holding.end - HOLD_TOLERANCE) {
        const broken = holding.index;
        holding = null;
        hits -= 1;
        if (flow) {
          misses += 1;
        } else {
          index = broken; // sin castigo: la vuelve a intentar desde la línea
          clock = starts[broken];
        }
        return { broken };
      }
      if (holding && holding.note === midi) holding = null; // soltó justo al terminar: la nota está completa
      return null;
    },
  };
}
