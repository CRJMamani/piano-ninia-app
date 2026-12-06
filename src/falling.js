// Juego de notas que caen. Las notas caen al compás de la canción y, si ella no toca a tiempo,
// esperan en la línea: el error no castiga y no hay límite de tiempo.
const LEAD_BEATS = 3; // pulsos de entrada antes de la primera nota
const DEFAULT_BPM = 72;

export function createFallingGame(song, { lookahead = 4 } = {}) {
  const { notes } = song;
  const beats = song.beats ?? notes.map(() => 1);
  const bpm = song.bpm ?? DEFAULT_BPM;

  const starts = [];
  let t = LEAD_BEATS;
  for (const b of beats) {
    starts.push(t);
    t += b;
  }

  let index = 0;
  let clock = 0;
  // Nota que sigue sostenida desde el último acierto (evita contar dos veces una nota repetida).
  let held = null;

  return {
    bpm,
    startBeat: (i) => starts[i],
    clock: () => clock,
    waiting: () => index < notes.length && clock >= starts[index],
    // El reloj avanza con el tiempo pero se detiene en la línea de la próxima nota.
    advance(ms) {
      const limit = index < notes.length ? starts[index] : Infinity;
      clock = Math.min(clock + (ms * bpm) / 60000, limit);
    },
    // Notas sin tocar que están a menos de `lookBeats` pulsos de la línea.
    visible(lookBeats) {
      const out = [];
      for (let i = index; i < notes.length; i++) {
        const offset = starts[i] - clock;
        if (offset >= lookBeats) break;
        out.push({ index: i, note: notes[i], beats: beats[i], offset });
      }
      return out;
    },
    upcoming: () => notes.slice(index, index + lookahead),
    done: () => index >= notes.length,
    progress: () => ({ index, total: notes.length }),
    press(midi) {
      if (index >= notes.length) return 'wrong';
      if (midi !== notes[index] || midi === held) return 'wrong';
      held = midi;
      index += 1;
      return 'correct';
    },
    release(midi) {
      if (held === midi) held = null;
    },
  };
}
