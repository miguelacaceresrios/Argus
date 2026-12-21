export const themes = {
  dark:  { bg: '#0d0d0d', fg: '#e6e6e6', muted: '#6b6b6b', grid: '#262626', accent: '#ff3333' },
  light: { bg: '#ffffff', fg: '#1a1a1a', muted: '#8a8a8a', grid: '#e4e4e4', accent: '#d62828' },
  mono:  { bg: '#000000', fg: '#ffffff', muted: '#7a7a7a', grid: '#1f1f1f', accent: '#ffffff' },
  paper: { bg: '#f4f1ea', fg: '#2b2925', muted: '#8c867a', grid: '#ddd7ca', accent: '#b5462f' },
  rainbow: { bg: '#0b0b12', fg: '#ffffff', muted: '#9aa0b5', grid: '#23233a', accent: 'url(#argus-rainbow)', title: 'url(#argus-rainbow)', border: 'url(#argus-rainbow)' },
  aurora:    { bg: '#12002b', fg: '#fdf6ff', muted: '#c77dff', grid: '#3a0f6b', accent: 'url(#argus-aurora)', title: 'url(#argus-aurora)', border: 'url(#argus-aurora)' },
  steel: { bg: '#111418', fg: '#d8dee6', muted: '#5f6b78', grid: '#232a32', accent: '#7aa2c8' },
};

// Cualquier color se puede sobreescribir por query: ?accent=00ff88&bg=000000
export function resolveTheme(name, overrides = {}) {
  const t = { ...(themes[name] || themes.dark) };
  for (const k of Object.keys(t)) {
    const v = overrides[k];
    if (v && /^[0-9a-f]{3,8}$/i.test(v)) t[k] = `#${v}`;
  }
  return t;
}
