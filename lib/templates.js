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
