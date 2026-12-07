// Un MIDI suele traer toda la banda. Aquí se separa por instrumento para elegir la melodía.
import { normalise } from './keylight/songloader.js';

const FAMILIES = ['Piano', 'Percusión suave', 'Órgano', 'Guitarra', 'Bajo', 'Cuerdas', 'Conjunto de cuerdas', 'Metales', 'Lengüetas', 'Flauta', 'Sintetizador solista', 'Sintetizador de fondo', 'Efectos', 'Instrumento étnico', 'Percusión', 'Efectos de sonido'];
const programName = (p) => (p === 52 || p === 53 ? 'Coro' : p === 54 ? 'Voz sintética' : FAMILIES[Math.floor((p ?? 0) / 8)] ?? 'Instrumento');

const keyOf = (n) => `${n.track ?? ''}:${n.channel ?? ''}:${n.program ?? ''}`;

// Fracción de notas que no empiezan a la vez que otra de la misma parte: 1 = una sola voz.
function monophony(notes) {
  const starts = new Map();
  for (const n of notes) starts.set(Math.round(n.start * 50), (starts.get(Math.round(n.start * 50)) ?? 0) + 1);
  let single = 0;
  for (const c of starts.values()) if (c === 1) single += 1;
  return starts.size === 0 ? 0 : single / starts.size;
}

export function groupParts(song) {
  const groups = new Map();
  for (const n of song.notes) {
    const key = keyOf(n);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(n);
  }
  return [...groups.entries()].map(([key, notes], i) => {
    const pitches = notes.map((n) => n.pitch);
    const first = notes[0];
    return {
      key,
      channel: first.channel,
      program: first.program,
      label: `${first.trackName || programName(first.program)}${groups.size > 1 ? ` ${i + 1}` : ''}`,
      count: notes.length,
      low: Math.min(...pitches),
      high: Math.max(...pitches),
      mono: monophony(notes),
      _notes: notes,
    };
  });
}

// La que más parece una melodía: una voz a la vez, ni grave (bajo) ni con pocas notas.
export function suggestParts(parts) {
  const candidates = parts.filter((p) => p.count >= 4 && (p.low + p.high) / 2 >= 55);
  const pool = candidates.length ? candidates : parts;
  // un coro, una voz o un instrumento solista suele llevar la melodía
  const lead = (p) => ((p.program >= 52 && p.program <= 54) || (p.program >= 56 && p.program <= 87) ? 0.5 : 0);
  const score = (p) => p.mono + lead(p);
  const best = [...pool].sort((a, b) => score(b) - score(a) || b.count - a.count)[0];
  return best ? [best.key] : [];
}

export function pickParts(song, keys, { melodyOnly = false } = {}) {
  const chosen = new Set(keys);
  let notes = song.notes.filter((n) => chosen.has(keyOf(n)));
  if (notes.length === 0) throw new Error('Elige al menos una pista');
  notes = [...notes].sort((a, b) => a.start - b.start || b.pitch - a.pitch);
  if (melodyOnly) {
    const out = [];
    for (const n of notes) {
      const last = out.at(-1);
      if (last && Math.abs(last.start - n.start) < 0.03) continue; // ya hay una más aguda
      out.push(n);
    }
    notes = out;
  }
  notes = notes.map(({ finger, ...rest }) => ({ ...rest, hand: 'right' }));
  return normalise(song.title, { ...song, notes, duration: undefined });
}
