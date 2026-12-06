// Modelo de las 61 teclas del Casio LK-S250: Do2 (MIDI 36) a Do7 (MIDI 96).

export const FIRST_MIDI = 36;
export const LAST_MIDI = 96;
export const WHITE_COUNT = 36;
export const MIDDLE_C = 60;

const NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);
// Posición de blanca dentro de la octava (para una negra: la blanca a su izquierda).
const WHITE_IN_OCTAVE = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];

const WHITE_WIDTH_PCT = 100 / WHITE_COUNT;
const BLACK_WIDTH_PCT = 1.72;

export function keyForMidi(note) {
  if (!Number.isInteger(note) || note < FIRST_MIDI || note > LAST_MIDI) return null;
  const rel = note - FIRST_MIDI;
  const pitchClass = rel % 12;
  const whiteIndex = Math.floor(rel / 12) * 7 + WHITE_IN_OCTAVE[pitchClass];
  return {
    midi: note,
    isBlack: BLACK_PITCH_CLASSES.has(pitchClass),
    whiteIndex,
    name: NAMES[pitchClass],
  };
}

export function buildLayout() {
  const layout = [];
  for (let note = FIRST_MIDI; note <= LAST_MIDI; note++) {
    const key = keyForMidi(note);
    if (key.isBlack) {
      layout.push({
        ...key,
        widthPct: BLACK_WIDTH_PCT,
        leftPct: (key.whiteIndex + 1) * WHITE_WIDTH_PCT - BLACK_WIDTH_PCT / 2,
      });
    } else {
      layout.push({
        ...key,
        widthPct: WHITE_WIDTH_PCT,
        leftPct: key.whiteIndex * WHITE_WIDTH_PCT,
      });
    }
  }
  return layout;
}
