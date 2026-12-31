// ListenBrainz: fuente gratuita principal de gustos.
// Estadísticas públicas SIN clave ni suscripción: solo hace falta el nombre
// de usuario. ListenBrainz registra tus escuchas si conectas Spotify en
// listenbrainz.org (Settings → Connect services).
// Docs: https://listenbrainz.readthedocs.io/en/latest/users/api/stats.html
// CORS abierto (*), ok desde navegador. Ritmo pedido: ~1 petición/segundo,
// por eso las llamadas van en secuencia con una pequeña pausa.
const BASE = 'https://api.listenbrainz.org/1';

// Rango de estadísticas: all_time acumula desde que conectas el servicio,
// así una cuenta nueva va ganando datos sin quedarse a cero cada enero.
const RANGO = 'all_time';
const PAUSA_MS = 1100;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(ruta, usuario) {
  let res;
  try {
    res = await fetch(`${BASE}${ruta}`);
  } catch {
    throw new Error('No se pudo contactar con ListenBrainz (¿sin conexión?). Inténtalo de nuevo en un momento.');
  }
  // 204: el usuario existe pero aún no tiene estadísticas calculadas.
  if (res.status === 204) {
    throw new Error(
      `ListenBrainz aún no tiene estadísticas de «${usuario}». Si la cuenta es nueva, ` +
        'conecta Spotify en listenbrainz.org (Settings → Connect services), escucha música ' +
        'y espera a que se calculen (puede tardar unas horas). Mientras, sigues en modo demo.',
    );
  }
  if (res.status === 404) {
    throw new Error(`No existe ningún usuario «${usuario}» en ListenBrainz. Revisa el nombre en Ajustes.`);
  }
  if (res.status === 401 || res.status === 403) {
    throw new Error(
      `Las estadísticas de «${usuario}» no son públicas. Revisa la privacidad de tu perfil en ListenBrainz.`,
    );
  }
  if (res.status === 429) {
    throw new Error('ListenBrainz está limitando las peticiones (429). Espera un minuto y recarga.');
  }
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(datos.error || `ListenBrainz respondió ${res.status}`);
  return datos.payload || {};
}

// Portada desde Cover Art Archive si ListenBrainz trae el MBID de la edición.
const portadaDe = (caaReleaseMbid) =>
  caaReleaseMbid ? `https://coverartarchive.org/release/${caaReleaseMbid}/front-500` : null;

// Enriquece artistas con género/país/década desde los metadatos de
// MusicBrainz que sirve la propia API de ListenBrainz (una sola petición
// para todos). Si falla, se sigue sin esos datos, como en modo Last.fm.
async function enriquecerArtistas(artistas) {
  const conMbid = artistas.filter((a) => a.mbid).slice(0, 30);
  if (!conMbid.length) return artistas;
  try {
    await esperar(PAUSA_MS);
    const mbids = conMbid.map((a) => a.mbid).join(',');
    const res = await fetch(`${BASE}/metadata/artist/?artist_mbids=${mbids}&inc=tag`);
    if (!res.ok) return artistas;
    const lista = await res.json();
    const porMbid = new Map((Array.isArray(lista) ? lista : []).map((m) => [m.artist_mbid || m.mbid, m]));
    return artistas.map((a) => {
      const m = porMbid.get(a.mbid);
      if (!m) return a;
      const generos = (m.tag?.artist || [])
        .slice()
        .sort((x, y) => (y.count || 0) - (x.count || 0))
        .map((t) => t.tag.toLowerCase())
        .slice(0, 4);
      return {
        ...a,
        generos: generos.length ? generos : a.generos,
        decada: m.begin_year ? Math.floor(m.begin_year / 10) * 10 : a.decada,
        pais: m.area || a.pais,
      };
    });
  } catch {
    return artistas;
  }
}

// Carga tops del usuario y los adapta al mismo formato que usan los juegos
// en modo demo/Spotify/Last.fm.
export async function cargarDatosListenBrainz(usuario) {
  const nombre = (usuario || '').trim();
  if (!nombre) throw new Error('Falta tu usuario de ListenBrainz en Ajustes.');
  const u = encodeURIComponent(nombre);

  // En secuencia y con pausa: la API pide ~1 petición por segundo.
  const pArtistas = await pedir(`/stats/user/${u}/artists?range=${RANGO}&count=100`, nombre);
  await esperar(PAUSA_MS);
  const pAlbumes = await pedir(`/stats/user/${u}/release-groups?range=${RANGO}&count=50`, nombre);
  await esperar(PAUSA_MS);
  const pCanciones = await pedir(`/stats/user/${u}/recordings?range=${RANGO}&count=100`, nombre);

  const canciones = (pCanciones.recordings || [])
    .filter((t) => t.track_name && t.artist_name)
    .map((t) => ({
      titulo: t.track_name,
      artista: t.artist_name,
      album: t.release_name || null,
      anio: null, // el juego 3 lo completa desde iTunes si hace falta
      portada: portadaDe(t.caa_release_mbid),
      reproducciones: t.listen_count || 0,
    }));

  // «Oyentes» del juego 1 = tus escuchas de ese artista: comparable entre
  // intentos aunque no sea la cifra global de oyentes.
  let artistas = (pArtistas.artists || [])
    .filter((a) => a.artist_name)
    .map((a) => ({
      nombre: a.artist_name,
      generos: [],
      decada: null,
      oyentes: a.listen_count || null,
      reproducciones: a.listen_count || 0,
      pais: null,
      mbid: a.artist_mbid || null,
    }));
  artistas = await enriquecerArtistas(artistas);

  // Álbumes: los top release-groups, con las canciones conocidas de tus
  // top grabaciones (el juego 2 necesita al menos una canción pista).
  const porAlbum = new Map();
  const anadirAlbum = (album) => {
    if (!album.nombre || !album.artista) return;
    const clave = `${album.nombre}|${album.artista}`.toLowerCase();
    const previo = porAlbum.get(clave);
    if (!previo) {
      porAlbum.set(clave, { ...album, canciones: [...new Set(album.canciones)] });
    } else {
      previo.canciones = [...new Set([...previo.canciones, ...album.canciones])];
      previo.portada = previo.portada || album.portada;
    }
  };
  (pAlbumes.release_groups || []).forEach((a) => {
    anadirAlbum({
      nombre: a.release_group_name,
      artista: a.artist_name,
      anio: null, // el juego 2 lo completa desde iTunes
      portada: portadaDe(a.caa_release_mbid),
      canciones: [],
      reproducciones: a.listen_count || 0,
    });
  });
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
  let albumes = [...porAlbum.values()].filter((a) => a.canciones.length >= 2);
  if (albumes.length < 3) albumes = [...porAlbum.values()].filter((a) => a.canciones.length >= 1);

  if (artistas.length < 5 || canciones.length < 5 || albumes.length < 3) {
    throw new Error(
      `ListenBrainz aún no tiene suficientes escuchas de «${nombre}» para montar los retos. ` +
        'Conecta Spotify en listenbrainz.org, escucha unos días (o importa tu historial de ' +
        'Last.fm) y vuelve; mientras, sigues en modo demo.',
    );
  }

  return { artistas, albumes, canciones };
}
