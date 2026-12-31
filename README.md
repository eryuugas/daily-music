# ⚽🎵 daily-music

🎮 **Juega aquí: https://eryuugas.github.io/daily-music/**

**Versión 0.1** — Tres juegos musicales diarios, con estética tipo Futbol11, basados en los
gustos de cada usuario. Sin backend y sin pagar un duro: React + Vite en GitHub Pages.

## Los tres juegos

Cada día hay un reto nuevo por juego, elegido con una semilla determinista (fecha + usuario),
así que todo el día es el mismo reto y mañana cambia solo. La racha y los resultados se
guardan en el navegador (`localStorage`) y puedes compartir tu resultado con emojis.

1. **🎤 Artista del día** — Adivina el artista estilo Wordle en 8 intentos. Cada intento
   compara género/etiquetas, década, oyentes y país: verde = acierto, amarillo = cerca,
   flechas ⬆️/⬇️ = el objetivo es mayor/menor.
2. **💿 Álbum del día** — Te damos una canción que está dentro del álbum. Cada fallo
   desbloquea una pista: otra canción del tracklist, año, artista y la portada
   desenfocada que se va aclarando. 6 intentos.
3. **🎧 Canción del día** — Estilo Heardle: escucha fragmentos de preview cada vez más
   largos (1s, 2s, 4s, 8s, 16s) y adivina la canción. Fallar o saltar te da más tiempo.

## Cómo funciona sin pagar (y sin el límite de Spotify)

Una app nueva de Spotify en modo desarrollo solo admite 5 usuarios autorizados, así que
daily-music **no depende de una app de Spotify**:

- **[Last.fm](https://www.last.fm/api)** aporta los gustos de cada usuario (top artistas,
  álbumes y canciones) solo con su nombre de usuario, sin login. Last.fm registra lo que
  escuchas en Spotify mediante *scrobbling*. Su API es gratuita para uso no comercial.
- **[iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/)**
  (sin clave, CORS abierto) aporta portadas y previews de 30 segundos.
- **[Deezer API](https://developers.deezer.com/api)** (sin clave) es la fuente de reserva
  para previews y portadas. Ojo: `api.deezer.com` no siempre devuelve cabeceras CORS
  utilizables desde el navegador (y a veces bloquea por IP), por eso el código lo llama
  vía **JSONP** (`output=jsonp`), que Deezer soporta oficialmente.

La primera vez, la web abre la **pantalla de inicio de sesión** (`#/login`): entrar con
Spotify, jugar en **modo demo** con un catálogo de ejemplo (claramente marcado) o usar
Last.fm. La elección se recuerda y se puede cambiar en Ajustes.

## Iniciar sesión con Spotify («trae tu propia app»)

Spotify limita cada app en modo desarrollo a **5 usuarios autorizados**, así que
daily-music no usa una app única para todo el mundo: cada jugador crea la suya gratis
(2 minutos, una sola vez) y el login va contra su propio cupo. Escala sin pagar.

1. Entra en [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
   con tu cuenta y pulsa «Create app» (nombre: daily-music, por ejemplo).
2. En **Redirect URI** pega exactamente la URL de la web
   (`https://eryuugas.github.io/daily-music/` en la publicada; la pantalla de login te
   muestra y te deja copiar la que corresponda) y guarda.
3. En tu app → **User Management**, añade tu propio correo de Spotify como usuario
   autorizado.
4. Copia el **Client ID** y pégalo en la pantalla de inicio de sesión de daily-music.
   Pulsa «Continuar con Spotify» y acepta los permisos.

El login es OAuth **Authorization Code con PKCE** (sin client secret, apto para una web
estática) y solo pide permisos de lectura: `user-top-read`, `user-library-read` y
`user-read-recently-played`. Los retos salen de tus tops (`/me/top/artists` y
`/me/top/tracks`) y tus álbumes guardados. Los tokens viven solo en tu navegador
(`localStorage`), se renuevan solos y puedes cerrar sesión en Ajustes. Opcionalmente se
puede fijar un Client ID por defecto al compilar con `VITE_SPOTIFY_CLIENT_ID`
(ver `.env.example`); cada usuario puede seguir pegando el suyo.

## Conectar tus gustos (Last.fm)

1. Crea una cuenta gratuita en [last.fm](https://www.last.fm/join).
2. En Last.fm → Configuración → Aplicaciones, conecta Spotify para que registre tus
   escuchas (*scrobbling*). Déjalo unos días para que acumule datos, o importa tu historial.
3. Crea una clave API gratuita en
   [last.fm/api/account/create](https://www.last.fm/api/account/create)
   (nombre y descripción cualesquiera; no necesitas web ni callback).
4. En daily-music, abre **⚙️ Ajustes** y pega tu usuario y tu clave. Se guardan solo en
   tu navegador.

También puedes fijar una clave por defecto al compilar con la variable de entorno
`VITE_LASTFM_API_KEY` (ver `.env.example`); en GitHub Actions se lee del secreto del
mismo nombre si existe.

## Ejecutar en local

Requisitos: Node.js 18+ y npm.

```bash
npm install
npm run dev      # desarrollo, http://127.0.0.1:5173
npm run build    # producción en dist/
npm run preview  # previsualizar el build
```

## Publicar en GitHub Pages

1. Crea el repositorio `daily-music` en GitHub y sube este código a la rama `main`.
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. El workflow `.github/workflows/deploy.yml` compila y despliega en cada push a `main`.
   La web quedará en `https://<tu-usuario>.github.io/daily-music/`.

El `base: './'` de `vite.config.js` hace que funcione con cualquier nombre de repo.

## Estructura

```
src/
  components/   Inicio, Login, Ajustes, Autocompletar, Compartir, Icono
  games/        JuegoArtista, JuegoAlbum, JuegoCancion (uno por juego)
  services/     spotify.js (OAuth PKCE + tops), lastfm.js, deezer.js, itunes.js
  data/         catalogoDemo.js (modo demo)
  utils/        semilla.js (reto diario), racha.js, progreso.js
  App.jsx       carga de gustos y composición
  estilos.css   tema oscuro/verde tipo Futbol11
```

## Roadmap

- Importar gustos sin Last.fm: enlace a playlist pública o CSV/historial de Spotify,
  procesado en el navegador.
- Estadísticas por juego, modo práctica ilimitado y retos compartidos entre colegas
  (misma semilla para un grupo).
- Más pistas en el juego 1 (país/década desde MusicBrainz) y portadas pixeladas en el 2.

## Limitaciones conocidas

- En modo Last.fm y Spotify, la década y el país del artista no siempre vienen de la API
  (en Spotify la década se aproxima desde tus canciones top), así que esas celdas pueden
  salir vacías; género y oyentes/seguidores sí se comparan.
- Las previews dependen de que iTunes/Deezer tengan la canción; si no hay audio, el
  juego 3 ofrece pistas de texto.
- La clave de Last.fm pegada en ajustes vive en tu navegador; si fijas una por defecto
  con `VITE_LASTFM_API_KEY`, queda visible en el JS publicado (es una clave de solo
  lectura, pero tenlo en cuenta).

## Licencia

MIT — ver [LICENSE](LICENSE). Proyecto personal de Hugo Valles, sin afiliación con
Spotify, Last.fm, Deezer ni Apple.
