// Punto común entre el endpoint, el script estático y el editor: opciones -> datos -> SVG.
import { getProfile, getAvatar } from './github.js';
import { languages, totals, topRepos, timeline, mentions } from './metrics.js';
import { resolveTheme } from './themes.js';
import { card, FONTS } from './svg.js';
import { applyTemplates } from './templates.js';

const clamp = (v, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(Math.max(n, lo), hi) : undefined; };
const list = v => (v ? String(v).split(',').map(s => s.trim()).filter(Boolean) : []);
const yes = v => v === '1' || v === 'true';

export const LAYOUTS = ['card', 'banner', 'grid'];
// Piezas que se pueden ocultar con hide=...
export const HIDEABLE = ['name', 'bio', 'rule', 'pct', 'border', 'auto'];

export function parseOptions(input, userTemplates) {
  const q = applyTemplates(input, userTemplates);
  return {
    user: q.user || q.username,
    modules: list(q.modules).length ? list(q.modules) : ['stats', 'radar'],
    weight: q.weight === 'size' ? 'size' : 'count',
    top: Math.min(Math.max(parseInt(q.top, 10) || 6, 1), 12),
    exclude: list(q.exclude),
    forks: yes(q.forks),
    theme: resolveTheme(q.theme, q),
    layout: LAYOUTS.includes(q.layout) ? q.layout : 'card',
    cols: clamp(q.cols, 1, 4) || 2,
    width: clamp(q.width, 300, 1600),
    height: clamp(q.height, 60, 600),
    font: FONTS[q.font] ? q.font : 'system',
    scale: Math.min(Math.max(parseFloat(q.scale) || 1, 0.7), 1.6),
    align: q.align === 'center' ? 'center' : 'left',
    radius: clamp(q.radius, 0, 30) || 0,
    title: q.title ? String(q.title).slice(0, 60) : undefined,
    subtitle: q.subtitle !== undefined ? String(q.subtitle).slice(0, 120) : undefined,
    labels: q.labels !== '0' && q.labels !== 'false',
    stats: list(q.stats),
    hide: new Set(list(q.hide).filter(h => HIDEABLE.includes(h))),
    palette: ['github', 'rainbow', 'aurora'].includes(q.palette) ? q.palette : 'accent',
    avatar: yes(q.avatar),
    nrepos: clamp(q.nrepos, 1, 10) || 4,
    mentions: list(q.mentions).map(s => s.slice(0, 40)).slice(0, 12),
  };
}

export function buildData(profile, o) {
  return {
    info: profile.info,
    avatar: profile.avatar,
    langs: languages(profile.repos, o),
    totals: totals(profile, o.stats),
    repos: topRepos(profile.repos, o.nrepos),
    timeline: timeline(profile.repos),
    mentions: mentions(profile.info, o.mentions, !o.hide.has('auto')),
  };
}

export async function render(o) {
  const profile = await getProfile(o.user, { forks: o.forks });
  const avatar = o.avatar && o.modules.includes('header') ? await getAvatar(profile.info.avatar_url).catch(() => undefined) : undefined;
  return card(o.modules, buildData({ ...profile, avatar }, o), o.theme, o);
}
