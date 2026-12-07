// Estado guardado en el dispositivo. Datos dañados o de otra versión → valores por defecto.
const KEY = 'piano-ninia-v1';

export const DEFAULT_STATE = {
  version: 1,
  theme: 'dark',
  stars: 0,
  stopsDone: [],
  settings: { ops: ['add', 'sub'], max: 20, dailyMinutes: 15, fallMode: 'wait', tocar: { speed: 'wait', labels: 'fingers', view: 'CASCADE', countIn: true, allKeys: true } },
  minutesToday: { date: '', minutes: 0 },
  restShownOn: '',
};

const clone = (value) => JSON.parse(JSON.stringify(value));

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Cada campo se valida por separado: uno roto vuelve a su valor por defecto sin tumbar la app.
function sanitize(raw) {
  const out = clone(DEFAULT_STATE);
  if (raw.theme === 'dark' || raw.theme === 'light') out.theme = raw.theme;
  if (Number.isInteger(raw.stars) && raw.stars >= 0) out.stars = raw.stars;
  if (Array.isArray(raw.stopsDone) && raw.stopsDone.every((id) => typeof id === 'string')) out.stopsDone = raw.stopsDone;
  const s = isPlainObject(raw.settings) ? raw.settings : {};
  if (Array.isArray(s.ops) && s.ops.length > 0 && s.ops.every((op) => op === 'add' || op === 'sub')) out.settings.ops = [...new Set(s.ops)];
  if ([10, 20, 30].includes(s.max)) out.settings.max = s.max;
  if (Number.isInteger(s.dailyMinutes) && s.dailyMinutes > 0 && s.dailyMinutes <= 240) out.settings.dailyMinutes = s.dailyMinutes;
  if (s.fallMode === 'wait' || s.fallMode === 'flow') out.settings.fallMode = s.fallMode;
  const t = isPlainObject(s.tocar) ? s.tocar : {};
  if (['wait', '0.5', '0.75', '1'].includes(t.speed)) out.settings.tocar.speed = t.speed;
  if (['off', 'names', 'fingers'].includes(t.labels)) out.settings.tocar.labels = t.labels;
  if (['CASCADE', 'RAINBOW', 'COLORNOTE', 'CLASSIC'].includes(t.view)) out.settings.tocar.view = t.view;
  if (typeof t.countIn === 'boolean') out.settings.tocar.countIn = t.countIn;
  if (typeof t.allKeys === 'boolean') out.settings.tocar.allKeys = t.allKeys;
  const m = raw.minutesToday;
  if (isPlainObject(m) && typeof m.date === 'string' && Number.isFinite(m.minutes) && m.minutes >= 0) out.minutesToday = { date: m.date, minutes: m.minutes };
  if (typeof raw.restShownOn === 'string') out.restShownOn = raw.restShownOn;
  return out;
}

export function createStore(storage) {
  try {
    storage ??= globalThis.localStorage;
  } catch {
    storage = null; // almacenamiento bloqueado por el navegador
  }
  function load() {
    try {
      const parsed = JSON.parse(storage.getItem(KEY));
      if (!isPlainObject(parsed) || parsed.version !== DEFAULT_STATE.version) return clone(DEFAULT_STATE);
      return sanitize(parsed);
    } catch {
      return clone(DEFAULT_STATE);
    }
  }

  let state = load();

  function save() {
    try {
      storage?.setItem(KEY, JSON.stringify(state));
    } catch {
      // Sin espacio o sin acceso: la app sigue funcionando con el estado en memoria.
    }
  }

  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch, settings: { ...state.settings, ...(patch.settings ?? {}) } };
      save();
      return state;
    },
    reset() {
      state = clone(DEFAULT_STATE);
      save();
    },
  };
}
