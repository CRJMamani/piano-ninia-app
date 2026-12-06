// Servicio Web MIDI: escucha todas las entradas y avisa notas y estado.
import { parseMidiMessage, buildNoteMessage } from './midi-message.js';
import { FIRST_MIDI, LAST_MIDI } from './keyboard-model.js';

export async function connectMidi({
  onNote,
  onStatus,
  requestAccess,
  now = () => performance.now(),
} = {}) {
  const noop = { sendNote: () => false, close() {} };

  const request =
    requestAccess ??
    (typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function'
      ? () => navigator.requestMIDIAccess()
      : null);

  if (!request) {
    onStatus({ state: 'unsupported' });
    return noop;
  }

  let access;
  try {
    access = await request();
  } catch {
    onStatus({ state: 'denied' });
    return noop;
  }

  // Notas que ya suenan: algunos teclados mandan la misma nota por dos canales (capa de timbre).
  const down = new Set();

  function handleMessage(event) {
    const msg = parseMidiMessage(event.data);
    if (!msg) return;
    if (msg.note < FIRST_MIDI || msg.note > LAST_MIDI) return;
    if (msg.type === 'noteon') {
      if (down.has(msg.note)) return;
      down.add(msg.note);
    } else {
      down.delete(msg.note);
    }
    onNote({
      type: msg.type,
      channel: msg.channel,
      note: msg.note,
      velocity: msg.velocity,
      latencyMs: now() - event.timeStamp,
    });
  }

  function refresh() {
    const inputs = [...access.inputs.values()];
    if (inputs.length === 0) down.clear();
    // Reasignar (no sumar) para no duplicar suscripciones.
    for (const input of inputs) input.onmidimessage = handleMessage;
    if (inputs.length === 0) onStatus({ state: 'no-device' });
    else onStatus({ state: 'connected', deviceName: inputs[0].name });
  }

  access.onstatechange = refresh;
  refresh();

  return {
    sendNote(on, channel, note, velocity) {
      const output = [...access.outputs.values()][0];
      if (!output) return false;
      output.send(buildNoteMessage(on, channel, note, velocity));
      return true;
    },
    close() {
      for (const input of access.inputs.values()) input.onmidimessage = null;
      access.onstatechange = null;
    },
  };
}
