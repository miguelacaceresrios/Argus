// Agregaciones. weight: "count" = repos por lenguaje, "size" = KB de repo por lenguaje (aprox, 0 requests extra).
export function languages(repos, { weight = 'count', top = 6, exclude = [] } = {}) {
  const ex = new Set(exclude.map(s => s.toLowerCase()));
  const acc = {};
  for (const r of repos) {
    if (!r.language || ex.has(r.language.toLowerCase())) continue;
    acc[r.language] = (acc[r.language] || 0) + (weight === 'size' ? Math.max(r.size, 1) : 1);
  }
  const total = Object.values(acc).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(acc)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, value]) => ({ name, value, pct: value / total }));
}

// Catálogo de métricas; ?stats=repos,stars,followers elige cuáles y en qué orden.
const CATALOG = {
  repos:     ['Repos',      (i, r) => r.length],
  stars:     ['Estrellas',  (i, r) => r.reduce((a, x) => a + x.stargazers_count, 0)],
  forks:     ['Forks',      (i, r) => r.reduce((a, x) => a + x.forks_count, 0)],
  followers: ['Seguidores', (i)    => i.followers],
  following: ['Siguiendo',  (i)    => i.following],
  gists:     ['Gists',      (i)    => i.public_gists],
  langs:     ['Lenguajes',  (i, r) => new Set(r.map(x => x.language).filter(Boolean)).size],
  years:     ['Años',       (i)    => new Date().getFullYear() - new Date(i.created_at).getFullYear()],
};

export function totals({ info, repos }, pick = []) {
  const keys = (pick.length ? pick : ['repos', 'stars', 'forks', 'followers']).filter(k => CATALOG[k]);
  return keys.map(k => [CATALOG[k][0], CATALOG[k][1](info, repos)]);
}

// Repos con más estrellas (desempata por actividad reciente).
export function topRepos(repos, n = 4) {
  return [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count || String(b.pushed_at).localeCompare(String(a.pushed_at)))
    .slice(0, n)
    .map(r => ({ name: r.name, desc: r.description || '', stars: r.stargazers_count, lang: r.language }));
}

// Repos creados por año, sin huecos, desde el primero hasta el año actual.
export function timeline(repos) {
  const years = repos.map(r => new Date(r.created_at).getFullYear()).filter(Number.isFinite);
  if (!years.length) return [];
  const now = new Date().getFullYear(), out = [];
  for (let y = Math.min(...years); y <= now; y++) out.push({ year: y, count: years.filter(v => v === y).length });
  return out;
}

// Menciones: datos públicos del perfil (empresa, web, ubicación, X) + los textos propios.
export function mentions(info, extra = [], auto = true) {
  const out = [];
  if (auto) {
    if (info.company) out.push(...String(info.company).split(/[,\s]+/).filter(Boolean));
    if (info.blog) out.push(String(info.blog).replace(/^https?:\/\//, '').replace(/\/$/, ''));
    if (info.twitter_username) out.push('𝕏 @' + info.twitter_username);
    if (info.location) out.push(info.location);
  }
  return [...new Set([...out, ...extra])].slice(0, 12);
}
