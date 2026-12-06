// Melodías de dominio público, en do mayor, como números MIDI.
// Para añadir una canción basta con añadir un objeto a esta lista.
const [C4, D4, E4, F4, G4, A4, B4, C5, D5] = [60, 62, 64, 65, 67, 69, 71, 72, 74];

export const SONGS = [
  {
    id: 'himno-alegria',
    title: 'Himno de la Alegría',
    notes: [E4, E4, F4, G4, G4, F4, E4, D4, C4, C4, D4, E4, E4, D4, D4],
  },
  {
    id: 'noche-de-paz',
    title: 'Noche de paz',
    notes: [G4, A4, G4, E4, G4, A4, G4, E4, D5, D5, B4, C5, C5, G4, A4, A4, C5, B4, A4, G4, A4, G4, E4],
  },
  {
    id: 'estrellita',
    title: 'Estrellita',
    notes: [C4, C4, G4, G4, A4, A4, G4, F4, F4, E4, E4, D4, D4, C4],
  },
];
