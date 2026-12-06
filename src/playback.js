// "Escuchar": toca una canción en el piano mandando las notas por la salida MIDI.
// `send(on, channel, note, velocity)` devuelve (o promete) false si no hay salida.
// Con `bpm` y `beats` respeta el ritmo; sin ellos usa `noteMs` y `gapMs` fijos.
export function playSong(notes, { send, beats, bpm, noteMs = 450, gapMs = 80, channel = 1, velocity = 90, onDone, onUnavailable }) {
  let index = 0;
  let timer = null;
  let sounding = null;
  let active = true;

  function silence() {
    if (sounding === null) return;
    const note = sounding;
    sounding = null;
    send(false, channel, note, 0);
  }

  function lengths(i) {
    if (!bpm) return { hold: noteMs, gap: gapMs };
    const total = (beats?.[i] ?? 1) * (60000 / bpm);
    return { hold: total * 0.85, gap: total * 0.15 };
  }

  async function next() {
    if (!active) return;
    if (index >= notes.length) {
      active = false;
      onDone?.();
      return;
    }
    const i = index++;
    const note = notes[i];
    sounding = note; // antes del await, para que stop() pueda apagarla
    const ok = await send(true, channel, note, velocity);
    if (!active) return;
    if (ok === false) {
      sounding = null;
      active = false;
      onUnavailable?.();
      return;
    }
    const { hold, gap } = lengths(i);
    timer = setTimeout(() => {
      silence();
      timer = setTimeout(next, gap);
    }, hold);
  }

  next();

  return {
    stop() {
      active = false;
      clearTimeout(timer);
      silence();
    },
  };
}
