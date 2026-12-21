// Cliente mínimo de GitHub: sin dependencias, paginado, caché en memoria por instancia caliente.
const TTL = 6 * 60 * 60 * 1000;
const memo = new Map();

async function gh(path) {
  const headers = { 'User-Agent': 'argus', Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (!r.ok) throw new Error(`GitHub ${r.status} en ${path}`);
  return r.json();
}

export async function getProfile(user, { forks = false } = {}) {
  const key = `${user}:${forks}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.v;

  const u = encodeURIComponent(user);
  const [info, repos] = await Promise.all([gh(`/users/${u}`), allRepos(u)]);
  const own = repos.filter(r => (forks || !r.fork) && !r.archived);
  const v = { info, repos: own };
  memo.set(key, { t: Date.now(), v });
  return v;
}

async function allRepos(u) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await gh(`/users/${u}/repos?per_page=100&page=${page}`);
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}
