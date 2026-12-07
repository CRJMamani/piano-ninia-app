import { createPianoView } from './piano-view.js';
import { connectMidi } from './midi-input.js';
import { createStore } from './store.js';
import { createUserSongs } from './usersongs.js';
import { createInput } from './input.js';
import { createRouter } from './router.js';
import { applyTheme } from './theme.js';
import { attachHold } from './hold.js';
import { addMinutes, shouldShowRest } from './progress.js';
import { statusText } from './status-text.js';
import { screens, ACTIVITIES } from './screens/index.js';

const $ = (id) => document.getElementById(id);

const store = createStore();
const userSongs = createUserSongs();
applyTheme(store.get().theme);
const input = createInput();

// --- Piano en pantalla: sus teclas emiten lo mismo que el piano real ---
const pressedByPointer = new Set();
const piano = createPianoView($('piano'), {
  onKeyPress(midi) {
    pressedByPointer.add(midi);
    piano.setKeyDown(midi, true);
    input.press(midi, 'screen');
  },
  onKeyRelease(midi) {
    if (!pressedByPointer.delete(midi)) return;
    piano.setKeyDown(midi, false);
    input.release(midi, 'screen');
  },
});

// --- MIDI ---
const rawListeners = new Set();
const midi = {
  state: 'no-device',
  deviceName: undefined,
  subscribeRaw(fn) {
    rawListeners.add(fn);
    return () => rawListeners.delete(fn);
  },
  async sendNote(on, channel, note, velocity) {
    const connection = await midiReady;
    return connection.sendNote(on, channel, note, velocity);
  },
};

function onNote(event) {
  piano.setKeyDown(event.note, event.type === 'noteon');
  if (event.type === 'noteon') input.press(event.note, 'midi');
  else input.release(event.note, 'midi');
  for (const fn of [...rawListeners]) fn(event);
}

function onStatus(s) {
  const before = midi.state;
  midi.state = s.state;
  midi.deviceName = s.deviceName;
  const { label, tone } = statusText(s);
  $('status-label').textContent = label;
  $('status').className = `chip ${tone}`;
  // Si se pierde el piano no puede quedar ninguna tecla marcada.
  if (s.state === 'no-device') piano.releaseAll();
  const here = router.current();
  if (s.state === 'connected' && here === 'conectar') router.go('inicio');
  else if (here === 'conectar') router.go('conectar'); // refresca el texto del estado
  if (before === 'connected' && s.state === 'no-device' && ACTIVITIES.has(here)) router.go('desconectado', { from: here, fromParams: router.params() });
}

let midiReady;

// --- Pantallas ---
const router = createRouter($('screen'), screens, {
  store,
  userSongs,
  input,
  piano,
  midi,
  showPiano(visible) {
    $('piano-wrap').hidden = !visible;
  },
});

const goScreen = router.go;
router.go = (name, params) => {
  goScreen(name, params);
  $('btn-home').hidden = ['conectar', 'inicio'].includes(router.current());
  $('stars').textContent = `★ ${store.get().stars}`;
};

$('btn-home').addEventListener('click', () => router.go('inicio'));
$('btn-theme').addEventListener('click', () => {
  const next = store.get().theme === 'dark' ? 'light' : 'dark';
  store.set({ theme: next });
  applyTheme(next);
});
// Zona de padres: mantener presionado el engranaje 2 s.
attachHold($('btn-gear'), 2000, () => router.go('padres'));

// --- Tiempo de uso: aviso suave una vez al día, nunca bloquea ---
setInterval(() => {
  const here = router.current();
  if (document.hidden || !ACTIVITIES.has(here)) return;
  const { overSuggestion } = addMinutes(store, 1);
  if (shouldShowRest(store, overSuggestion)) router.go('descanso', { from: here, fromParams: router.params() });
}, 60_000);

// onStatus usa router: conectar el MIDI solo cuando el router ya existe.
midiReady = connectMidi({ onNote, onStatus });
router.go('conectar');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Sin service worker la app sigue funcionando; solo no queda disponible sin internet.
  });
}
