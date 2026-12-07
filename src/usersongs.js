// Canciones que la familia añade desde un archivo (MIDI o MusicXML). Se guardan en el
// navegador de la tablet, aparte de los ajustes, y se tocan como las demás.
import { SONGS } from './songs.js';

const KEY = 'piano-ninia-songs';
const LOWEST = 36; // C2 del Casio
const HIGHEST = 96; // C7
const MAX_NOTES = 4000;

// Sube o baja la canción por octavas enteras hasta que quepa en las 61 teclas.
export function fitToKeyboard(song) {
  const pitches = song.notes.map((n) => n.pitch);
  if (pitches.length === 0) throw new Error('La canción no tiene notas');
  const low = Math.min(...pitches);
  const high = Math.max(...pitches);
  if (high - low > HIGHEST - LOWEST) throw new Error('La canción es más ancha que las 61 teclas del piano');
  let shift = 0;
  while (low + shift < LOWEST) shift += 12;
  while (high + shift > HIGHEST) shift -= 12;
  if (low + shift < LOWEST) throw new Error('La canción es más ancha que las 61 teclas del piano');
  if (shift === 0) return song;
  return { ...song, notes: song.notes.map((n) => ({ ...n, pitch: n.pitch + shift })) };
}

const valid = (s) =>
  s && typeof s.id === 'string' && typeof s.title === 'string' && s.song && Array.isArray(s.song.notes) && s.song.notes.length > 0;

export function createUserSongs(storage = globalThis.localStorage) {
  const read = () => {
    try {
      const raw = JSON.parse(storage.getItem(KEY));
      return Array.isArray(raw) ? raw.filter(valid) : [];
    } catch {
      return [];
    }
  };
  const write = (items) => storage.setItem(KEY, JSON.stringify(items));
  return {
    list: () => read().map((s) => ({ id: s.id, title: s.title, user: true, song: s.song, notes: s.song.notes })),
    add(song, title) {
      if (song.notes.length > MAX_NOTES) throw new Error('La canción es demasiado larga');
      const fitted = fitToKeyboard(song);
      const items = read();
      const id = `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const name = (title || song.title || 'Mi canción').toString().slice(0, 60);
      items.push({ id, title: name, song: { ...fitted, title: name } });
      write(items);
      return { id, title: name, user: true, song: fitted, notes: fitted.notes };
    },
    remove(id) {
      write(read().filter((s) => s.id !== id));
    },
  };
}

export const allSongs = (ctx) => [...(ctx.songs ?? SONGS), ...(ctx.userSongs?.list() ?? [])];
