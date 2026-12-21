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
