<div align="center">

<img src="assets/brand/argus-banner.svg" alt="Argus" width="100%">

**Tarjetas SVG para tu perfil de GitHub: modulares, sin dependencias y armadas a tu gusto.**

![perfil](https://argus-mauve-nu.vercel.app/api/card?user=miguelacaceresrios&template=perfil)

</div>

---

## Qué es

Argus lee tu perfil público de GitHub y genera una imagen SVG con tus números, lenguajes, repos destacados, línea de tiempo y menciones. Tú eliges qué secciones salen, cómo se acomodan, la fuente, el tamaño y los colores (desde un sobrio monocromo hasta arcoíris o un neón animado).

- **Sin servidor:** una GitHub Action regenera los SVG una vez al día.
- **Editor visual** con vista previa en vivo y Markdown listo para copiar.
- **Plantillas** para empezar en un clic y guardar tus propias combinaciones.
- **Cero dependencias**, Node ≥ 18.

## Empezar

**Una sola vez:**

1. Crea un [token fine-grained](https://github.com/settings/personal-access-tokens/new?name=argus-editor&contents=write) solo para este repo, con permiso **Contents: read & write**.
2. En el README de tu perfil (`tu-usuario/tu-usuario`) pega:
   ```md
   ![perfil](https://raw.githubusercontent.com/tu-usuario/Argus/master/out/perfil.svg)
   ```

**Cada vez que quieras cambiar tu tarjeta:**

```sh
npm run editor        # http://localhost:5173/editor/
```

Diseña, pulsa **Publicar** y listo. El editor guarda tu diseño en [`argus.config.json`](argus.config.json), eso dispara la Action, y en ~1 minuto tu perfil muestra la tarjeta nueva. Después se refresca sola cada día.

> El token solo se envía a `api.github.com`. Con *Recordar* queda guardado en tu navegador; sin marcarlo, se olvida al cerrar.
> ¿Prefieres a mano? Copia la línea **Config** del editor en `argus.config.json` y haz push: la Action corre igual.

## Secciones

Se activan y ordenan con `modules=` (en el editor, con casillas; **◎** deja solo una).

| Módulo | Muestra |
|---|---|
| `header` | Avatar (opcional), nombre y bio |
| `stats` | Números: repos, estrellas, seguidores, años… |
| `bars` | Lenguajes en barras |
| `stack` | Lenguajes en una barra única con leyenda, estilo GitHub |
| `donut` | Lenguajes en dona |
| `chips` | Lenguajes como etiquetas |
| `radar` | Lenguajes en radar (3 o más) |
| `repos` | Tus repos con más estrellas |
| `timeline` | Repos creados por año |
| `mentions` | Empresa, web, 𝕏, ubicación y lo que tú añadas |

**¿Solo lenguajes?** `modules=donut` o la plantilla `langs-only`. **¿Sin nombre?** `hide=name`.

## Acomodo y estilo

| Param | Valores | Default |
|---|---|---|
| `layout` | `card` vertical · `banner` en fila · `grid` rejilla | `card` |
| `cols` | columnas del `grid`, 1–4 (el `header` ocupa toda la fila) | `2` |
| `width` / `height` | px (300–1600 / 60–600) | 420 · 1000 banner · 840 grid |
| `align` | `left` · `center` (títulos y cabecera) | `left` |
| `font` | `system` · `inter` · `mono` · `serif` · `rounded` · `condensed` | `system` |
| `scale` | tamaño de texto y espacios, 0.7–1.6 (el ancho no cambia) | `1` |
| `radius` | esquinas redondeadas, 0–30 | `0` |
| `hide` | `name,bio,rule,pct,border,auto` | — |
| `labels` | `0` oculta los títulos de sección | visibles |
| `avatar` | `1` muestra tu avatar | no |

> Las fuentes son las del sistema de quien mira: GitHub muestra el SVG como imagen. Cada opción trae fuentes de respaldo para verse parecido en Windows, macOS y Linux.

## Colores

| Param | Valores | Default |
|---|---|---|
| `theme` | `dark` · `light` · `mono` · `paper` · `steel` · `rainbow` 🌈 · `aurora` ✦ (neón animado, colores que fluyen) | `dark` |
| `palette` | colores de los lenguajes: `accent` · `github` (oficiales) · `rainbow` · `aurora` | `accent` |
| `bg` `fg` `muted` `grid` `accent` | hex sin `#`, pisa el color del tema | del tema |

## Datos

| Param | Valores | Default |
|---|---|---|
| `user` | usuario de GitHub | requerido |
| `stats` | `repos,stars,forks,followers,following,gists,langs,years` (en orden) | los 4 primeros |
| `top` | lenguajes a mostrar, 1–12 | `6` |
| `weight` | `count` (nº de repos) · `size` (KB) | `count` |
| `exclude` | lenguajes a ignorar: `HTML,CSS` | — |
| `forks` | `1` para contar forks | no |
| `nrepos` | repos en `repos`, 1–10 | `4` |
| `mentions` | textos extra: `@org,Godot,Open source` (`hide=auto` quita los del perfil) | — |
| `title` / `subtitle` | texto propio para la cabecera | nombre y bio |

## Plantillas

Una plantilla es un conjunto de parámetros. Prioridad: defaults < plantilla < lo que pases. Se encadenan con coma y la de la derecha manda.

```
?user=tu-usuario&template=profile-full,aurora&align=center
```

| Plantilla | Qué da |
|---|---|
| `profile-full` | Rejilla completa: cabecera con avatar, números, dona, repos, línea de tiempo, menciones |
| `banner-full` · `banner-slim` · `banner-langs` | Formatos horizontales |
| `langs-only` · `langs-donut` · `langs-chips` · `card-langs` | Solo lenguajes |
| `stats-only` · `repos-top` · `card-classic` | Una sola idea por tarjeta |
| `rainbow` · `aurora` · `mono` · `paper` | Solo colores, para combinar con las demás |

Las tuyas van en [`templates.json`](templates.json) (las usan la Action, el endpoint y el editor) o se guardan en el navegador desde el editor.

## Con Vercel

Al desplegar el repo en Vercel tienes además:

- **El editor online** en `https://tu-proyecto.vercel.app/editor/`, sin instalar nada.
- **Un enlace fijo** para tu perfil, que nunca cambia aunque rediseñes:
  ```md
  ![perfil](https://tu-proyecto.vercel.app/api/card?user=tu-usuario&template=perfil)
  ```

**Publicar** guarda tu diseño como plantilla `perfil` en [`templates.json`](templates.json) (lo que usa Vercel) y en [`argus.config.json`](argus.config.json) (lo que usa la Action). Vercel se redespliega solo con cada push, así que el enlace muestra lo nuevo en ~1 minuto.

En Vercel, define la variable de entorno **`GITHUB_TOKEN`** (Settings → Environment Variables). Basta un token fine-grained con *Public repositories (read-only)* y sin permisos extra; sin él, GitHub limita a 60 consultas por hora compartidas.

## Desarrollo

```sh
npm run editor                         # editor visual
GITHUB_TOKEN=... npm run generate      # genera out/*.svg en local
npm run dev                            # endpoint con vercel dev
```

**Agregar un módulo:** una función en [`lib/svg.js`](lib/svg.js) → `modules.nombre = (data, t, W, o) => ({ h, body })`. Si necesita datos nuevos, agrégalos en [`lib/metrics.js`](lib/metrics.js) y en `buildData` de [`lib/build.js`](lib/build.js). El editor la muestra sola.

