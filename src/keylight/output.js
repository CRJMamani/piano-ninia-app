// Salida del programador de Keylight: en vez de sintetizar en la tablet, las notas suenan en el Casio por MIDI.
// `at` es la hora del reloj de audio (AudioContext.currentTime); se traduce a un retardo en milisegundos.
const CHANNEL = 1;

export function createOutput(midi, getCtx, { onUnavailable } = {}) {
  const timers = new Set();
  const sounding = new Set();

  const delayMs = (at) => Math.max(0, (at - (getCtx()?.currentTime ?? 0)) * 1000);
  function later(ms, fn) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }
  async function send(on, pitch, velocity) {
    const ok = await midi.sendNote(on, CHANNEL, pitch, velocity);
    if (ok === false && on) onUnavailable?.();
  }

  return {
    note(pitch, velocity, at, dur) {
      later(delayMs(at), () => {
        sounding.add(pitch);
        send(true, pitch, velocity);
        later(dur * 1000, () => {
          sounding.delete(pitch);
          send(false, pitch, 0);
        });
      });
    },
    cancel() {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      for (const pitch of sounding) send(false, pitch, 0);
      sounding.clear();
    },
    // Clic del metrónomo y de la cuenta de entrada: un pitido corto en la tablet.
    click(accent, at) {
      const ctx = getCtx();
      if (!ctx?.createOscillator) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = accent ? 1500 : 1000;
      gain.gain.setValueAtTime(0.25, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.07);
    },
    bass() {},
    hat() {},
  };
}
