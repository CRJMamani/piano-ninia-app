// Juego de notas que caen: espera sin límite de tiempo; el error no avanza ni castiga.
export function createFallingGame(song, { lookahead = 4 } = {}) {
  const { notes } = song;
  let index = 0;
  // Nota que sigue sostenida desde el último acierto (evita contar dos veces una nota repetida).
  let held = null;

  return {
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
