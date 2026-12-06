// Digitación: posición de cinco notas (Do a Sol). Dedos 1 = pulgar … 5 = meñique.
export const FIVE_NOTE_POSITIONS = { right: { start: 60 }, left: { start: 48 } };

const WHITE_OFFSETS = [0, 2, 4, 5, 7]; // Do Re Mi Fa Sol

export function fingerFor(hand, midi) {
  const position = FIVE_NOTE_POSITIONS[hand];
  if (!position) return null;
  const step = WHITE_OFFSETS.indexOf(midi - position.start);
  if (step === -1) return null;
  return hand === 'right' ? step + 1 : 5 - step;
}

const notesOf = (hand) => WHITE_OFFSETS.map((offset) => FIVE_NOTE_POSITIONS[hand].start + offset);

export function fingeringLesson() {
  return [
    { hand: 'right', notes: notesOf('right') },
    { hand: 'left', notes: notesOf('left') },
    { hand: 'both', notes: [...notesOf('left'), ...notesOf('right')] },
  ];
}
