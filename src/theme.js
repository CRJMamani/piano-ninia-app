export const THEMES = ['dark', 'light'];

export function applyTheme(theme) {
  document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : 'dark';
}
