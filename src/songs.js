// Melodías de dominio público, en do mayor: notas como números MIDI, `beats` = duración en pulsos
// (1 = negra) y `bpm` = pulsos por minuto. Para añadir una canción basta con añadir un objeto.
const [C4, D4, E4, F4, G4, A4, B4, C5, D5] = [60, 62, 64, 65, 67, 69, 71, 72, 74];

export const SONGS = [
  {
    id: 'himno-alegria',
    title: 'Himno de la Alegría',
    bpm: 84,
    notes: [E4, E4, F4, G4, G4, F4, E4, D4, C4, C4, D4, E4, E4, D4, D4],
    beats: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 0.5, 2],
  },
  {
    id: 'noche-de-paz',
    title: 'Noche de paz',
    bpm: 72,
    notes: [G4, A4, G4, E4, G4, A4, G4, E4, D5, D5, B4, C5, C5, G4, A4, A4, C5, B4, A4, G4, A4, G4, E4],
    beats: [1.5, 0.5, 1, 3, 1.5, 0.5, 1, 3, 2, 1, 3, 2, 1, 3, 2, 1, 1.5, 0.5, 1, 1.5, 0.5, 1, 3],
  },
  {
    id: 'estrellita',
    title: 'Estrellita',
    bpm: 84,
    notes: [C4, C4, G4, G4, A4, A4, G4, F4, F4, E4, E4, D4, D4, C4],
    beats: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2],
  },
];
