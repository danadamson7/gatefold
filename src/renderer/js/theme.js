// A small, strict whitelist of visual themes; saved in user.settings.theme.
// This module does not touch play counts, songs, playlists, or album artwork.
export const THEMES = Object.freeze([
  { id: 'dark', label: 'Dark mode' },
  { id: 'light', label: 'Light mode' },
  { id: 'purple-haze', label: 'Purple Haze' },
]);

export function normalizeTheme(value) {
  return THEMES.some(theme => theme.id === value) ? value : 'dark';
}

export function applyTheme(value, root = typeof document === 'undefined' ? null : document.documentElement) {
  const selected = normalizeTheme(value);
  if (root) root.dataset.theme = selected;
  return selected;
}
