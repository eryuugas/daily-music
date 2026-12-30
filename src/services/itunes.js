// iTunes Search API: sin clave, con CORS abierto (*), previews de 30s y portadas.
// Límite orientativo ~20 peticiones/minuto: cacheamos en memoria.
const cache = new Map();

export async function buscarCancion(artista, titulo) {
  const clave = `${artista}|${titulo}`.toLowerCase();
  if (cache.has(clave)) return cache.get(clave);
  const termino = encodeURIComponent(`${artista} ${titulo}`);
  const res = await fetch(
    `https://itunes.apple.com/search?term=${termino}&entity=song&limit=5&country=ES`,
  );
  if (!res.ok) throw new Error(`iTunes respondió ${res.status}`);
  const d = await res.json();
  const r = (d.results || []).find((x) => x.previewUrl) || d.results?.[0] || null;
  const salida = r
    ? {
        preview: r.previewUrl || null,
        portada: r.artworkUrl100?.replace('100x100', '600x600') || null,
        album: r.collectionName || null,
        anio: r.releaseDate ? new Date(r.releaseDate).getFullYear() : null,
        duracionMs: r.trackTimeMillis || null,
      }
    : null;
  cache.set(clave, salida);
  return salida;
}

export async function buscarAlbum(artista, album) {
  const termino = encodeURIComponent(`${artista} ${album}`);
  const res = await fetch(
    `https://itunes.apple.com/search?term=${termino}&entity=album&limit=5&country=ES`,
  );
  if (!res.ok) throw new Error(`iTunes respondió ${res.status}`);
  const d = await res.json();
  const r = d.results?.[0];
  return r
    ? {
        portada: r.artworkUrl100?.replace('100x100', '600x600') || null,
        anio: r.releaseDate ? new Date(r.releaseDate).getFullYear() : null,
      }
    : null;
}
