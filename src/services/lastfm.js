// Last.fm API: gustos del usuario por nombre, sin login.
// Clave gratuita en https://www.last.fm/api/account/create
// CORS: la API responde con Access-Control-Allow-Origin: *, ok desde navegador.
const BASE = 'https://ws.audioscrobbler.com/2.0/';

async function pedir(apiKey, params) {
  const url = new URL(BASE);
  Object.entries({ ...params, api_key: apiKey, format: 'json' }).forEach(([k, v]) =>
    url.searchParams.set(k, v),
  );
  const res = await fetch(url);
  const datos = await res.json();
  if (!res.ok || datos.error) throw new Error(datos.message || `Last.fm respondió ${res.status}`);
  return datos;
}

export async function topArtistas(apiKey, usuario, limite = 30) {
  const d = await pedir(apiKey, { method: 'user.gettopartists', user: usuario, period: 'overall', limit: limite });
  return (d.topartists?.artist || []).map((a) => ({
    nombre: a.name,
    reproducciones: Number(a.playcount) || 0,
    generos: [],
    decada: null,
    oyentes: null,
    pais: null,
  }));
}

// Enriquece un artista con etiquetas (géneros) y oyentes.
export async function infoArtista(apiKey, nombre) {
  const d = await pedir(apiKey, { method: 'artist.getinfo', artist: nombre, autocorrect: 1 });
  const a = d.artist || {};
  return {
    generos: (a.tags?.tag || []).map((t) => t.name.toLowerCase()).slice(0, 4),
    oyentes: Number(a.stats?.listeners) || null,
  };
}

export async function topAlbumes(apiKey, usuario, limite = 30) {
  const d = await pedir(apiKey, { method: 'user.gettopalbums', user: usuario, period: 'overall', limit: limite });
  return (d.topalbums?.album || []).map((a) => ({
    nombre: a.name,
    artista: a.artist?.name || '',
    anio: null,
    canciones: [],
    portada: a.image?.at(-1)?.['#text'] || null,
  }));
}

// Tracklist y año de un álbum concreto.
export async function infoAlbum(apiKey, artista, album) {
  const d = await pedir(apiKey, { method: 'album.getinfo', artist: artista, album, autocorrect: 1 });
  const a = d.album || {};
  const pistas = a.tracks?.track;
  return {
    canciones: (Array.isArray(pistas) ? pistas : pistas ? [pistas] : []).map((t) => t.name),
    anio: a.wiki?.published ? new Date(a.wiki.published).getFullYear() : null,
    portada: a.image?.at(-1)?.['#text'] || null,
  };
}

export async function topCanciones(apiKey, usuario, limite = 50) {
  const d = await pedir(apiKey, { method: 'user.gettoptracks', user: usuario, period: 'overall', limit: limite });
  return (d.toptracks?.track || []).map((t) => ({
    titulo: t.name,
    artista: t.artist?.name || '',
    album: null,
    anio: null,
  }));
}
