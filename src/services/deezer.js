// Deezer API pública: sin clave, catálogo y previews de 30s.
// OJO CORS: api.deezer.com no siempre devuelve cabeceras CORS utilizables
// (y a veces bloquea por IP). Por eso usamos JSONP (output=jsonp), que
// Deezer soporta oficialmente, como vía principal desde el navegador.
let contador = 0;

function jsonp(url) {
  return new Promise((resolve, reject) => {
    const nombre = `deezerCb${++contador}`;
    const script = document.createElement('script');
    const temporizador = setTimeout(() => limpiar(new Error('Deezer tardó demasiado')), 8000);
    function limpiar(error, datos) {
      clearTimeout(temporizador);
      delete window[nombre];
      script.remove();
      error ? reject(error) : resolve(datos);
    }
    window[nombre] = (datos) => limpiar(null, datos);
    script.onerror = () => limpiar(new Error('No se pudo cargar Deezer'));
    script.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${nombre}`;
    document.head.appendChild(script);
  });
}

export async function buscarCancionDeezer(artista, titulo) {
  const q = encodeURIComponent(`${artista} ${titulo}`);
  const d = await jsonp(`https://api.deezer.com/search?q=${q}&limit=5`);
  const r = (d.data || []).find((x) => x.preview) || d.data?.[0] || null;
  return r
    ? {
        preview: r.preview || null,
        portada: r.album?.cover_xl || r.album?.cover_big || null,
        album: r.album?.title || null,
        anio: null,
        duracionMs: r.duration ? r.duration * 1000 : null,
      }
    : null;
}
