// Estrellas, paradas del mapa y minutos de uso del día (sugerencia, nunca bloquea).
export const MAP_STOPS = [
  { id: 'p1', label: 'Inicio', starsNeeded: 0 },
  { id: 'p2', label: 'Primer paso', starsNeeded: 5 },
  { id: 'p3', label: 'Melodía', starsNeeded: 10 },
  { id: 'p4', label: 'Acorde', starsNeeded: 20 },
  { id: 'p5', label: 'Ritmo', starsNeeded: 35 },
  { id: 'p6', label: 'Dúo', starsNeeded: 50 },
  { id: 'p7', label: 'Concierto', starsNeeded: 75 },
  { id: 'p8', label: 'Maestra', starsNeeded: 100 },
];

export function addStars(store, n) {
  return store.set({ stars: store.get().stars + n });
}

export function unlockedStops(stars) {
  return MAP_STOPS.filter((stop) => stop.starsNeeded <= stars).map((stop) => stop.id);
}

// Día del calendario local (no UTC), para que el contador no se reinicie a media tarde.
export function localDate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// El aviso de descanso sale una vez por día; devuelve true solo la primera vez.
export function shouldShowRest(store, overSuggestion, today = localDate()) {
  if (!overSuggestion || store.get().restShownOn === today) return false;
  store.set({ restShownOn: today });
  return true;
}

export function addMinutes(store, minutes, today = localDate()) {
  const { minutesToday, settings } = store.get();
  const total = (minutesToday.date === today ? minutesToday.minutes : 0) + minutes;
  store.set({ minutesToday: { date: today, minutes: total } });
  return { minutes: total, overSuggestion: total >= settings.dailyMinutes };
}
