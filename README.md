# Argus

Tarjetas SVG de stats de GitHub, modulares y sin dependencias (Node ≥ 18).

## Dos modos

| Modo | Consumo | Cómo |
|---|---|---|
| **Estático** (recomendado) | 0 servidor. 1 Action al día | `stats.config.json` → `out/*.svg`, commiteados por el workflow |
| **Endpoint** | Función de 128 MB, cacheada 6 h en CDN | `/api/card?user=...` en Vercel |

```md
![perfil](https://raw.githubusercontent.com/miguelacaceresrios/stats-st/master/out/perfil.svg)
```

## Parámetros

| Param | Valores | Default |
|---|---|---|
| `user` | usuario de GitHub | requerido |
| `layout` | `card` (vertical) · `banner` (en fila) · `grid` (rejilla) | `card` |
| `cols` | columnas del `grid` (1–4); el `header` ocupa la fila entera | `2` |
| `width` / `height` | px (300–1600 / 60–600) | 420 card · 1000 banner |
| `modules` | `header`, `stats`, `bars`, `stack`, `donut`, `chips`, `radar`, `repos`, `timeline`, `mentions` (en orden) | `stats,radar` |
| `hide` | `name,bio,rule,pct,border,auto` (`auto` = menciones sacadas del perfil) | — |
| `avatar` | `1` muestra el avatar en el header | no |
| `palette` | `accent` · `github` (colores oficiales de cada lenguaje) | `accent` |
| `font` | `system` · `inter` · `mono` · `serif` · `rounded` · `condensed` (fuentes del sistema de quien mira) | `system` |
| `scale` | tamaño del texto y espacios, 0.7–1.6 (el ancho no cambia) | `1` |
| `radius` | esquinas redondeadas, 0–30 | `0` |
| `nrepos` | repos en `repos`, 1–10 | `4` |
| `mentions` | textos extra: `@org,Godot,Open source` | — |
| `title` / `subtitle` | texto del header | nombre y bio de GitHub |
| `stats` | `repos,stars,forks,followers,following,gists,langs,years` | los 4 primeros |
| `labels` | `0` oculta los títulos de sección | visibles |
| `weight` | `count` (repos) · `size` (KB) | `count` |
| `top` | 1–12 | `6` |
| `exclude` | `HTML,CSS` | — |
| `forks` | `1` para incluirlos | no |
| `theme` | `dark` · `light` · `steel` | `dark` |
| `bg` `fg` `muted` `grid` `accent` | hex sin `#` | del tema |

## Plantillas

Una plantilla es un preset de parámetros. Prioridad: defaults < plantilla < parámetros que pases.

```
/api/card?user=miguelacaceresrios&template=banner-slim
/api/card?user=miguelacaceresrios&template=banner-full,paper&title=Otro
```

- **De fábrica** (`lib/templates.js`): `banner-full`, `banner-slim`, `banner-langs`, `card-classic`, `card-langs`, `profile-full`, `langs-only`, `langs-donut`, `langs-chips`, `stats-only`, `repos-top`, `mono`, `paper`.
- **Tuyas** (`templates.json`): mismo formato, las usan el endpoint, el Action y el editor.
- Se pueden encadenar con coma; las de la derecha pisan a las de la izquierda.
- En `stats.config.json`: `{ "file": "out/x.svg", "template": "isometrical" }`.

## Editor visual

```sh
npm run editor   # http://localhost:5173/editor/
```

Controles a la izquierda y preview en vivo con los mismos módulos de `lib/`. Abajo tienes la URL del endpoint y la entrada lista para pegar en `stats.config.json`. Arranca con datos demo; **Cargar desde GitHub** trae los reales (API pública, 60 req/h). La última configuración se guarda en el navegador.

## Agregar un módulo

Una función en `lib/svg.js` → `modules.nombre = (data, t) => ({ h, body })`. Si necesita datos nuevos, agrégalos en `lib/metrics.js` y en `data` dentro de `lib/build.js`.

## Local

```sh
GITHUB_TOKEN=... node scripts/generate.js
```
