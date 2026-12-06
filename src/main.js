import { createPianoView } from './piano-view.js';
import { connectMidi } from './midi-input.js';
import { keyForMidi } from './keyboard-model.js';
import { summarizeLatency } from './latency.js';
import { statusText } from './status-text.js';

const MAX_LOG = 20;
const MAX_SAMPLES = 200;

const statusEl = document.getElementById('status');
const statusLabel = document.getElementById('status-label');
const logEl = document.getElementById('log');

const samples = [];
const pressedByPointer = new Set();

function addLog(text, simulated) {
  const li = document.createElement('li');
  li.textContent = text;
  if (simulated) li.classList.add('sim');
  logEl.prepend(li);
  while (logEl.children.length > MAX_LOG) logEl.lastElementChild.remove();
}

function renderLatency() {
  const s = summarizeLatency(samples);
  document.getElementById('lat-count').textContent = String(s.count);
  document.getElementById('lat-avg').textContent = `${s.avgMs.toFixed(1)} ms`;
  document.getElementById('lat-p95').textContent = `${s.p95Ms.toFixed(1)} ms`;
  document.getElementById('lat-max').textContent = `${s.maxMs.toFixed(1)} ms`;
}

// Teclas de la pantalla: siguen funcionando aunque no haya MIDI (se marcan "simulado").
const piano = createPianoView(document.getElementById('piano'), {
  onKeyPress(midi) {
    pressedByPointer.add(midi);
    piano.setKeyDown(midi, true);
    addLog(`${keyForMidi(midi).name} · noteon · simulado`, true);
  },
  onKeyRelease(midi) {
    if (!pressedByPointer.delete(midi)) return;
    piano.setKeyDown(midi, false);
    addLog(`${keyForMidi(midi).name} · noteoff · simulado`, true);
  },
});

function onNote({ type, note, latencyMs }) {
  piano.setKeyDown(note, type === 'noteon');
  samples.push(latencyMs);
  if (samples.length > MAX_SAMPLES) samples.shift();
  addLog(`${keyForMidi(note).name} · ${type} · ${latencyMs.toFixed(1)} ms`, false);
  renderLatency();
}

function onStatus(s) {
  const { label, tone } = statusText(s);
  statusLabel.textContent = label;
  statusEl.className = `chip ${tone}`;
  // Si se pierde el piano no puede quedar ninguna tecla marcada.
  if (s.state === 'no-device') piano.releaseAll();
}

const midiReady = connectMidi({ onNote, onStatus });

// --- Luces (experimental): manda notas al piano para ver si enciende la tecla ---
const channelSelect = document.getElementById('light-channel');
for (let ch = 1; ch <= 16; ch++) channelSelect.add(new Option(String(ch), String(ch)));
const noteInput = document.getElementById('light-note');
const lightResult = document.getElementById('light-result');

async function sendLight(on) {
  const note = Number(noteInput.value);
  if (!Number.isInteger(note) || note < 36 || note > 96) {
    lightResult.textContent = 'La nota debe ser un número entero de 36 a 96';
    return;
  }
  const midi = await midiReady;
  const sent = midi.sendNote(on, Number(channelSelect.value), note, on ? 100 : 0);
  lightResult.textContent = sent
    ? 'Enviado. ¿Se encendió la luz de la tecla en el piano?'
    : 'No hay salida MIDI; revisa el cable';
}

document.getElementById('light-on').addEventListener('click', () => sendLight(true));
document.getElementById('light-off').addEventListener('click', () => sendLight(false));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Sin service worker la app sigue funcionando; solo no queda disponible sin internet.
  });
}
