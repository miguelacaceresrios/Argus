// Editor en vivo. Usa los mismos módulos que el endpoint y el Action: lo que ves es lo que se genera.
import { parseOptions, buildData, LAYOUTS } from '../lib/build.js';
import { themes } from '../lib/themes.js';
import { card, modules, FONTS } from '../lib/svg.js';
import { builtin } from '../lib/templates.js';

const $ = id => document.getElementById(id);
const ALL_STATS = ['repos', 'stars', 'forks', 'followers', 'following', 'gists', 'langs', 'years'];
const COLOR_KEYS = ['bg', 'fg', 'muted', 'grid', 'accent'];
// Dominio de Vercel: si el editor se abre desde Vercel se usa ese mismo; si no, el que guardes en Publicar.
const onVercel = !/^(localhost|127\.|\[::1\])/.test(location.hostname) && location.protocol.startsWith('http');
const vercelBase = () => ($('pubEndpoint')?.value.trim() || '').replace(/\/+$/, '').replace(/\/api\/card$/, '');
const tplName = () => ($('pubFile')?.value.trim() || 'out/perfil.svg').replace(/^out\//, '').replace(/\.svg$/, '');

const MOD_INFO = {
  header: ['Cabecera', 'avatar, nombre y bio'],
  stats: ['Números', 'repos, estrellas, seguidores…'],
  bars: ['Lenguajes · barras', 'una barra por lenguaje'],
  stack: ['Lenguajes · barra única', 'estilo GitHub con leyenda'],
  donut: ['Lenguajes · dona', 'reparto con leyenda'],
  chips: ['Lenguajes · etiquetas', 'lo más compacto'],
  radar: ['Lenguajes · radar', 'necesita 3 o más'],
  repos: ['Repos destacados', 'los de más estrellas'],
  timeline: ['Línea de tiempo', 'repos creados por año'],
  mentions: ['Menciones', 'empresa, web, ubicación, @org'],
};
// [token de hide, etiqueta]; marcado = se muestra
const SHOW = [['name', 'Nombre'], ['bio', 'Bio'], ['rule', 'Línea de acento'], ['pct', 'Porcentajes / valores'],
  ['border', 'Borde'], ['auto', 'Menciones del perfil']];
const PRESETS = [['profile-full', 'Perfil completo'], ['banner-full', 'Banner'], ['langs-only', 'Solo lenguajes'],
  ['langs-donut', 'Lenguajes en dona'], ['langs-chips', 'Lenguajes en etiquetas'], ['rainbow', 'Arcoíris 🌈'], ['aurora', 'Aurora ✦'], ['stats-only', 'Solo números'],
  ['repos-top', 'Repos destacados'], ['banner-slim', 'Banner fino']];
const LAYOUT_NAMES = { card: 'Vertical', banner: 'En fila', grid: 'Rejilla' };

// Datos demo para poder editar sin red; "Cargar" los reemplaza por los reales.
const DEMO_LANGS = ['C#', 'C#', 'C#', 'JavaScript', 'JavaScript', 'Go', 'Python', 'GDScript', 'TypeScript', null];
let profile = {
  info: { login: 'demo', name: 'Nombre Apellido', bio: 'Backend · C# · Go', followers: 120, following: 40, public_gists: 3,
    created_at: '2018-01-01', company: '@isometrical', blog: 'https://ejemplo.dev', location: 'Lima, Perú' },
  avatar: 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><rect width="56" height="56" fill="#333"/><circle cx="28" cy="22" r="10" fill="#777"/><rect x="12" y="36" width="32" height="20" rx="10" fill="#777"/></svg>'),
  repos: DEMO_LANGS.map((language, i) => ({
    name: `proyecto-${i + 1}`, description: i % 2 ? 'Descripción corta del repo' : '', language, size: 200 * (i + 1),
    stargazers_count: (10 - i) * 3, forks_count: 1, fork: false, archived: false, created_at: `${2018 + (i % 8)}-05-01`, pushed_at: '2026-01-01',
  })),
};

// ---- secciones (orden + activas) ----
let mods = Object.keys(modules).map(name => ({ name, on: ['header', 'stats', 'bars'].includes(name) }));

function drawMods() {
  $('mods').innerHTML = mods.map((m, i) => {
    const [label, hint] = MOD_INFO[m.name] || [m.name, ''];
    return `<div class="row ${m.on ? 'on' : ''}">
      <input type="checkbox" data-i="${i}" ${m.on ? 'checked' : ''}>
      <span>${label}<small>${hint}</small></span>
      <button data-solo="${i}" title="Solo esta">◎</button>
      <button data-up="${i}" title="Subir">↑</button>
      <button data-down="${i}" title="Bajar">↓</button>
    </div>`;
  }).join('');
}

$('mods').addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.solo !== undefined) { mods.forEach((m, i) => (m.on = i === Number(d.solo))); }
  else if (d.up !== undefined || d.down !== undefined) {
    const i = Number(d.up ?? d.down), j = d.up !== undefined ? i - 1 : i + 1;
    if (j < 0 || j >= mods.length) return;
    [mods[i], mods[j]] = [mods[j], mods[i]];
  } else return;
  drawMods(); update();
});
$('mods').addEventListener('change', e => { mods[e.target.dataset.i].on = e.target.checked; drawMods(); update(); });

// ---- acomodo ----
function drawLayout() {
  $('layoutTabs').innerHTML = LAYOUTS.map(l =>
    `<button data-l="${l}" class="${$('layout').value === l ? 'sel' : ''}">${LAYOUT_NAMES[l]}</button>`).join('');
  $('colsRow').style.display = $('layout').value === 'grid' ? '' : 'none';
}
$('layoutTabs').addEventListener('click', e => {
  if (!e.target.dataset.l) return;
  $('layout').value = e.target.dataset.l; drawLayout(); update();
});

// ---- mostrar, números y colores ----
$('show').innerHTML = SHOW.map(([k, l]) => `<label><input type="checkbox" data-show="${k}" checked> ${l}</label>`).join('');
$('stats').innerHTML = ALL_STATS.map((k, i) =>
  `<label><input type="checkbox" value="${k}" ${i < 4 ? 'checked' : ''}> ${k}</label>`).join('');
$('font').innerHTML = Object.keys(FONTS).map(n => `<option>${n}</option>`).join('');
$('theme').innerHTML = Object.keys(themes).map(n => `<option>${n}</option>`).join('');

function drawColors() {
  const t = themes[$('theme').value];
  $('colors').innerHTML = COLOR_KEYS.map(k =>
    t[k].startsWith('#')
      ? `<label>${k} <input type="color" data-c="${k}" value="${t[k]}"></label>`
      // color degradado del tema: el input muestra blanco y solo cuenta si lo tocas
      : `<label>${k} <input type="color" data-c="${k}" data-grad value="#ffffff" title="degradado del tema"></label>`).join('');
}
$('colors').addEventListener('input', e => { e.target.dataset.touched = '1'; });
$('theme').addEventListener('change', () => { drawColors(); update(); });

// ---- formulario -> query (solo lo que difiere del default, para URLs cortas) ----
const TEXT = ['width', 'height', 'title', 'subtitle', 'exclude', 'mentions'];
function collect() {
  const q = { user: $('user').value.trim() };
  q.layout = $('layout').value;
  q.modules = mods.filter(m => m.on).map(m => m.name).join(',');
  for (const k of TEXT) if ($(k).value.trim()) q[k] = $(k).value.trim();
  if (q.layout === 'grid' && $('cols').value !== '2') q.cols = $('cols').value;
  if ($('radius').value !== '0') q.radius = $('radius').value;
  if ($('font').value !== 'system') q.font = $('font').value;
  if ($('align').value !== 'left') q.align = 'center';
  if (Number($('scale').value) !== 1) q.scale = $('scale').value;
  $('scaleTxt').textContent = `Texto al ${Math.round($('scale').value * 100)}% (el ancho no cambia)`;
  const hide = [...$('show').querySelectorAll('input:not(:checked)')].map(i => i.dataset.show).join(',');
  if (hide) q.hide = hide;
  if ($('forks').checked) q.forks = '1';
  if ($('top').value !== '6') q.top = $('top').value;
  if ($('weight').value !== 'count') q.weight = 'size';
  if ($('palette').value !== 'accent') q.palette = $('palette').value;
  if ($('nrepos').value !== '4' && q.modules.includes('repos')) q.nrepos = $('nrepos').value;
  if (profile.avatarOn) q.avatar = '1';
  const st = [...$('stats').querySelectorAll('input:checked')].map(i => i.value).join(',');
  if (st !== 'repos,stars,forks,followers') q.stats = st;
  if ($('theme').value !== 'dark') q.theme = $('theme').value;
  const base = themes[$('theme').value];
  for (const el of $('colors').querySelectorAll('input')) {
    if ('grad' in el.dataset && !el.dataset.touched) continue;
    if (el.value.toLowerCase() !== base[el.dataset.c].toLowerCase()) q[el.dataset.c] = el.value.slice(1);
  }
  if (!$('labelsOn').checked) q.labels = '0';
  return q;
}

function update() {
  const q = collect();
  const o = parseOptions(q);
  $('stage').innerHTML = card(o.modules, buildData(profile, o), o.theme, o);
  $('stage').classList.toggle('light', ['light', 'paper'].includes($('theme').value));

  const url = `${vercelBase() || 'https://TU-PROYECTO.vercel.app'}/api/card?${new URLSearchParams(q)}`;
  $('url').textContent = url;
  // Markdown para el modo estático (el que usa la Action): apunta al SVG generado en el repo.
  // Enlace fijo para el README del perfil: no cambia al rediseñar, solo cambia lo que muestra.
  const repo = (localStorage.getItem('argus:repo') || `${q.user}/Argus`).replace(/\/stats-st$/, '/Argus');
  $('md').textContent = vercelBase()
    ? `![${q.user}](${vercelBase()}/api/card?user=${q.user}&template=${tplName()})`
    : `![${q.user}](https://raw.githubusercontent.com/${repo}/master/out/${tplName()}.svg)`;
  const { user, ...entry } = q;
  $('json').textContent = JSON.stringify({ file: 'out/perfil.svg', ...entry });
  $('tplOut').textContent = JSON.stringify(entry);
  localStorage.setItem('argus:state', JSON.stringify({ q }));
}

// ---- cargar datos reales (API pública, 60 req/h sin token) ----
const toDataURL = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
$('load').addEventListener('click', async () => {
  const u = encodeURIComponent($('user').value.trim());
  $('status').textContent = 'Cargando…';
  try {
    const get = async p => { const r = await fetch(`https://api.github.com${p}`); if (!r.ok) throw new Error(`GitHub ${r.status}`); return r.json(); };
    const info = await get(`/users/${u}`);
    let repos = [];
    for (let p = 1; p <= 10; p++) { const b = await get(`/users/${u}/repos?per_page=100&page=${p}`); repos.push(...b); if (b.length < 100) break; }
    const forks = $('forks').checked;
    let avatar;
    try { avatar = await toDataURL(await (await fetch(`${info.avatar_url}&s=112`)).blob()); } catch { /* sin avatar */ }
    profile = { info, avatar, avatarOn: profile.avatarOn, repos: repos.filter(r => (forks || !r.fork) && !r.archived) };
    $('status').textContent = `${profile.repos.length} repos cargados`;
    update();
  } catch (e) { $('status').textContent = e.message; }
});

// ---- copiar ----
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  await navigator.clipboard.writeText($(b.dataset.copy).textContent);
  const t = b.textContent; b.textContent = 'Copiado'; setTimeout(() => (b.textContent = t), 900);
}));

// ---- form <- query (plantillas y restaurar sesión) ----
const DEFAULTS = { user: '', layout: 'card', cols: '2', width: '', height: '', radius: '0', font: 'system', align: 'left', scale: '1', title: '', subtitle: '', exclude: '',
  mentions: '', top: '6', weight: 'count', palette: 'accent', nrepos: '4', theme: 'dark' };

function setForm(q, keepUser = true) {
  const v = { ...DEFAULTS, ...q };
  for (const k of Object.keys(DEFAULTS)) {
    if (k === 'user' && keepUser) continue;
    $(k).value = v[k];
  }
  $('labelsOn').checked = v.labels !== '0' && v.labels !== 'false';
  $('forks').checked = v.forks === '1';
  profile.avatarOn = v.avatar === '1';
  $('avatarOn').checked = profile.avatarOn;
  const hide = (v.hide || '').split(',');
  $('show').querySelectorAll('input[data-show]').forEach(i => (i.checked = !hide.includes(i.dataset.show)));
  const st = (v.stats || 'repos,stars,forks,followers').split(',');
  $('stats').querySelectorAll('input').forEach(i => (i.checked = st.includes(i.value)));
  const on = (v.modules || 'stats,radar').split(',').filter(n => modules[n]);
  mods = [...on.map(name => ({ name, on: true })),
          ...Object.keys(modules).filter(n => !on.includes(n)).map(name => ({ name, on: false }))];
  drawColors();
  for (const el of $('colors').querySelectorAll('input')) if (v[el.dataset.c]) { el.value = `#${v[el.dataset.c]}`; el.dataset.touched = '1'; }
  drawMods(); drawLayout();
}

// Casillas extra del bloque "Mostrar": títulos de sección y avatar (no son tokens de hide).
$('show').insertAdjacentHTML('beforeend',
  `<label><input type="checkbox" id="labelsOn" checked> Títulos de sección</label>` +
  `<label><input type="checkbox" id="avatarOn"> Avatar</label>`);
$('avatarOn').addEventListener('change', e => { profile.avatarOn = e.target.checked; });

// ---- plantillas: atajos + templates.json + guardadas en el navegador ----
let fileTpl = {};
const localTpl = () => JSON.parse(localStorage.getItem('argus:templates') || '{}');
const allTemplates = () => ({ ...builtin, ...fileTpl, ...localTpl() });

function drawPresets() {
  const own = [...Object.keys(fileTpl), ...Object.keys(localTpl())].map(n => [n, n, n in localTpl()]);
  $('presets').innerHTML = [...PRESETS, ...own].map(([id, label, del]) =>
    `<button data-tpl="${id}" title="${id}">${label}${del ? ' <span data-del="' + id + '">✕</span>' : ''}</button>`).join('');
}

$('presets').addEventListener('click', e => {
  if (e.target.dataset.del) {
    const t = localTpl(); delete t[e.target.dataset.del];
    localStorage.setItem('argus:templates', JSON.stringify(t)); return drawPresets();
  }
  const id = e.target.closest('[data-tpl]')?.dataset.tpl;
  if (!id) return;
  // conserva tema y colores actuales; el resto viene de la plantilla
  const cur = collect(), keep = {};
  for (const k of ['theme', ...COLOR_KEYS]) if (cur[k]) keep[k] = cur[k];
  setForm({ ...keep, ...allTemplates()[id] });
  update();
});

$('tplSave').addEventListener('click', () => {
  const name = prompt('Nombre de la plantilla (a-z, 0-9, -):', 'mi-plantilla');
  if (!name || !/^[a-z0-9-]+$/.test(name)) return;
  const { user, ...q } = collect();
  const t = localTpl(); t[name] = q;
  localStorage.setItem('argus:templates', JSON.stringify(t));
  drawPresets();
});

fetch('../templates.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
  .then(j => { fileTpl = j; drawPresets(); });

function restore() {
  try {
    const s = JSON.parse(localStorage.getItem('argus:state'));
    if (s?.q) return setForm(s.q, false);
  } catch { /* estado corrupto: se ignora */ }
  setForm({ modules: 'header,stats,bars' });
}

drawColors();
drawPresets();
restore();
document.querySelector('aside').addEventListener('input', update);
document.querySelector('aside').addEventListener('change', update);
update();

// ---- publicar: escribe la config en argus.config.json del repo; el push dispara la Action ----
// El token solo viaja a api.github.com. "Recordar" lo guarda en este navegador (localStorage).
const b64 = { enc: t => btoa(String.fromCharCode(...new TextEncoder().encode(t))),
              dec: b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, '')), c => c.charCodeAt(0))) };
// el repo se llamaba stats-st: migra lo guardado al nombre nuevo
$('pubRepo').value = (localStorage.getItem('argus:repo') || `${$('user').value.trim()}/Argus`).replace(/\/stats-st$/, '/Argus');
$('pubToken').value = localStorage.getItem('argus:token') || '';
$('pubEndpoint').value = localStorage.getItem('argus:vercel') || (onVercel ? location.origin : '');
$('pubEndpoint').addEventListener('change', () => { localStorage.setItem('argus:vercel', vercelBase()); update(); });
update();
$('pubRemember').checked = !!localStorage.getItem('argus:token');

$('publish').addEventListener('click', async () => {
  const repo = $('pubRepo').value.trim(), token = $('pubToken').value.trim(), file = $('pubFile').value.trim() || 'out/perfil.svg';
  const say = (m, err) => { $('pubStatus').textContent = m; $('pubStatus').style.color = err ? 'var(--acc)' : ''; };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return say('Repo inválido: usa usuario/repo', true);
  if (!token) return say('Falta el token (ver bloque Publicar a la izquierda)', true);
  if (!/^out\/[\w.-]+\.svg$/.test(file)) return say('El archivo debe ser out/nombre.svg', true);
  localStorage.setItem('argus:repo', repo);
  if ($('pubRemember').checked) localStorage.setItem('argus:token', token); else localStorage.removeItem('argus:token');

  const api = (path, init = {}) => fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
    ...init, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', ...init.headers } });
  try {
    say('Leyendo argus.config.json…');
    const r = await api('argus.config.json');
    if (!r.ok) throw new Error(r.status === 404 ? 'No encuentro argus.config.json en ese repo' : `GitHub ${r.status}: revisa token y permisos`);
    const cur = await r.json(), cfg = JSON.parse(b64.dec(cur.content));
    const { user, ...entry } = collect();
    const out = { file, ...(user && user !== cfg.user ? { user } : {}), ...entry };
    cfg.outputs = Array.isArray(cfg.outputs) ? cfg.outputs : [];
    const i = cfg.outputs.findIndex(o => o.file === file);
    if (i >= 0) cfg.outputs[i] = out; else cfg.outputs.unshift(out);

    say('Publicando…');
    const put = async (path, sha, text) => {
      const w = await api(path, { method: 'PUT', body: JSON.stringify({ message: `editor: actualizar ${tplName()}`, sha, content: b64.enc(text) }) });
      if (!w.ok) throw new Error(`GitHub ${w.status} al guardar ${path}: ¿el token tiene Contents: write?`);
    };
    // 1) templates.json → plantilla con el mismo nombre (para el enlace de Vercel ?template=perfil)
    const tr = await api('templates.json');
    const tcur = tr.ok ? await tr.json() : null, tpl = tcur ? JSON.parse(b64.dec(tcur.content)) : {};
    tpl[tplName()] = entry;
    await put('templates.json', tcur?.sha, JSON.stringify(tpl, null, 2) + '\n');
    // 2) argus.config.json → la Action regenera el SVG estático. Se relee: el sha pudo cambiar.
    const r2 = await (await api('argus.config.json')).json();
    await put('argus.config.json', r2.sha, JSON.stringify(cfg, null, 2) + '\n');
    say(`✓ Publicado. Vercel y la Action se actualizan solos en ~1 min.`);
  } catch (e) { say(e.message, true); }
});
