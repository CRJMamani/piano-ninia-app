// Tocar: el reproductor de notas que caen en 3D, adaptado de Keylight (GPL-3.0 o posterior).
// Velocidades: Esperar (la canción se detiene hasta que toca la nota), 0.5x, 0.75x y normal.
// Escuchar: el piano toca la canción por MIDI. Al terminar da entre 1 y 5 estrellas.
import { allSongs } from '../usersongs.js';
import { toSong } from '../keylight/adapt.js';
import { Player } from '../keylight/player.js';
import { SongScheduler } from '../keylight/scheduler.js';
import { createOutput } from '../keylight/output.js';
import { drawScene, setKeyCount, noteName } from '../keylight/views.js';
import { DEFAULT_STATE } from '../store.js';
import { addStars } from '../progress.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const ALL_KEYS = 61; // todo el Casio: de C2 (36) a C7 (96)
const NEAR_KEYS = 24; // vista cercana: dos octavas; los botones de octava mueven la ventana
const LOWEST = 36;
const SPEEDS = [
  ['wait', 'Esperar'],
  ['0.5', '0.5x'],
  ['0.75', '0.75x'],
  ['1', 'Normal'],
];
const LABELS = { off: 'Etiquetas: no', names: 'Etiquetas: notas', fingers: 'Etiquetas: dedos' };
const LABEL_ORDER = ['off', 'names', 'fingers'];
const VIEWS = { CASCADE: 'Cascada', RAINBOW: 'Arcoíris', COLORNOTE: 'Color', CLASSIC: 'Clásica' };
const VIEW_ORDER = ['CASCADE', 'RAINBOW', 'COLORNOTE', 'CLASSIC'];
const COUNT_IN_BEATS = 4;
import { createStreak } from '../streak.js';
const TIMED = new Set(['perfect', 'good', 'early', 'late']);

const realFrames = {
  now: () => performance.now(),
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
};

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const nextIn = (list, value) => list[(list.indexOf(value) + 1) % list.length];

export default function tocar(ctx) {
  const entry = allSongs(ctx).find((s) => s.id === ctx.params?.songId);
  if (!entry) {
    ctx.router.go('canciones');
    return {};
  }
  ctx.showPiano(false); // el escenario dibuja su propio teclado
  const frames = ctx.scheduler ?? realFrames;
  const prefs = { ...DEFAULT_STATE.settings.tocar, ...ctx.store.get().settings.tocar };
  const savePrefs = (patch) => {
    Object.assign(prefs, patch);
    ctx.store.set({ settings: { tocar: { ...prefs } } });
  };

  // Reloj de audio: se crea al primer toque (los navegadores lo exigen) salvo que el test lo inyecte.
  let audio = ctx.audioContext ?? null;
  const getAudio = () => audio ?? (audio = new (globalThis.AudioContext ?? globalThis.webkitAudioContext)());

  const streak = createStreak();
  let cheerTimer = null;
  const feedback = new Map(); // nota -> { kind, until }
  const held = new Set();
  let watching = false;
  let finished = false;
  let destroyed = false;
  let frameId = null;

  const song = entry.song ?? toSong(entry);
  const player = new Player({ getCtx: getAudio, onJudgement, onFinish });
  player.load(song);
  player.setView(prefs.view);
  player.setNoteLabels(prefs.labels);
  const output = createOutput(ctx.midi, getAudio, { onUnavailable: () => (hint.textContent = 'Conecta el piano para escuchar') });
  const klScheduler = new SongScheduler(output);
  let keys = prefs.allKeys ? ALL_KEYS : NEAR_KEYS;
  setKeyCount(keys);
  player.setWindowKeys(keys);
  if (keys === ALL_KEYS) player.setWindowStart(LOWEST);

  // ---------- pantalla ----------
  const view = mountView(ctx, 'tocar');
  const canvas = el('canvas', { class: 'stage', 'aria-label': 'Notas que caen' });
  const streakBadge = el('div', { class: 'streak', 'data-role': 'streak', 'aria-live': 'polite', hidden: true });
  const hint = el('div', { class: 'feedback', 'data-role': 'feedback', 'aria-live': 'polite' });
  const speedButtons = SPEEDS.map(([value, label]) => el('button', { type: 'button', class: 'chip', 'data-speed': value }, label));
  const listen = el('button', { type: 'button', class: 'chip', 'data-role': 'listen' }, 'Escuchar');
  const labels = el('button', { type: 'button', class: 'chip', 'data-role': 'labels' });
  const viewButton = el('button', { type: 'button', class: 'chip', 'data-role': 'view' });
  const count = el('button', { type: 'button', class: 'chip', 'data-role': 'count' });
  const octaveDown = el('button', { type: 'button', class: 'chip', 'data-role': 'octave-down', 'aria-label': 'Octava más grave' }, '−');
  const octaveUp = el('button', { type: 'button', class: 'chip', 'data-role': 'octave-up', 'aria-label': 'Octava más aguda' }, '+');
  const keysButton = el('button', { type: 'button', class: 'chip', 'data-role': 'keys' });
  const fullButton = el('button', { type: 'button', class: 'chip', 'data-role': 'full' }, '⛶ Pantalla completa');
  const range = el('span', { class: 'range', 'data-role': 'range' });
  const restart = el('button', { type: 'button', class: 'chip', 'data-role': 'restart' }, 'Reiniciar');
  const play = el('button', { type: 'button', class: 'play', 'data-role': 'play', 'aria-label': 'Tocar' }, '▶');
  const time = el('span', { class: 'time', 'data-role': 'time' });
  const scrub = el('input', { type: 'range', class: 'scrub', min: '0', max: String(Math.ceil(song.duration * 100)), value: '0', 'aria-label': 'Posición' });

  view.append(
    el(
      'div',
      { class: 'topbar' },
      goButton('‹', 'canciones', 'chip back'),
      el('h1', { class: 'song-title' }, entry.title),
      el('div', { class: 'segment', role: 'group', 'aria-label': 'Velocidad' }, speedButtons),
      listen,
      labels,
      viewButton,
      count,
      keysButton,
      el('div', { class: 'octave' }, octaveDown, range, octaveUp),
      restart,
      fullButton,
    ),
    el('div', { class: 'stage-wrap' }, canvas, streakBadge), // la racha va sobre el escenario
    hint,
    el('div', { class: 'bottombar' }, play, time, scrub),
  );
  wireNav(view, ctx);

  // ---------- reglas ----------
  function applySpeed() {
    if (prefs.speed === 'wait') {
      player.setMode('PRACTISE');
      player.setAdvancement('pauseAndSnap');
      player.setRate(1);
    } else {
      player.setMode('PLAY');
      player.setRate(Number(prefs.speed));
    }
    player.setCountIn(prefs.countIn ? COUNT_IN_BEATS : 0);
  }
  function syncControls() {
    for (const b of speedButtons) b.setAttribute('aria-pressed', String(b.dataset.speed === prefs.speed));
    labels.textContent = LABELS[prefs.labels];
    viewButton.textContent = `Vista: ${VIEWS[prefs.view]}`;
    count.textContent = prefs.countIn ? 'Cuenta: sí' : 'Cuenta: no';
    count.setAttribute('aria-pressed', String(prefs.countIn));
    listen.textContent = watching ? 'Detener' : 'Escuchar';
    keysButton.textContent = keys === ALL_KEYS ? 'Teclas: 61' : 'Teclas: 24';
    octaveDown.hidden = octaveUp.hidden = keys === ALL_KEYS;
    range.textContent = `${noteName(player.windowStart)}–${noteName(player.windowStart + keys - 1)}`;
  }

  function stopWatching() {
    if (!watching) return;
    watching = false;
    output.cancel();
    player.pause();
    applySpeed();
    player.restart(false);
    syncControls();
  }
  function showStreak(message) {
    clearTimeout(cheerTimer);
    if (streak.count < 2 && !message) {
      streakBadge.hidden = true;
      return;
    }
    streakBadge.hidden = false;
    streakBadge.textContent = '';
    streakBadge.append(el('strong', {}, `🔥 ${streak.count} seguidas`));
    if (message) {
      streakBadge.append(el('span', { class: 'cheer' }, message));
      cheerTimer = setTimeout(() => showStreak(null), 1800);
    }
  }
  function onJudgement(res) {
    if (!res) return;
    if (TIMED.has(res.kind) || res.kind === 'cold' || res.kind === 'hinted') showStreak(streak.hit().message);
    else if (res.kind === 'wrong' || res.kind === 'missed' || res.kind === 'broken') {
      streak.miss();
      showStreak(null);
    }
    const now = performance.now();
    if (res.kind === 'broken') hint.textContent = 'Mantén la tecla presionada hasta que termine la nota';
    else if (res.kind === 'missed') feedback.set(res.pitch, { kind: 'missed', until: now + 420 });
    else if (TIMED.has(res.kind)) feedback.set(res.pitch, { kind: res.kind, until: now + 220 });
    else if (res.kind === 'cold') feedback.set(res.pitch, { kind: 'perfect', until: now + 220 });
    else if (res.kind === 'hinted') feedback.set(res.pitch, { kind: 'good', until: now + 220 });
    if (TIMED.has(res.kind) || res.kind === 'cold' || res.kind === 'hinted') hint.textContent = '';
  }
  function onFinish(summary) {
    if (watching) {
      stopWatching();
      return;
    }
    if (finished) return;
    finished = true;
    const stars = Math.max(1, summary.starRating);
    addStars(ctx.store, stars);
    ctx.router.go('premio', { stars, from: 'tocar', fromParams: ctx.params });
  }

  // ---------- acciones ----------
  for (const b of speedButtons) {
    b.addEventListener('click', () => {
      if (watching) stopWatching();
      savePrefs({ speed: b.dataset.speed });
      applySpeed();
      syncControls();
    });
  }
  play.addEventListener('click', () => {
    if (watching) stopWatching();
    getAudio().resume?.();
    player.toggle();
  });
  listen.addEventListener('click', () => {
    if (watching) {
      stopWatching();
      return;
    }
    hint.textContent = '';
    getAudio().resume?.();
    player.pause();
    watching = true;
    player.setMode('WATCH');
    player.setRate(prefs.speed === 'wait' ? 1 : Number(prefs.speed));
    player.setCountIn(0);
    player.restart(false);
    player.play();
    syncControls();
  });
  labels.addEventListener('click', () => {
    savePrefs({ labels: nextIn(LABEL_ORDER, prefs.labels) });
    player.setNoteLabels(prefs.labels);
    syncControls();
  });
  viewButton.addEventListener('click', () => {
    savePrefs({ view: nextIn(VIEW_ORDER, prefs.view) });
    player.setView(prefs.view);
    syncControls();
  });
  count.addEventListener('click', () => {
    savePrefs({ countIn: !prefs.countIn });
    player.setCountIn(watching ? 0 : prefs.countIn ? COUNT_IN_BEATS : 0);
    syncControls();
  });
  const shift = (octaves) => {
    const start = Math.max(LOWEST, Math.min(96 - keys + 1, player.windowStart + octaves * 12));
    player.setWindowStart(start);
    syncControls();
  };
  keysButton.addEventListener('click', () => {
    const wasPlaying = player.active;
    keys = keys === ALL_KEYS ? NEAR_KEYS : ALL_KEYS;
    savePrefs({ allKeys: keys === ALL_KEYS });
    setKeyCount(keys);
    player.setWindowKeys(keys);
    if (keys === ALL_KEYS) player.setWindowStart(LOWEST);
    if (wasPlaying && !player.active) player.play();
    syncControls();
  });
  // Pantalla completa: oculta la barra de la app y, si el navegador deja, también la suya.
  const setFull = (on) => {
    document.body.classList.toggle('full', on);
    fullButton.textContent = on ? '✕ Salir' : '⛶ Pantalla completa';
  };
  const onFullscreenChange = () => setFull(!!document.fullscreenElement);
  const leaveFull = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
    setFull(false);
  };
  fullButton.addEventListener('click', () => {
    if (document.body.classList.contains('full')) return leaveFull();
    setFull(true);
    document.documentElement.requestFullscreen?.()?.catch?.(() => {});
  });
  document.addEventListener('fullscreenchange', onFullscreenChange);
  octaveDown.addEventListener('click', () => shift(-1));
  octaveUp.addEventListener('click', () => shift(1));
  restart.addEventListener('click', () => {
    if (watching) stopWatching();
    finished = false;
    streak.reset();
    showStreak(null);
    player.restart(false);
  });
  scrub.addEventListener('input', () => player.seek(Number(scrub.value) / 100));

  // Tocar una tecla del escenario con el dedo.
  let geo = null;
  const touching = new Map();
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect?.() ?? { left: 0, top: 0 };
    const index = geo?.keyAt?.(event.clientX - rect.left, event.clientY - rect.top) ?? -1;
    if (index < 0) return;
    const midi = player.windowStart + index;
    touching.set(event.pointerId ?? 0, midi);
    ctx.input.press(midi, 'screen');
  });
  const lift = (event) => {
    const midi = touching.get(event.pointerId ?? 0);
    if (midi === undefined) return;
    touching.delete(event.pointerId ?? 0);
    ctx.input.release(midi, 'screen');
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  const offPress = ctx.input.onPress((midi) => {
    held.add(midi);
    if (!watching) player.noteOn(midi);
  });
  const offRelease = ctx.input.onRelease((midi) => {
    held.delete(midi);
    if (!watching) player.noteOff(midi); // una nota larga se mantiene hasta que termina
  });

  // ---------- fotograma ----------
  const draw = ctx.draw ?? drawScene;
  const ctx2d = ctx.draw ? null : canvas.getContext?.('2d') ?? null;
  const dpr = () => globalThis.devicePixelRatio || 1;
  let shownTime = '';

  function paint(snap) {
    const W = canvas.clientWidth || 800;
    const H = canvas.clientHeight || 420;
    if (ctx2d) {
      const ratio = dpr();
      if (canvas.width !== Math.round(W * ratio) || canvas.height !== Math.round(H * ratio)) {
        canvas.width = Math.round(W * ratio);
        canvas.height = Math.round(H * ratio);
      }
      ctx2d.setTransform(ratio, 0, 0, ratio, 0, 0);
    } else if (!ctx.draw) {
      return;
    }
    const nowMs = performance.now();
    for (const [pitch, fb] of feedback) if (fb.until <= nowMs) feedback.delete(pitch);
    geo = draw(ctx2d, W, H, {
      position: snap.position,
      notes: player.speedNotes,
      activeNotes: snap.activeNotes,
      upcomingNotes: snap.upcomingNotes,
      view: snap.view,
      noteLabels: snap.noteLabels,
      windowStart: snap.windowStart,
      waiting: snap.waiting,
      needPitches: snap.needPitches,
      playing: snap.playing,
      countInStart: snap.countInStart,
      countInUntil: snap.countInUntil,
      countInSeconds: snap.countInSeconds,
      countIn: player.countIn,
      tempo: snap.tempo,
      now: snap.now,
      handFilter: snap.handFilter,
      loop: snap.loop,
      held,
      waitNotes: snap.waitNotes,
      feedback,
      backdrop: null,
    });
  }

  function frame() {
    frameId = null;
    if (destroyed) return;
    const snap = player.tick();
    if (audio) klScheduler.pump(player, { ctx: audio, accompany: false, band: null });
    paint(snap);
    const label = `${clock(Math.min(snap.position, song.duration))} / ${clock(song.duration)}`;
    if (label !== shownTime) {
      shownTime = label;
      time.textContent = label;
      scrub.value = String(Math.round(Math.max(0, snap.position) * 100));
    }
    play.textContent = player.active ? '❚❚' : '▶';
    play.setAttribute('aria-label', player.active ? 'Pausa' : 'Tocar');
    frameId = frames.request(frame);
  }

  applySpeed();
  syncControls();
  frameId = frames.request(frame);

  return {
    destroy() {
      destroyed = true;
      if (frameId !== null) frames.cancel(frameId);
      output.cancel();
      player.pause();
      offPress();
      offRelease();
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      leaveFull();
      ctx.piano?.clearMarks?.();
    },
  };
}
