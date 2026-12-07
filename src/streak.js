// Racha de aciertos seguidos y frases de ánimo.
const CHEERS = { 3: '¡Muy bien!', 5: '¡Excelente!', 8: '¡Enhorabuena!', 10: '¡Wao, sigue así!', 15: '¡Increíble!', 20: '¡Eres una estrella!' };

export function createStreak() {
  let count = 0;
  return {
    get count() {
      return count;
    },
    hit() {
      count += 1;
      const message = CHEERS[count] ?? (count > 20 && count % 10 === 0 ? '¡Imparable!' : null);
      return { count, message };
    },
    miss() {
      count = 0;
    },
    reset() {
      count = 0;
    },
  };
}
