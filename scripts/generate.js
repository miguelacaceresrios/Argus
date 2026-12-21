// Genera SVG estáticos desde argus.config.json. Uso: node scripts/generate.js [config]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseOptions, render } from '../lib/build.js';

const cfg = JSON.parse(await readFile(process.argv[2] || 'argus.config.json', 'utf8'));
const userTemplates = JSON.parse(await readFile('templates.json', 'utf8').catch(() => '{}'));
for (const out of cfg.outputs) {
  const o = parseOptions({ user: cfg.user, ...out }, userTemplates);
  const svg = await render(o); // misma instancia => getProfile pega a GitHub una sola vez
  await mkdir(dirname(out.file), { recursive: true });
  await writeFile(out.file, svg);
  console.log(`ok  ${out.file}  (${svg.length} B)`);
}
