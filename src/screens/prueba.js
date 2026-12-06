// Prueba técnica de la Fase 0: estado MIDI, registro, latencia y luces (experimental).
import { keyForMidi } from '../keyboard-model.js';
import { summarizeLatency } from '../latency.js';
import { statusText } from '../status-text.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const MAX_LOG = 20;
const MAX_SAMPLES = 200;

export default function prueba(ctx) {
  ctx.showPiano(true);
  const samples = [];
  const view = mountView(ctx, 'prueba');

  const { label, tone } = statusText(ctx.midi);
  const status = el('div', { class: `chip ${tone}` }, el('span', { class: 'dot' }), el('span', {}, label));
  const log = el('ol', { class: 'log' });
  const stat = (name) => el('dd', { 'data-stat': name }, '0');
  const stats = el('dl', { class: 'stats' }, ...['count', 'avg', 'p95', 'max'].map((n) => el('div', {}, el('dt', {}, { count: 'Muestras', avg: 'Promedio', p95: 'p95', max: 'Máximo' }[n]), stat(n))));
  const result = el('p', { class: 'hint', role: 'status' });
  const channel = el('select', {}, Array.from({ length: 16 }, (_, i) => el('option', { value: String(i + 1) }, String(i + 1))));
  const note = el('input', { type: 'number', min: '36', max: '96', value: '60' });
  const on = el('button', { type: 'button', class: 'btn' }, 'Encender');
  const off = el('button', { type: 'button', class: 'btn' }, 'Apagar');

  function render() {
    const s = summarizeLatency(samples);
    stats.querySelector('[data-stat="count"]').textContent = String(s.count);
    for (const [name, value] of [['avg', s.avgMs], ['p95', s.p95Ms], ['max', s.maxMs]]) {
      stats.querySelector(`[data-stat="${name}"]`).textContent = `${value.toFixed(1)} ms`;
    }
  }

  const stopRaw = ctx.midi.subscribeRaw?.(({ type, note: midi, latencyMs }) => {
    samples.push(latencyMs);
    if (samples.length > MAX_SAMPLES) samples.shift();
    log.prepend(el('li', {}, `${keyForMidi(midi).name} · ${type} · ${latencyMs.toFixed(1)} ms`));
    while (log.children.length > MAX_LOG) log.lastElementChild.remove();
    render();
  });

  async function send(isOn) {
    const midi = Number(note.value);
    if (!Number.isInteger(midi) || midi < 36 || midi > 96) {
      result.textContent = 'La nota debe ser un número entero de 36 a 96';
      return;
    }
    try {
      const sent = await ctx.midi.sendNote(isOn, Number(channel.value), midi, isOn ? 100 : 0);
      result.textContent = sent ? 'Enviado. ¿Se encendió la luz de la tecla en el piano?' : 'No hay salida MIDI; revisa el cable';
    } catch {
      result.textContent = 'No se pudo enviar al piano';
    }
  }
  on.addEventListener('click', () => send(true));
  off.addEventListener('click', () => send(false));

  view.append(
    goButton('Zona de padres', 'padres', 'btn ghost back'),
    el('h1', { class: 'title' }, 'Prueba del piano'),
    status,
    el('div', { class: 'panels' },
      el('section', { class: 'panel' }, el('h2', {}, 'Registro'), log),
      el('section', { class: 'panel' }, el('h2', {}, 'Latencia'), stats, el('p', { class: 'hint' }, 'Mide del navegador al código, no incluye USB ni pintado de pantalla. Un valor negativo indica desajuste de relojes. Solo cuenta el piano real.')),
    ),
    el('section', { class: 'panel lights' }, el('h2', {}, 'Luces (experimental)'), el('div', { class: 'lights-form' }, el('label', {}, 'Canal', channel), el('label', {}, 'Nota (36 a 96)', note), on, off), result),
  );
  wireNav(view, ctx);
  return { destroy: () => stopRaw?.() };
}
