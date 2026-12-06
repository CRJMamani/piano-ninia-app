// "Escuchar": toca una canción en el piano mandando las notas por la salida MIDI.
// `send(on, channel, note, velocity)` devuelve (o promete) false si no hay salida.
export function playSong(notes, { send, noteMs = 450, gapMs = 80, channel = 1, velocity = 90, onDone, onUnavailable }) {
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

  async function next() {
    if (!active) return;
    if (index >= notes.length) {
      active = false;
      onDone?.();
      return;
    }
    const note = notes[index++];
    sounding = note; // antes del await, para que stop() pueda apagarla
    const ok = await send(true, channel, note, velocity);
    if (!active) return;
    if (ok === false) {
      sounding = null;
      active = false;
      onUnavailable?.();
      return;
    }
    timer = setTimeout(() => {
      silence();
      timer = setTimeout(next, gapMs);
    }, noteMs);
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
