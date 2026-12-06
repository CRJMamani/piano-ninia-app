// Entrada unificada: el piano real (MIDI) y las teclas de la pantalla emiten lo mismo.
import { FIRST_MIDI, LAST_MIDI } from './keyboard-model.js';

export function createInput() {
  const pressHandlers = new Set();
  const releaseHandlers = new Set();
  const inRange = (midi) => Number.isInteger(midi) && midi >= FIRST_MIDI && midi <= LAST_MIDI;

  const subscribe = (set) => (fn) => {
    set.add(fn);
    return () => set.delete(fn);
  };

  return {
    onPress: subscribe(pressHandlers),
    onRelease: subscribe(releaseHandlers),
    press(midi, source) {
      if (inRange(midi)) for (const fn of [...pressHandlers]) fn(midi, source);
    },
    release(midi, source) {
      if (inRange(midi)) for (const fn of [...releaseHandlers]) fn(midi, source);
    },
  };
}
