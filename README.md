# ⚽🎵 daily-music

🎮 **Juega aquí: https://eryuugas.github.io/daily-music/**

Tres juegos musicales diarios con estética tipo Futbol11. **Sin cuentas, sin
registros y sin pagar un duro**: React + Vite en GitHub Pages, retos desde el
catálogo de la propia web, tema claro/oscuro e interfaz en español e inglés.

## Los tres juegos

Cada día hay un reto nuevo por juego, elegido con una semilla determinista
(fecha + juego), así que todo el día es el mismo reto para todo el mundo y
mañana cambia solo. La racha, el progreso y los resultados se guardan en el
navegador (`localStorage`) y puedes compartir tu resultado con emojis.

1. **🎤 Artista del día** — Adivina el artista estilo Wordle en 8 intentos. Cada
   intento compara género, década, oyentes y país: verde = acierto, amarillo =
   cerca, flechas ⬆️/⬇️ = el objetivo es mayor/menor.
2. **💿 Álbum del día** — Te damos una canción que está dentro del álbum. Cada
   fallo desbloquea una pista: otra canción del tracklist, año, artista y la
   portada desenfocada que se va aclarando. 6 intentos.
3. **🎧 Canción del día** — Estilo Heardle: escucha fragmentos de preview cada
   vez más largos (1s, 2s, 4s, 8s, 16s) y adivina la canción. Fallar o saltar
   te da más tiempo.

En los tres puedes **comprar pistas** extra (máximo 2 por partida): cada una
consume un intento o ronda a cambio de una ayuda concreta. Y en
**#/estadisticas** tienes tu calendario de racha, números por juego y logros.

## Ajustes: solo tema e idioma

La rueda de ajustes lleva únicamente dos cosas:

- **Modo claro / modo oscuro**, guardado en el navegador y respetando el tema
  del sistema la primera vez.
- **Idioma español / inglés**, con cambio instantáneo: toda la interfaz,
  fechas y logros; los géneros y países del catálogo también se traducen
  (los nombres de artistas, canciones y álbumes, no). La primera vez manda
  el idioma del navegador.

## De dónde salen los retos

Del **catálogo de la web** (`src/data/catalogoDemo.js`): 30 artistas y 50
canciones reales y conocidos, con álbumes derivados de sus tracklists. Para
portadas y previews de 30 segundos se usan dos APIs públicas sin clave:

- **[iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/)**
  (sin clave, CORS abierto), fuente principal.
- **[Deezer API](https://developers.deezer.com/api)** (sin clave), reserva vía
  **JSONP** (`output=jsonp`), porque `api.deezer.com` no siempre devuelve
  cabeceras CORS utilizables desde el navegador.

### Nota histórica: por qué ya no hay cuentas

Las primeras versiones intentaron basar los retos en los gustos de cada
usuario, y las tres vías se cerraron por el lado del pago:

- **Spotify** exige que el dueño de la app tenga **Premium** y limita cada app
  a 5 usuarios autorizados; sin Premium, la API devuelve 403.
- **Last.fm** exige **Pro** al dueño de la clave API para leer datos (desde el
  1 de diciembre de 2026).
- **ListenBrainz** también pidió Premium al conectar Spotify.

Ante eso, cambio de planes: fuera inicios de sesión y fuentes personales, y
la web se queda simple y gratuita para todo el mundo con su propio catálogo.

## Ejecutar en local

```bash
npm install
npm run dev
```

Y para compilar la versión de producción:

```bash
npm run build
npm run preview
```

No hacen falta claves ni variables de entorno.

## Publicar en GitHub Pages

El repo trae `.github/workflows/deploy.yml`: cada push a `main` compila y
despliega en GitHub Pages. Solo hay que activar **Settings → Pages → Source:
GitHub Actions** una vez.

## Estructura

- `src/App.jsx` — cabecera, rutas por hash (`#/artista`, `#/album`,
  `#/cancion`, `#/ajustes`, `#/estadisticas`), tema y retos del día.
- `src/games/` — un fichero por juego.
- `src/components/` — inicio, ajustes (tema e idioma), estadísticas,
  autocompletado, compartir, botón de pista e iconos por CDN.
- `src/i18n/` — diccionario español/inglés y proveedor de idioma propio,
  sin dependencias.
- `src/data/catalogoDemo.js` — el catálogo de artistas, canciones y álbumes.
- `src/services/` — iTunes y Deezer para portadas y previews.
- `src/utils/` — semilla diaria, progreso, racha, logros y reglas de juego.
- `src/estilos.css` — tema oscuro y claro con variables CSS.

## Licencia

MIT. Ver `LICENSE`.
