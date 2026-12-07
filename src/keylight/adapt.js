// Convierte una canción de Piano Niña (notas MIDI + pulsos + bpm) al modelo de canción del reproductor
// adaptado de Keylight: tiempos en segundos, mano derecha y dedos asignados.
import { normalise } from './songloader.js';

export function toSong(song) {
  const secondsPerBeat = 60 / song.bpm;
  let t = 0;
  const notes = song.notes.map((pitch, i) => {
    const dur = (song.beats?.[i] ?? 1) * secondsPerBeat;
    const note = { pitch, start: t, dur, vel: 90, hand: 'right' };
    t += dur;
    return note;
  });
  return normalise(song.title, { title: song.title, notes, tempo: song.bpm, duration: t });
}
