import { parseOptions, render } from '../lib/build.js';
import { errorCard } from '../lib/svg.js';
import { resolveTheme } from '../lib/themes.js';
import { readFileSync } from 'node:fs';

// Se lee una vez por instancia; vercel.json lo incluye en el bundle de la función.
let userTemplates = {};
try { userTemplates = JSON.parse(readFileSync(new URL('../templates.json', import.meta.url), 'utf8')); } catch {}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  let o;
  try { o = parseOptions(req.query, userTemplates); }
  catch (e) { return res.status(400).send(errorCard(e.message, resolveTheme('dark'))); }

  if (!o.user || !/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(o.user)) {
    return res.status(400).send(errorCard('Parámetro user inválido', o.theme));
  }
  try {
    const svg = await render(o);
    // CDN de Vercel sirve desde caché 6h y revalida en segundo plano hasta 1 día: casi cero ejecuciones.
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400');
    res.status(200).send(svg);
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    res.status(502).send(errorCard(e.message, o.theme));
  }
}
