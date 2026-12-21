// Punto común entre el endpoint y el script estático: opciones -> SVG.
import { getProfile } from './github.js';
import { languages, totals } from './metrics.js';
import { resolveTheme } from './themes.js';
import { card } from './svg.js';
import { applyTemplates } from './templates.js';

const clamp = (v, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(Math.max(n, lo), hi) : undefined; };
const list = v => (v ? String(v).split(',').map(s => s.trim()).filter(Boolean) : []);

export function parseOptions(input, userTemplates) {
  const q = applyTemplates(input, userTemplates);
  return {
    user: q.user || q.username,
    modules: list(q.modules).length ? list(q.modules) : ['stats', 'radar'],
    weight: q.weight === 'size' ? 'size' : 'count',
    top: Math.min(Math.max(parseInt(q.top, 10) || 6, 1), 12),
    exclude: list(q.exclude),
    forks: q.forks === '1' || q.forks === 'true',
    theme: resolveTheme(q.theme, q),
    layout: q.layout === 'banner' ? 'banner' : 'card',
    width: clamp(q.width, 300, 1600),
    height: clamp(q.height, 60, 600),
    title: q.title ? String(q.title).slice(0, 60) : undefined,
    subtitle: q.subtitle !== undefined ? String(q.subtitle).slice(0, 120) : undefined,
    labels: q.labels !== '0' && q.labels !== 'false',
    stats: list(q.stats),
  };
}

export async function render(o) {
  const profile = await getProfile(o.user, { forks: o.forks });
  const data = {
    langs: languages(profile.repos, o),
    totals: totals(profile, o.stats),
    info: profile.info,
  };
  return card(o.modules, data, o.theme, o);
}
