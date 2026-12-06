// Texto y tono del chip de estado del piano.
export function statusText({ state, deviceName }) {
  switch (state) {
    case 'connected':
      return { label: `Piano conectado: ${deviceName}`, tone: 'ok' };
    case 'no-device':
      return { label: 'Conecta el piano con el cable USB', tone: 'warn' };
    case 'denied':
      return {
        label: 'Permiso MIDI denegado. Permítelo en el candado de la barra de direcciones',
        tone: 'error',
      };
    case 'unsupported':
      return { label: 'Este navegador no permite MIDI. Usa Chrome', tone: 'error' };
    default:
      return { label: 'Estado desconocido', tone: 'warn' };
  }
}
