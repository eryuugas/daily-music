// Spotify con «trae tu propia app»: cada jugador crea su app gratuita en
// developer.spotify.com y pega su Client ID. Así nadie depende de una única
// app (Spotify limita cada app en desarrollo a 5 usuarios autorizados) y el
// proyecto escala sin pagar nada.
//
// Login: Authorization Code con PKCE, pensado para webs sin servidor.
// No hay client secret: la seguridad la da el par verificador/desafío.
// Solo pedimos permisos de LECTURA (tops, biblioteca y escuchas recientes).
const CLAVE_SESION = 'daily-music-spotify';
const CLAVE_PKCE = 'daily-music-spotify-pkce';
const URL_AUTORIZAR = 'https://accounts.spotify.com/authorize';
const URL_TOKEN = 'https://accounts.spotify.com/api/token';
const URL_API = 'https://api.spotify.com/v1';
export const PERMISOS_SPOTIFY = 'user-top-read user-library-read user-read-recently-played';

// URI de redirección exacta que el usuario debe registrar en su app de
// Spotify: la URL actual de la web, sin hash ni parámetros.
export function uriRedireccion() {
  return window.location.origin + window.location.pathname;
}

// --- PKCE: verificador aleatorio y su desafío SHA-256 en base64url ---
function base64url(bytes) {
  let binario = '';
  bytes.forEach((b) => {
    binario += String.fromCharCode(b);
  });
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generarVerificador() {
  const bytes = new Uint8Array(64);
  crypto.getRandomValues(bytes);
  return base64url(bytes);
}

export async function generarDesafio(verificador) {
  const resumen = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
  return base64url(new Uint8Array(resumen));
}

// Construye la URL de autorización (función pura, testeable con node).
export function construirUrlAutorizacion({ clientId, redirectUri, desafio, estado }) {
  const url = new URL(URL_AUTORIZAR);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('code_challenge', desafio);
  url.searchParams.set('scope', PERMISOS_SPOTIFY);
  url.searchParams.set('state', estado);
  return url.toString();
}

// Arranca el login: guarda verificador/estado y salta a Spotify.
export async function iniciarSesionSpotify(clientId) {
  if (!clientId) throw new Error('Pega primero tu Client ID de Spotify.');
  const verificador = generarVerificador();
  const estado = generarVerificador().slice(0, 32);
  sessionStorage.setItem(CLAVE_PKCE, JSON.stringify({ verificador, estado, clientId }));
  const desafio = await generarDesafio(verificador);
  window.location.href = construirUrlAutorizacion({
    clientId,
    redirectUri: uriRedireccion(),
    desafio,
    estado,
  });
}

// --- Sesión guardada en el navegador ---
export function sesionSpotify() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION)) || null;
  } catch {
    return null;
  }
}

function guardarSesion(sesion) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

export function cerrarSesionSpotify() {
  localStorage.removeItem(CLAVE_SESION);
  sessionStorage.removeItem(CLAVE_PKCE);
}

// Traduce los errores típicos de Spotify a mensajes claros en español.
function mensajeError(datos, estadoHttp) {
  const codigo = datos?.error || '';
  const descripcion = datos?.error_description || '';
  if (codigo === 'access_denied') return 'Has cancelado el inicio de sesión en Spotify. Sin problema: puedes jugar en modo demo o con Last.fm.';
  if (/redirect/i.test(descripcion)) return 'Spotify no acepta la URI de redirección. Revisa que en tu app esté registrada exactamente la URL que muestra esta pantalla.';
  if (codigo === 'invalid_client' || /client/i.test(descripcion)) return 'Spotify no reconoce ese Client ID. Copia el de tu app en developer.spotify.com/dashboard, sin espacios.';
  if (codigo === 'invalid_grant') return 'El código de Spotify ha caducado o ya se había usado. Vuelve a pulsar «Continuar con Spotify».';
  return descripcion || `Spotify respondió ${estadoHttp}. Inténtalo de nuevo en un momento.`;
}

async function pedirToken(cuerpo) {
  const res = await fetch(URL_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(cuerpo),
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(mensajeError(datos, res.status));
  return datos;
}

function sesionDesdeToken(datos, anterior = {}) {
  return {
    ...anterior,
    accessToken: datos.access_token,
    // Spotify no siempre devuelve un refresh token nuevo al renovar:
    // en ese caso se conserva el anterior.
    refreshToken: datos.refresh_token || anterior.refreshToken || null,
    expiraEn: Date.now() + (datos.expires_in || 3600) * 1000,
  };
}

// Al volver de Spotify la URL trae ?code=... (o ?error=...). Si es así,
// intercambia el código por tokens, limpia la URL y devuelve la sesión.
// Si no hay retorno de Spotify, devuelve null sin tocar nada.
export async function procesarRetornoSpotify() {
  const parametros = new URLSearchParams(window.location.search);
  const codigo = parametros.get('code');
  const error = parametros.get('error');
  if (!codigo && !error) return null;

  // Limpiar la URL enseguida: el código es de un solo uso y no debe
  // quedarse en el historial ni compartirse por accidente.
  window.history.replaceState(null, '', window.location.pathname + '#/');

  if (error) throw new Error(mensajeError({ error }, 400));

  let pkce = null;
  try {
    pkce = JSON.parse(sessionStorage.getItem(CLAVE_PKCE));
  } catch {
    pkce = null;
  }
  if (!pkce?.verificador || !pkce?.clientId) {
    throw new Error('Se ha perdido el inicio de sesión por el camino (quizá cambiaste de navegador). Vuelve a intentarlo desde esta pantalla.');
  }
  if (parametros.get('state') !== pkce.estado) {
    throw new Error('Spotify devolvió una respuesta que no coincide con la petición. Vuelve a intentarlo.');
  }
  sessionStorage.removeItem(CLAVE_PKCE);

  const datos = await pedirToken({
    grant_type: 'authorization_code',
    code: codigo,
    redirect_uri: uriRedireccion(),
    client_id: pkce.clientId,
    code_verifier: pkce.verificador,
  });
  const sesion = sesionDesdeToken(datos, { clientId: pkce.clientId });
  guardarSesion(sesion);
  return sesion;
}

// Devuelve un access token válido, renovándolo con el refresh token
// si está a punto de caducar.
async function tokenValido(clientId) {
  const sesion = sesionSpotify();
  if (!sesion?.accessToken) throw new Error('No hay sesión de Spotify. Inicia sesión de nuevo.');
  if (sesion.expiraEn && sesion.expiraEn - Date.now() > 60_000) return sesion.accessToken;
  if (!sesion.refreshToken) {
    cerrarSesionSpotify();
    throw new Error('Tu sesión de Spotify ha caducado. Inicia sesión de nuevo.');
  }
  try {
    const datos = await pedirToken({
      grant_type: 'refresh_token',
      refresh_token: sesion.refreshToken,
      client_id: clientId || sesion.clientId,
    });
    const renovada = sesionDesdeToken(datos, sesion);
    guardarSesion(renovada);
    return renovada.accessToken;
  } catch (e) {
    cerrarSesionSpotify();
    throw new Error(`No se pudo renovar tu sesión de Spotify. ${e.message}`);
  }
}

async function pedirApi(token, ruta) {
  const res = await fetch(`${URL_API}${ruta}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const datos = await res.json().catch(() => ({}));
  // Detalle técnico para poder depurar: qué ruta falló y qué dijo Spotify.
  const detalle = datos?.error?.message ? ` [${ruta.split('?')[0]}: ${datos.error.message}]` : ` [${ruta.split('?')[0]}]`;
  if (res.status === 401) throw new Error(`Spotify ha rechazado la sesión (401). Cierra sesión e inicia de nuevo.${detalle}`);
  if (res.status === 403) throw new Error(`Spotify ha denegado el acceso (403). Comprueba que tu cuenta está añadida como usuario autorizado en tu app de Spotify (User Management), que el email coincide con el de tu cuenta de Spotify, que la app tiene marcada la Web API y que el dueño de la app tiene Premium.${detalle}`);
  if (res.status === 429) throw new Error(`Spotify está limitando las peticiones (429). Espera un minuto y recarga.${detalle}`);
  if (!res.ok) throw new Error(datos?.error?.message || `Spotify respondió ${res.status}`);
  return datos;
}

const anioDe = (fecha) => {
  const anio = Number(String(fecha || '').slice(0, 4));
  return Number.isFinite(anio) && anio > 0 ? anio : null;
};

// Carga perfil + tops del usuario y los adapta al mismo formato que usan
// los juegos en modo demo/Last.fm.
export async function cargarDatosSpotify(clientId) {
  const token = await tokenValido(clientId);
  const [perfil, topArtistas, topCanciones, albumesGuardados] = await Promise.all([
    pedirApi(token, '/me'),
    pedirApi(token, '/me/top/artists?time_range=medium_term&limit=50'),
    pedirApi(token, '/me/top/tracks?time_range=medium_term&limit=50'),
    // Álbumes guardados: extra opcional, si falla se sigue con los tops.
    pedirApi(token, '/me/albums?limit=50').catch(() => ({ items: [] })),
  ]);

  const canciones = (topCanciones.items || []).map((t) => ({
    titulo: t.name,
    artista: (t.artists || []).map((a) => a.name).join(', '),
    album: t.album?.name || null,
    anio: anioDe(t.album?.release_date),
    portada: t.album?.images?.[0]?.url || null,
    // Preview de 30s si Spotify aún la ofrece (en apps nuevas suele venir
    // vacía; el juego 3 cae entonces a iTunes/Deezer como hasta ahora).
    preview: t.preview_url || null,
  }));

  // Década aproximada del artista: la de su canción top más antigua.
  // Spotify no da país ni fecha de debut, así que esas celdas pueden
  // salir vacías igual que en modo Last.fm.
  const decadaPorArtista = {};
  canciones.forEach((c) => {
    if (!c.anio) return;
    const decada = Math.floor(c.anio / 10) * 10;
    c.artista.split(', ').forEach((nombre) => {
      if (!decadaPorArtista[nombre] || decada < decadaPorArtista[nombre]) {
        decadaPorArtista[nombre] = decada;
      }
    });
  });

  const artistas = (topArtistas.items || []).map((a) => ({
    nombre: a.name,
    generos: (a.genres || []).slice(0, 4),
    decada: decadaPorArtista[a.name] || null,
    // Seguidores como «oyentes» aproximados; si la API los oculta en
    // modo desarrollo, se estima desde la popularidad (0-100).
    oyentes: a.followers?.total || (a.popularity ? a.popularity * 100_000 : null),
    pais: null,
    imagen: a.images?.[0]?.url || null,
  }));

  // Álbumes candidatos: derivados de las canciones top (agrupadas por
  // álbum) + álbumes guardados en la biblioteca (con su tracklist).
  const porAlbum = new Map();
  const anadirAlbum = (album) => {
    if (!album.nombre || !album.artista) return;
    const clave = `${album.nombre}|${album.artista}`.toLowerCase();
    const previo = porAlbum.get(clave);
    if (!previo) {
      porAlbum.set(clave, { ...album, canciones: [...new Set(album.canciones)] });
    } else {
      previo.canciones = [...new Set([...previo.canciones, ...album.canciones])];
      previo.anio = previo.anio || album.anio;
      previo.portada = previo.portada || album.portada;
    }
  };
  canciones.forEach((c) => {
    if (c.album) {
      anadirAlbum({
        nombre: c.album,
        artista: c.artista.split(', ')[0],
        anio: c.anio,
        portada: c.portada,
        canciones: [c.titulo],
      });
    }
  });
  (albumesGuardados.items || []).forEach(({ album }) => {
    if (!album) return;
    anadirAlbum({
      nombre: album.name,
      artista: (album.artists || []).map((a) => a.name).join(', '),
      anio: anioDe(album.release_date),
      portada: album.images?.[0]?.url || null,
      canciones: (album.tracks?.items || []).map((t) => t.name),
    });
  });
  let albumes = [...porAlbum.values()].filter((a) => a.canciones.length >= 2);
  // Si hay pocos con 2+ canciones conocidas, se aceptan también los de 1
  // (el juego funciona igual, con menos pistas de tracklist).
  if (albumes.length < 3) albumes = [...porAlbum.values()].filter((a) => a.canciones.length >= 1);

  if (artistas.length < 5 || canciones.length < 5 || albumes.length < 3) {
    throw new Error('Tu Spotify aún no tiene suficientes escuchas para montar los retos. Escucha música unos días o juega en modo demo mientras tanto.');
  }

  const perfilPublico = {
    id: perfil.id || perfil.display_name || 'spotify',
    nombre: perfil.display_name || perfil.id || 'tu cuenta',
    avatar: perfil.images?.[0]?.url || null,
  };
  // Guardar el perfil junto a la sesión para pintar la home sin pedirlo
  // otra vez en cada visita.
  const sesion = sesionSpotify();
  if (sesion) guardarSesion({ ...sesion, perfil: perfilPublico });

  return { perfil: perfilPublico, artistas, albumes, canciones };
}
