// Interpreta y construye mensajes MIDI de nota. Todo lo demás se ignora.

export function parseMidiMessage(data) {
  if (!data || data.length < 3) return null;
  const status = data[0] & 0xf0;
  const channel = (data[0] & 0x0f) + 1;
  const note = data[1];
  const velocity = data[2];
  if (status === 0x90) {
    return { type: velocity === 0 ? 'noteoff' : 'noteon', channel, note, velocity };
  }
  if (status === 0x80) {
    return { type: 'noteoff', channel, note, velocity };
  }
  return null;
}

export function buildNoteMessage(on, channel, note, velocity) {
  return [(on ? 0x90 : 0x80) | (channel - 1), note, velocity];
}
