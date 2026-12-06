// Notas que caen: bloques de color bajan hacia la tecla correcta; el juego espera, no castiga.
import { SONGS } from '../songs.js';
import { createFallingGame } from '../falling.js';
import { addStars } from '../progress.js';
import { buildLayout } from '../keyboard-model.js';
import { playSong } from '../playback.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const SONG_STARS = 5;
const LAYOUT = new Map(buildLayout().map((key) => [key.midi, key]));
const PX_PER_BEAT = 60; // alto de un pulso en el carril
const LOOK_BEATS = 5; // cuántos pulsos hacia arriba se ven (carril de 300 px)

const realScheduler = {
  now: () => performance.now(),
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
};

export default function caen(ctx) {
  const song = (ctx.songs ?? SONGS).find((s) => s.id === ctx.params?.songId);
  if (!song) {
    ctx.router.go('canciones');
    return {};
  }
  ctx.showPiano(true);
  const game = createFallingGame(song);
  const scheduler = ctx.scheduler ?? realScheduler;

  const view = mountView(ctx, 'caen');
  const lane = el('div', { class: 'lane', 'aria-hidden': 'true' });
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  const feedback = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  const listen = el('button', { type: 'button', class: 'btn ghost', 'data-role': 'listen' }, 'Escuchar');
  view.append(goButton('Canciones', 'canciones', 'btn ghost back'), el('h1', { class: 'title' }, song.title), listen, lane, feedback, progress);
  wireNav(view, ctx);

  // Escuchar: el piano toca la canción solo (por la salida MIDI).
  let player = null;
  function stopListening() {
    player?.stop();
    player = null;
    listen.textContent = 'Escuchar';
  }
  listen.addEventListener('click', () => {
    if (player) {
      stopListening();
      return;
    }
    feedback.textContent = '';
    listen.textContent = 'Detener';
    player = playSong(song.notes, {
      beats: song.beats,
      bpm: song.bpm,
      send: (on, channel, note, velocity) => ctx.midi.sendNote(on, channel, note, velocity),
      onDone: stopListening,
      onUnavailable() {
        stopListening();
        feedback.textContent = 'Conecta el piano para escuchar';
      },
    });
  });

  // Un elemento por nota; se crea al entrar en el carril y baja con el reloj del juego.
  const blocks = new Map();
  function render() {
    const { index, total } = game.progress();
    progress.textContent = `${index}/${total}`;
    const items = game.visible(LOOK_BEATS);
    const wanted = new Set(items.map((item) => item.index));
    for (const item of items) {
      let block = blocks.get(item.index);
      if (!block) {
        const key = LAYOUT.get(item.note);
        block = el(
          'div',
          { class: `block n-${item.note % 12}`, style: `left:${key.leftPct + key.widthPct / 2}%;transform:translateX(-50%)`, 'data-midi': item.note },
          key.name,
        );
        blocks.set(item.index, block);
        lane.append(block);
      }
      block.style.bottom = `${item.offset * PX_PER_BEAT}px`;
      block.style.height = `${Math.max(26, item.beats * PX_PER_BEAT - 8)}px`;
    }
    for (const [i, block] of blocks) {
      if (wanted.has(i)) continue;
      blocks.delete(i);
      block.classList.add('gone');
      setTimeout(() => block.remove(), 300);
    }
    ctx.piano.setTarget(items.slice(0, 1).map((item) => item.note));
    lane.classList.toggle('waiting', game.waiting());
  }

  // Animación continua al compás de la canción.
  let last = scheduler.now();
  let frameId = null;
  function frame(now) {
    game.advance(now - last);
    last = now;
    render();
    frameId = scheduler.request(frame);
  }
  const show = render;

  const offPress = ctx.input.onPress((midi) => {
    const result = game.press(midi);
    feedback.textContent = result === 'wrong' ? 'Busca la tecla marcada' : '';
    show();
    if (game.done()) {
      addStars(ctx.store, SONG_STARS);
      ctx.router.go('premio', { stars: SONG_STARS, from: 'caen', fromParams: ctx.params });
    }
  });
  const offRelease = ctx.input.onRelease((midi) => game.release(midi));

  render();
  frameId = scheduler.request(frame);
  return {
    destroy() {
      stopListening();
      if (frameId !== null) scheduler.cancel(frameId);
      offPress();
      offRelease();
      ctx.piano.clearMarks();
    },
  };
}
