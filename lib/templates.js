// Plantillas = presets de parámetros. Prioridad: defaults < plantilla < parámetros explícitos.
export const builtin = {
  'banner-full': {
    layout: 'banner', modules: 'header,stats,bars,radar', stats: 'repos,stars,langs,years', top: '5', labels: '0', width: '1200',
  },
  'banner-slim': {
    layout: 'banner', modules: 'header,stats', stats: 'repos,stars,followers,years', labels: '0', width: '900', height: '90',
  },
  'banner-langs': {
    layout: 'banner', modules: 'header,bars', top: '5', weight: 'size', exclude: 'HTML,CSS', labels: '0', width: '900',
  },
  'card-classic': { layout: 'card', modules: 'stats,radar' },
  'card-langs':   { layout: 'card', modules: 'bars', top: '8', weight: 'size' },
  'profile-full': {
    layout: 'grid', cols: '2', width: '840', modules: 'header,stats,donut,repos,timeline,mentions',
    avatar: '1', palette: 'github', radius: '8', stats: 'repos,stars,followers,years',
  },
  'langs-only':  { layout: 'card', modules: 'stack', hide: 'border', palette: 'github', top: '8', labels: '0' },
  'langs-donut': { layout: 'card', modules: 'donut', palette: 'github', top: '6', radius: '8' },
  'langs-chips': { layout: 'card', modules: 'chips', labels: '0', top: '8', palette: 'github' },
  'stats-only':  { layout: 'card', modules: 'stats', labels: '0', radius: '8' },
  'repos-top':   { layout: 'card', modules: 'repos', nrepos: '4', palette: 'github', radius: '8' },
  'rainbow': { theme: 'rainbow', palette: 'rainbow' },
  'aurora':    { theme: 'aurora', palette: 'aurora' },
  'mono':  { theme: 'mono' },
  'paper': { theme: 'paper' },
};

// Mezcla una o varias plantillas separadas por coma: template=banner-full,steel-accent
export function applyTemplates(q, user = {}) {
  const all = { ...builtin, ...user };
  const names = String(q.template || '').split(',').map(s => s.trim()).filter(Boolean);
  const merged = {};
  for (const n of names) {
    if (!all[n]) throw new Error(`Plantilla desconocida: ${n}`);
    Object.assign(merged, all[n]);
  }
  const { template, ...rest } = q;
  return { ...merged, ...rest };
}
