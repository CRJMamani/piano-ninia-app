import { allSongs } from '../usersongs.js';
import { loadSongFile } from '../keylight/songloader.js';
import { groupParts, suggestParts, pickParts } from '../songparts.js';
import { noteName } from '../keylight/views.js';
import { el, mountView, goButton } from './dom.js';

export default function canciones(ctx) {
  ctx.showPiano(false);
  const view = mountView(ctx, 'canciones');
  const cards = el('div', { class: 'cards' });
  const panelHolder = el('div', {});
  const status = el('div', { class: 'feedback', 'data-role': 'import-status', 'aria-live': 'polite' });
  const picker = el('input', { type: 'file', accept: '.mid,.midi,.xml,.musicxml', hidden: true, 'data-role': 'import-file' });
  const add = el('button', { type: 'button', class: 'btn', 'data-role': 'import' }, '＋ Añadir canción');

  function renderCards() {
    cards.replaceChildren(
      ...allSongs(ctx).map((song) =>
        el(
          'div',
          { class: 'card-wrap' },
          el('button', { type: 'button', class: 'card', 'data-song': song.id }, el('strong', {}, song.title), el('span', { class: 'hint' }, `${song.notes.length} notas`)),
          song.user ? el('button', { type: 'button', class: 'btn ghost remove-song', 'data-remove': song.id, 'aria-label': `Borrar ${song.title}` }, '🗑') : null,
        ),
      ),
    );
  }
  renderCards();

  view.append(
    goButton('Inicio', 'inicio', 'btn ghost back'),
    el('h1', { class: 'title' }, 'Elige una canción'),
    cards,
    ctx.userSongs ? el('div', { class: 'import' }, add, picker, el('span', { class: 'hint' }, 'Archivos MIDI (.mid) o MusicXML (.xml)')) : null,
    panelHolder,
    status,
  );

  add.addEventListener('click', () => picker.click());
  function addSong(parsed, file) {
    const entry = ctx.userSongs.add(parsed, parsed.title || file.name.replace(/\.[^.]+$/, ''));
    status.textContent = `¡Añadida: ${entry.title}!`;
    renderCards();
  }
  // Un MIDI con varios instrumentos: ella (o quien la ayuda) elige cuáles tocar.
  function choose(parsed, file, parts) {
    const suggested = new Set(suggestParts(parts));
    const boxes = parts.map((p) =>
      el('label', { class: 'part' }, el('input', { type: 'checkbox', 'data-part': p.key, checked: suggested.has(p.key) }), ` ${p.label} · ${p.count} notas · ${noteName(p.low)}–${noteName(p.high)}`),
    );
    const only = el('input', { type: 'checkbox', 'data-role': 'melody-only', checked: true });
    const done = () => panelHolder.replaceChildren();
    const confirm = el('button', { type: 'button', class: 'btn', 'data-role': 'parts-add' }, 'Añadir');
    const cancel = el('button', { type: 'button', class: 'btn ghost', 'data-role': 'parts-cancel' }, 'Cancelar');
    confirm.addEventListener('click', () => {
      const keys = [...panelHolder.querySelectorAll('[data-part]')].filter((b) => b.checked).map((b) => b.dataset.part);
      try {
        addSong(pickParts(parsed, keys, { melodyOnly: only.checked }), file);
        done();
      } catch (error) {
        status.textContent = `No se pudo añadir: ${error.message}`;
      }
    });
    cancel.addEventListener('click', () => {
      done();
      status.textContent = '';
    });
    panelHolder.replaceChildren(
      el(
        'div',
        { class: 'parts', 'data-role': 'parts' },
        el('strong', {}, 'Este archivo trae varios instrumentos. Elige la melodía:'),
        boxes,
        el('label', { class: 'part' }, only, ' Solo la nota más aguda de cada momento (más fácil)'),
        el('div', { class: 'actions' }, confirm, cancel),
      ),
    );
    status.textContent = '';
  }
  picker.addEventListener('change', async () => {
    const file = picker.files?.[0];
    if (!file) return;
    status.textContent = 'Leyendo la canción…';
    try {
      const parsed = await (ctx.loadSong ?? loadSongFile)(file);
      const parts = groupParts(parsed);
      if (parts.length > 1) choose(parsed, file, parts);
      else addSong(parsed, file);
    } catch (error) {
      status.textContent = `No se pudo añadir: ${error.message}`;
    }
    picker.value = '';
  });
  view.addEventListener('click', (event) => {
    const remove = event.target.closest?.('[data-remove]');
    if (remove) {
      const entry = allSongs(ctx).find((s) => s.id === remove.dataset.remove);
      if (entry && (ctx.confirm ?? globalThis.confirm)?.(`¿Borrar "${entry.title}"?`)) {
        ctx.userSongs.remove(entry.id);
        renderCards();
      }
      return;
    }
    const target = event.target.closest?.('[data-song]');
    if (target) ctx.router.go('tocar', { songId: target.dataset.song });
    if (event.target.closest?.('[data-go]')) ctx.router.go(event.target.closest('[data-go]').dataset.go);
  });
  return {};
}
