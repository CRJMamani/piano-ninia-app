// Notas que caen: bloques de color bajan por la guía de su tecla hasta la línea, al compás de la canción.
// Modo "espera": si no toca a tiempo el bloque espera en la línea. Modo "continúa": sigue y explota.
// Las notas largas se mantienen presionadas hasta que el bloque termina de cruzar la línea.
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
const MAX_FRAME_MS = 250; // una pestaña en segundo plano no debe hacer explotar las notas
const BOOM_MS = 600;

const MODE_LABEL = { wait: 'Si fallo: espera', flow: 'Si fallo: continúa' };

const realScheduler = {
  now: () => performance.now(),
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
};

const centerOf = (key) => `${key.leftPct + key.widthPct / 2}%`;

// 5 estrellas; en modo "continúa" cada 20 % de notas falladas quita una (mínimo 1).
function starsFor(game) {
  const { total } = game.progress();
  return Math.max(1, SONG_STARS - Math.floor((SONG_STARS * game.misses()) / total));
}

export default function caen(ctx) {
  const song = (ctx.songs ?? SONGS).find((s) => s.id === ctx.params?.songId);
  if (!song) {
    ctx.router.go('canciones');
    return {};
  }
  ctx.showPiano(true);
  const scheduler = ctx.scheduler ?? realScheduler;
  const modeNow = () => (ctx.store.get().settings.fallMode === 'flow' ? 'flow' : 'wait');
  let game = createFallingGame(song, { mode: modeNow() });

  const view = mountView(ctx, 'caen');
  const lane = el('div', { class: 'lane', 'aria-hidden': 'true' });
  // Una guía vertical por tecla: la de la nota que toca se ilumina.
  const guides = new Map();
  for (const [midi, key] of LAYOUT) {
    const guide = el('div', { class: `guide ${key.isBlack ? 'black' : 'white'}`, style: `left:${centerOf(key)}`, 'data-midi': midi });
    guides.set(midi, guide);
    lane.append(guide);
  }
  const progress = el('div', { class: 'progress', 'data-role': 'progress' });
  const feedback = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  const listen = el('button', { type: 'button', class: 'btn ghost', 'data-role': 'listen' }, 'Escuchar');
  const mode = el('button', { type: 'button', class: 'btn ghost', 'data-role': 'mode' }, MODE_LABEL[modeNow()]);
  view.append(goButton('Canciones', 'canciones', 'btn ghost back'), el('h1', { class: 'title' }, song.title), el('div', { class: 'actions' }, listen, mode), lane, feedback, progress);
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
  const exploding = new Set();
  let finished = false;

  function render() {
    progress.textContent = `${game.hits()}/${game.progress().total}`;
    const items = game.visible(LOOK_BEATS);
    const wanted = new Set(items.map((item) => item.index));
    for (const item of items) {
      let block = blocks.get(item.index);
      if (!block) {
        const key = LAYOUT.get(item.note);
        block = el('div', { class: `block n-${item.note % 12}`, style: `left:${centerOf(key)};transform:translateX(-50%)`, 'data-midi': item.note }, key.name);
        blocks.set(item.index, block);
        lane.append(block);
      }
      block.style.bottom = `${item.offset * PX_PER_BEAT}px`;
      block.style.height = `${Math.max(26, item.beats * PX_PER_BEAT - 8)}px`;
      block.classList.toggle('holding', Boolean(item.holding));
    }
    for (const [i, block] of blocks) {
      if (wanted.has(i)) continue;
      blocks.delete(i);
      const boom = exploding.delete(i);
      block.classList.add(boom ? 'boom' : 'gone');
      setTimeout(() => block.remove(), boom ? BOOM_MS : 300);
    }
    // Tecla que toca: la nota que se está manteniendo o, si no hay, la próxima.
    const target = items.find((item) => item.holding) ?? items[0];
    ctx.piano.setTarget(target ? [target.note] : []);
    for (const [midi, guide] of guides) guide.classList.toggle('target', target?.note === midi);
    lane.classList.toggle('waiting', game.waiting());
  }

  function finishIfDone() {
    if (finished || !game.done()) return;
    finished = true;
    const stars = starsFor(game);
    addStars(ctx.store, stars);
    ctx.router.go('premio', { stars, from: 'caen', fromParams: ctx.params });
  }

  // Animación continua al compás de la canción.
  let last = scheduler.now();
  let frameId = null;
  function frame(now) {
    for (const i of game.advance(Math.min(now - last, MAX_FRAME_MS))) exploding.add(i);
    last = now;
    render();
    finishIfDone();
    if (!finished) frameId = scheduler.request(frame);
  }

  function restart() {
    for (const block of blocks.values()) block.remove();
    blocks.clear();
    exploding.clear();
    game = createFallingGame(song, { mode: modeNow() });
    finished = false;
    feedback.textContent = '';
    last = scheduler.now();
    render();
  }
  mode.addEventListener('click', () => {
    ctx.store.set({ settings: { fallMode: modeNow() === 'wait' ? 'flow' : 'wait' } });
    mode.textContent = MODE_LABEL[modeNow()];
    restart();
  });

  const offPress = ctx.input.onPress((midi) => {
    const result = game.press(midi);
    feedback.textContent = result === 'wrong' ? 'Busca la tecla marcada' : '';
    render();
    finishIfDone();
  });
  const offRelease = ctx.input.onRelease((midi) => {
    const result = game.release(midi);
    if (result) {
      if (modeNow() === 'flow') exploding.add(result.broken); // en "espera" el bloque se queda para reintentar
      feedback.textContent = 'Mantén la tecla presionada hasta que termine la nota';
    }
    render();
  });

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
