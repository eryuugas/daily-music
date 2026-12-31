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

## Cómo funciona sin pagar: ListenBrainz

Las dos vías «obvias» dejaron de ser gratis para quien monta la app:

- **Spotify** exige que el dueño de la app tenga **Premium** y limita cada app a 5
  usuarios autorizados.
- **Last.fm** exige **Pro** al dueño de la clave API para leer datos (desde el
  1 de diciembre de 2026).

Por eso la fuente gratuita principal es **[ListenBrainz](https://listenbrainz.org)**,
el registro abierto de escuchas de la fundación MusicBrainz:

- Conectas tu Spotify en ListenBrainz una vez y registra tus escuchas.
- daily-music lee tus top artistas, álbumes y canciones de su API pública
  (`api.listenbrainz.org`) **sin clave, sin login y sin suscripción**: solo tu nombre
  de usuario. Escala a todo el mundo sin que nadie pague.
- Los metadatos de MusicBrainz (género, país, década) y las portadas de
  Cover Art Archive enriquecen los retos.

Y como hasta ahora:

- **[iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/)**
  (sin clave, CORS abierto) aporta portadas y previews de 30 segundos.
- **[Deezer API](https://developers.deezer.com/api)** (sin clave) es la fuente de reserva
  para previews y portadas. Ojo: `api.deezer.com` no siempre devuelve cabeceras CORS
  utilizables desde el navegador (y a veces bloquea por IP), por eso el código lo llama
  vía **JSONP** (`output=jsonp`), que Deezer soporta oficialmente.

La primera vez, la web abre la **pantalla de inicio de sesión** (`#/login`) con
ListenBrainz como vía recomendada; Spotify (con Premium), Last.fm (con Pro) y el
**modo demo** con catálogo de ejemplo quedan como alternativas. La elección se
recuerda y se puede cambiar en Ajustes.

## Conectar tus gustos (ListenBrainz, gratis)

1. Crea tu cuenta gratuita en [listenbrainz.org](https://listenbrainz.org).
2. En **Settings → Connect services**, conecta Spotify para que registre tus escuchas.
   Si vienes de Last.fm, importa tu historial en **Settings → Import listens**.
3. Escucha música con normalidad. Las estadísticas se calculan periódicamente, así que
   una cuenta nueva puede tardar unas horas en tener retos.
4. En daily-music, escribe tu usuario de ListenBrainz en la pantalla de inicio de
   sesión o en **⚙️ Ajustes**. Se guarda solo en tu navegador.

## Iniciar sesión con Spotify (opción con Premium, «trae tu propia app»)

Spotify limita cada app en modo desarrollo a **5 usuarios autorizados** y exige que el
dueño de la app tenga **Spotify Premium** (quien inicia sesión no lo necesita). Si lo
tienes, cada jugador crea su app (2 minutos, una sola vez) y el login va contra su
propio cupo. Sin Premium, usa ListenBrainz.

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

## Conectar tus gustos (Last.fm, opción con Pro)

1. Crea una cuenta gratuita en [last.fm](https://www.last.fm/join).
2. En Last.fm → Configuración → Aplicaciones, conecta Spotify para que registre tus
   escuchas (*scrobbling*). Déjalo unos días para que acumule datos, o importa tu historial.
3. Crea una clave API en
   [last.fm/api/account/create](https://www.last.fm/api/account/create)
   (nombre y descripción cualesquiera; no necesitas web ni callback). Ojo: desde
   diciembre de 2026 el dueño de la clave necesita **Last.fm Pro** para leer datos.
4. En daily-music, abre **⚙️ Ajustes** y pega tu usuario y tu clave. Se guardan solo en
   tu navegador.

También puedes fijar una clave por defecto al compilar con la variable de entorno
`VITE_LASTFM_API_KEY` (ver `.env.example`); en GitHub Actions se lee del secreto del
mismo nombre si existe.

## Atajo sin esperas: tu historial de Spotify

Si acabas de crear tu cuenta de ListenBrainz y aún no tiene estadísticas, puedes
jugar ya con **«Mi historial de Spotify»**:

1. En Spotify: **Cuenta → Privacidad → Descargar tus datos** (tarda unos días en
   llegar el correo con el ZIP).
2. En la pantalla de inicio de sesión o en Ajustes, sube el ZIP tal cual, o el
   `StreamingHistory*.json` / `endsong_*.json` que lleva dentro.
3. Los retos salen de tus tops calculados al momento. El fichero se procesa
   **solo en tu navegador** (no hay servidor al que subirlo) y se guarda únicamente
   un resumen agregado en `localStorage`, nunca el historial crudo. Puedes borrarlo
   en Ajustes cuando quieras.

El formato de cuenta (`StreamingHistory`) no trae el álbum de cada canción, así que
los álbumes se reconstruyen preguntando a iTunes por tus canciones top; el historial
extendido (`endsong`) ya los trae.

## Dificultad y pistas comprables

En Ajustes eliges **Fácil / Normal / Difícil**. Afecta de verdad:

- **De dónde sale el reto**: en Fácil, de tu top más escuchado; en Normal, de todos
  tus tops; en Difícil, de la zona menos escuchada. En modo demo se usa la
  popularidad del catálogo como equivalente.
- **Intentos**: Fácil da más (10/8 y fragmentos de escucha más largos), Difícil
  menos (6/5 y solo 4 rondas de escucha).
- **Pistas extra comprables**: en cada juego puedes comprar una ayuda concreta
  (inicial o género del artista, año o artista del álbum, artista o álbum de la
  canción) a cambio de un intento/ronda, con límite por partida (2, o 1 en Difícil).

La dificultad y las pistas usadas quedan registradas en tu resultado y aparecen en
el texto de compartir, para que comparar sea justo.

## Estadísticas, calendario y logros

La ventana **#/estadisticas** (icono de gráfica en la cabecera o enlace en el
inicio) muestra tu racha actual y la mejor, un calendario navegable con los juegos
de cada día, estadísticas por juego (partidas, % de acierto, intentos medios,
aciertos a la primera) y logros desbloqueables: primer acierto, a la primera,
triplete, día perfecto, rachas de 3/7/30, 10/50/100 partidas, ganar en Difícil sin
pistas y ganar en los tres juegos. Al desbloquear uno nuevo sale un aviso discreto
al terminar la partida. Todo se calcula desde los resultados guardados en tu
navegador.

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
  components/   Inicio, Login, Ajustes, Estadisticas, ImportarHistorial,
                BotonPista, Autocompletar, Compartir, Icono
  games/        JuegoArtista, JuegoAlbum, JuegoCancion (uno por juego)
  services/     listenbrainz.js (gratis, sin clave), historialSpotify.js
                (tu historial, en el navegador), spotify.js (OAuth PKCE + tops),
                lastfm.js, deezer.js, itunes.js
  data/         catalogoDemo.js (modo demo)
  utils/        semilla.js (reto diario), dificultad.js, logros.js,
                racha.js, progreso.js
  App.jsx       carga de gustos y composición
  estilos.css   tema oscuro/verde tipo Futbol11
```

## Roadmap

- Importar gustos sin cuenta: enlace a playlist pública o CSV, procesado en el
  navegador (el historial de Spotify ya está).
- Modo práctica ilimitado y retos compartidos entre colegas (misma semilla para un
  grupo).
- Más pistas en el juego 1 (país/década desde MusicBrainz) y portadas pixeladas en el 2.

## Limitaciones conocidas

- En modo Last.fm y Spotify, la década y el país del artista no siempre vienen de la API
  (en Spotify la década se aproxima desde tus canciones top), así que esas celdas pueden
  salir vacías; género y oyentes/seguidores sí se comparan. En ListenBrainz salen de
  MusicBrainz cuando existen, y la cifra comparada son tus escuchas de cada artista.
- ListenBrainz calcula las estadísticas periódicamente: una cuenta recién creada (o que
  acaba de conectar Spotify) puede tardar unas horas en tener retos. Mientras, el
  atajo de «Mi historial de Spotify» juega al momento.
- Las previews dependen de que iTunes/Deezer tengan la canción; si no hay audio, el
  juego 3 ofrece pistas de texto.
- La clave de Last.fm pegada en ajustes vive en tu navegador; si fijas una por defecto
  con `VITE_LASTFM_API_KEY`, queda visible en el JS publicado (es una clave de solo
  lectura, pero tenlo en cuenta).

## Licencia

MIT — ver [LICENSE](LICENSE). Proyecto personal de Hugo Valles, sin afiliación con
ListenBrainz, Spotify, Last.fm, Deezer ni Apple.
