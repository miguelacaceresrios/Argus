// Editor en vivo. Usa los mismos módulos que el endpoint y el Action: lo que ves es lo que se genera.
import { parseOptions } from '../lib/build.js';
import { languages, totals } from '../lib/metrics.js';
import { themes } from '../lib/themes.js';
import { card, modules } from '../lib/svg.js';
import { builtin } from '../lib/templates.js';

const $ = id => document.getElementById(id);
const ALL_STATS = ['repos', 'stars', 'forks', 'followers', 'following', 'gists', 'langs', 'years'];
const COLOR_KEYS = ['bg', 'fg', 'muted', 'grid', 'accent'];
const ENDPOINT = localStorage.getItem('argus:endpoint') || 'https://TU-PROYECTO.vercel.app/api/card';

// Datos demo para poder editar sin red; "Cargar" los reemplaza por los reales.
let profile = {
  info: { login: 'demo', name: 'Nombre Apellido', bio: 'Backend · C# · Go', followers: 120, following: 40, public_gists: 3, created_at: '2015-01-01' },
  repos: ['C#', 'C#', 'C#', 'JavaScript', 'JavaScript', 'Go', 'Python', 'GDScript', 'TypeScript', null]
    .map((language, i) => ({ language, size: 200 * (i + 1), stargazers_count: i, forks_count: 1, fork: false, archived: false })),
};

// ---- estado de módulos (orden + activos) ----
let mods = [
  { name: 'header', on: true }, { name: 'stats', on: true },
  { name: 'bars', on: true }, { name: 'radar', on: false },
];

function drawMods() {
  $('mods').innerHTML = mods.map((m, i) => `
    <div class="row">
      <input type="checkbox" data-i="${i}" ${m.on ? 'checked' : ''}>
      <span>${m.name}</span>
      <button data-up="${i}" title="Subir">↑</button>
      <button data-down="${i}" title="Bajar">↓</button>
    </div>`).join('');
}

$('mods').addEventListener('click', e => {
  const up = e.target.dataset.up, down = e.target.dataset.down;
  const i = Number(up ?? down);
  if (up === undefined && down === undefined) return;
  const j = up !== undefined ? i - 1 : i + 1;
  if (j < 0 || j >= mods.length) return;
  [mods[i], mods[j]] = [mods[j], mods[i]];
  drawMods(); update();
});
$('mods').addEventListener('change', e => { mods[e.target.dataset.i].on = e.target.checked; update(); });

// ---- números y colores ----
$('stats').innerHTML = ALL_STATS.map((k, i) =>
  `<label><input type="checkbox" value="${k}" ${i < 4 ? 'checked' : ''}> ${k}</label>`).join('');

$('theme').innerHTML = Object.keys(themes).map(n => `<option>${n}</option>`).join('');

function drawColors() {
  const t = themes[$('theme').value];
  $('colors').innerHTML = COLOR_KEYS.map(k =>
    `<label>${k} <input type="color" data-c="${k}" value="${t[k]}"></label>`).join('');
}
$('theme').addEventListener('change', () => { drawColors(); update(); });

// ---- formulario -> query (solo lo que difiere del default, para URLs cortas) ----
function collect() {
  const q = { user: $('user').value.trim() };
  q.layout = $('layout').value;
  q.modules = mods.filter(m => m.on).map(m => m.name).join(',');
  for (const k of ['width', 'height', 'title', 'subtitle', 'exclude']) if ($(k).value.trim()) q[k] = $(k).value.trim();
  if (!$('labels').checked) q.labels = '0';
  if ($('forks').checked) q.forks = '1';
  if ($('top').value !== '6') q.top = $('top').value;
  if ($('weight').value !== 'count') q.weight = 'size';
  const st = [...$('stats').querySelectorAll('input:checked')].map(i => i.value).join(',');
  if (st !== 'repos,stars,forks,followers') q.stats = st;
  if ($('theme').value !== 'dark') q.theme = $('theme').value;
  const base = themes[$('theme').value];
  for (const el of $('colors').querySelectorAll('input')) {
    if (el.value.toLowerCase() !== base[el.dataset.c].toLowerCase()) q[el.dataset.c] = el.value.slice(1);
  }
  return q;
}

function update() {
  const q = collect();
  const o = parseOptions(q);
  const data = { langs: languages(profile.repos, o), totals: totals(profile, o.stats), info: profile.info };
  $('stage').innerHTML = card(o.modules, data, o.theme, o);

  $('url').textContent = `${ENDPOINT}?${new URLSearchParams(q)}`;
  const { user, ...entry } = q;
  $('json').textContent = JSON.stringify({ file: 'out/banner.svg', ...entry });
  $('tplOut').textContent = `"${$('tpl').value || 'mi-plantilla'}": ${JSON.stringify(entry)}`;
  localStorage.setItem('argus:state', JSON.stringify({ q, mods }));
}

// ---- cargar datos reales (API pública, 60 req/h sin token; 1 o 2 requests por carga) ----
$('load').addEventListener('click', async () => {
  const u = encodeURIComponent($('user').value.trim());
  $('status').textContent = 'Cargando…';
  try {
    const get = async p => { const r = await fetch(`https://api.github.com${p}`); if (!r.ok) throw new Error(`GitHub ${r.status}`); return r.json(); };
    const info = await get(`/users/${u}`);
    let repos = [];
    for (let p = 1; p <= 10; p++) { const b = await get(`/users/${u}/repos?per_page=100&page=${p}`); repos.push(...b); if (b.length < 100) break; }
    const forks = $('forks').checked;
    profile = { info, repos: repos.filter(r => (forks || !r.fork) && !r.archived) };
    $('status').textContent = `${profile.repos.length} repos cargados`;
    update();
  } catch (e) { $('status').textContent = e.message; }
});

// ---- copiar ----
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  await navigator.clipboard.writeText($(b.dataset.copy).textContent);
  const t = b.textContent; b.textContent = 'Copiado'; setTimeout(() => (b.textContent = t), 900);
}));

// ---- form <- query (usado por plantillas y por restaurar sesión) ----
const DEFAULTS = { user: '', layout: 'card', width: '', height: '', title: '', subtitle: '', exclude: '', top: '6', weight: 'count', theme: 'dark' };

function setForm(q, keepUser = true) {
  const v = { ...DEFAULTS, ...q };
  for (const k of Object.keys(DEFAULTS)) {
    if (k === 'user' && keepUser) continue;
    $(k).value = v[k];
  }
  $('labels').checked = v.labels !== '0' && v.labels !== 'false';
  $('forks').checked = v.forks === '1';
  const st = (v.stats || 'repos,stars,forks,followers').split(',');
  $('stats').querySelectorAll('input').forEach(i => (i.checked = st.includes(i.value)));
  const on = (v.modules || 'stats,radar').split(',').filter(n => modules[n]);
  mods = [...on.map(name => ({ name, on: true })),
          ...Object.keys(modules).filter(n => !on.includes(n)).map(name => ({ name, on: false }))];
  drawColors();
  for (const el of $('colors').querySelectorAll('input')) if (v[el.dataset.c]) el.value = `#${v[el.dataset.c]}`;
  drawMods();
}

function restore() {
  try {
    const s = JSON.parse(localStorage.getItem('argus:state'));
    if (s?.q) { setForm(s.q, false); }
  } catch { /* estado corrupto: se ignora */ }
}

// ---- plantillas: de fábrica + templates.json + guardadas en el navegador ----
let fileTpl = {};
const localTpl = () => JSON.parse(localStorage.getItem('argus:templates') || '{}');

function allTemplates() {
  return { ...builtin, ...fileTpl, ...localTpl() };
}

function drawTpl(selected) {
  const group = (label, obj) => Object.keys(obj).length
    ? `<optgroup label="${label}">${Object.keys(obj).map(n => `<option>${n}</option>`).join('')}</optgroup>` : '';
  $('tpl').innerHTML = group('De fábrica', builtin) + group('templates.json', fileTpl) + group('Navegador', localTpl());
  if (selected) $('tpl').value = selected;
}

$('tplApply').addEventListener('click', () => {
  // Se aplica sobre defaults, igual que el endpoint: el resultado coincide con ?template=nombre
  setForm(allTemplates()[$('tpl').value] || {});
  update();
});

$('tplSave').addEventListener('click', () => {
  const name = prompt('Nombre de la plantilla (a-z, 0-9, -):', $('tpl').value || 'mi-plantilla');
  if (!name || !/^[a-z0-9-]+$/.test(name)) return;
  const { user, ...q } = collect();
  const t = localTpl(); t[name] = q;
  localStorage.setItem('argus:templates', JSON.stringify(t));
  drawTpl(name);
});

$('tplDel').addEventListener('click', () => {
  const t = localTpl(), n = $('tpl').value;
  if (!(n in t)) return alert('Solo se pueden borrar las guardadas en el navegador.');
  delete t[n]; localStorage.setItem('argus:templates', JSON.stringify(t)); drawTpl();
});

fetch('../templates.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
  .then(j => { fileTpl = j; drawTpl(); });

drawColors();
drawMods();
restore();
drawTpl();
document.querySelector('aside').addEventListener('input', update);
update();
