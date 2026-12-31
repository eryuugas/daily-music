// «Mi historial de Spotify»: retos desde el fichero de datos que Spotify
// deja descargar (Cuenta → Privacidad → Descargar tus datos).
//
// Todo se procesa EN EL NAVEGADOR: el fichero no se sube a ningún servidor
// (esta web ni siquiera tiene servidor). Solo se guarda en localStorage un
// resumen agregado (tus tops), nunca el historial crudo.
//
// Formatos aceptados:
// - JSON suelto: StreamingHistory*.json (datos de cuenta, último año) o
//   endsong_*.json (historial extendido). También una lista de ficheros.
// - El ZIP tal cual lo entrega Spotify: se buscan dentro los JSON de
//   historial (StreamingHistory/endsong) y se leen sin dependencias,
//   con el lector ZIP mínimo de abajo + DecompressionStream del navegador.
//
// Campos según formato: ts/endTime, master_metadata_track_name/trackName,
// master_metadata_album_artist_name/artistName,
// master_metadata_album_album_name, ms_played/msPlayed.
const CLAVE = 'daily-music-historial-spotify';

// Topes del resumen guardado: suficiente para retos variados sin llenar
// localStorage (que suele rondar los 5 MB por sitio).
const MAX_ARTISTAS = 100;
const MAX_ALBUMES = 60;
const MAX_CANCIONES = 100;
const MAX_BYTES_RESUMEN = 400 * 1024;
// Una escucha cuenta si suena al menos 30 s (criterio tipo scrobble);
// si el historial es tan corto que así no queda casi nada, se cuenta todo.
const MS_MINIMO = 30000;

// --- Lectura del fichero (JSON o ZIP) -------------------------------------

// Lector ZIP mínimo: localiza el directorio central y extrae las entradas
// guardadas (método 0) o comprimidas con deflate (método 8, el habitual).
async function extraerZip(buffer) {
  const vista = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  // Firma del fin del directorio central: 0x06054b50, buscada desde el final.
  let fin = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65536); i--) {
    if (vista.getUint32(i, true) === 0x06054b50) { fin = i; break; }
  }
  if (fin < 0) throw new Error('Ese ZIP no se ha podido leer. Descomprímelo y sube el JSON de historial que lleva dentro.');
  const total = vista.getUint16(fin + 10, true);
  let pos = vista.getUint32(fin + 16, true);
  const entradas = [];
  const decodificador = new TextDecoder();
  for (let n = 0; n < total; n++) {
    if (vista.getUint32(pos, true) !== 0x02014b50) break;
    const metodo = vista.getUint16(pos + 10, true);
    const tamComprimido = vista.getUint32(pos + 20, true);
    const largoNombre = vista.getUint16(pos + 28, true);
    const largoExtra = vista.getUint16(pos + 30, true);
    const largoComentario = vista.getUint16(pos + 32, true);
    const desplazamiento = vista.getUint32(pos + 42, true);
    const nombre = decodificador.decode(bytes.slice(pos + 46, pos + 46 + largoNombre));
    entradas.push({ nombre, metodo, tamComprimido, desplazamiento });
    pos += 46 + largoNombre + largoExtra + largoComentario;
  }
  // Solo nos interesan los JSON de historial de escucha.
  const utiles = entradas.filter((e) => /(streaminghistory|endsong)[^/]*\.json$/i.test(e.nombre));
  if (!utiles.length) {
    throw new Error(
      'En ese ZIP no hay ningún fichero de historial (StreamingHistory*.json o endsong_*.json). ' +
      'Revisa que sea el ZIP de «Descargar tus datos» de Spotify.',
    );
  }
  const textos = [];
  for (const entrada of utiles) {
    const p = entrada.desplazamiento;
    if (vista.getUint32(p, true) !== 0x04034b50) continue;
    const inicioDatos = p + 30 + vista.getUint16(p + 26, true) + vista.getUint16(p + 28, true);
    const comprimidos = bytes.slice(inicioDatos, inicioDatos + entrada.tamComprimido);
    if (entrada.metodo === 0) {
      textos.push(decodificador.decode(comprimidos));
    } else if (entrada.metodo === 8 && typeof DecompressionStream !== 'undefined') {
      const flujo = new Blob([comprimidos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      textos.push(await new Response(flujo).text());
    } else {
      throw new Error('Tu navegador no puede descomprimir ese ZIP. Descomprímelo y sube el JSON de historial que lleva dentro.');
    }
  }
  return textos;
}

// Lee uno o varios ficheros elegidos por el usuario y devuelve la lista
// plana de registros de escucha. Errores claros si algo no encaja.
export async function leerFicherosHistorial(ficheros) {
  const registros = [];
  for (const fichero of ficheros) {
    const esZip = /\.zip$/i.test(fichero.name) || fichero.type === 'application/zip';
    const textos = esZip
      ? await extraerZip(await fichero.arrayBuffer())
      : [await fichero.text()];
    for (const texto of textos) {
      let datos;
      try {
        datos = JSON.parse(texto);
      } catch {
        throw new Error(`«${fichero.name}» no es un JSON válido. Sube el StreamingHistory*.json o endsong_*.json de Spotify, o su ZIP.`);
      }
      if (!Array.isArray(datos)) {
        throw new Error(`«${fichero.name}» no parece un historial de Spotify (se esperaba una lista de escuchas).`);
      }
      registros.push(...datos);
    }
  }
  if (!registros.length) throw new Error('Ese fichero está vacío: no trae ninguna escucha.');
  return registros;
}

// --- De registros crudos a tops --------------------------------------------

// Normaliza un registro de cualquiera de los dos formatos de Spotify.
function normalizarRegistro(r) {
  const titulo = r.master_metadata_track_name || r.trackName || null;
  const artista = r.master_metadata_album_artist_name || r.artistName || null;
  if (!titulo || !artista) return null; // podcasts, anuncios, etc.
  return {
    titulo,
    artista,
    album: r.master_metadata_album_album_name || r.albumName || null,
    ms: Number(r.ms_played ?? r.msPlayed ?? 0) || 0,
    fecha: r.ts || r.endTime || null,
  };
}

// Construye los tops (artistas, álbumes, canciones) en el mismo formato
// interno que usan los juegos, ordenados de más a menos escuchado.
// Función pura: se puede probar con node sin navegador.
export function procesarHistorial(registros) {
  const limpios = registros.map(normalizarRegistro).filter(Boolean);
  if (!limpios.length) {
    throw new Error('No se encontraron canciones en ese historial. ¿Es el fichero de historial de Spotify (StreamingHistory o endsong)?');
  }
  const conTiempo = limpios.filter((r) => r.ms >= MS_MINIMO);
  const escuchas = conTiempo.length >= 50 ? conTiempo : limpios;

  const porArtista = new Map();
  const porCancion = new Map();
  const porAlbum = new Map();
  let msTotal = 0;
  let primera = null;
  let ultima = null;
  for (const r of escuchas) {
    msTotal += r.ms;
    if (r.fecha) {
      if (!primera || r.fecha < primera) primera = r.fecha;
      if (!ultima || r.fecha > ultima) ultima = r.fecha;
    }
    const a = porArtista.get(r.artista) || { nombre: r.artista, reproducciones: 0, ms: 0 };
    a.reproducciones++; a.ms += r.ms; porArtista.set(r.artista, a);

    const claveCancion = `${r.titulo}|${r.artista}`;
    const c = porCancion.get(claveCancion) ||
      { titulo: r.titulo, artista: r.artista, album: r.album, anio: null, reproducciones: 0, ms: 0 };
    c.reproducciones++; c.ms += r.ms; porCancion.set(claveCancion, c);

    if (r.album) {
      const claveAlbum = `${r.album}|${r.artista}`;
      const al = porAlbum.get(claveAlbum) ||
        { nombre: r.album, artista: r.artista, anio: null, reproducciones: 0, ms: 0, cancionesPorTitulo: new Map() };
      al.reproducciones++; al.ms += r.ms;
      al.cancionesPorTitulo.set(r.titulo, (al.cancionesPorTitulo.get(r.titulo) || 0) + 1);
      porAlbum.set(claveAlbum, al);
    }
  }

  // Orden: primero por nº de escuchas, a igualdad por tiempo total.
  const ordenar = (lista) => lista.sort((x, y) => y.reproducciones - x.reproducciones || y.ms - x.ms);

  const artistas = ordenar([...porArtista.values()]).slice(0, MAX_ARTISTAS).map((a) => ({
    nombre: a.nombre,
    generos: [],
    decada: null,
    pais: null,
    // «Oyentes» del juego 1 = tus escuchas de ese artista, como en ListenBrainz.
    oyentes: a.reproducciones,
    reproducciones: a.reproducciones,
  }));

  const canciones = ordenar([...porCancion.values()]).slice(0, MAX_CANCIONES)
    .map(({ ms, ...c }) => c);

  // Álbumes candidatos: con al menos 2 canciones conocidas (pistas del juego 2).
  const albumes = ordenar([...porAlbum.values()])
    .map((al) => ({
      nombre: al.nombre,
      artista: al.artista,
      anio: null, // lo completa iTunes en el juego, como en otras fuentes
      reproducciones: al.reproducciones,
      canciones: [...al.cancionesPorTitulo.entries()]
        .sort((x, y) => y[1] - x[1])
        .map(([titulo]) => titulo)
        .slice(0, 8),
    }))
    .filter((al) => al.canciones.length >= 2)
    .slice(0, MAX_ALBUMES);

  if (artistas.length < 5 || canciones.length < 5) {
    throw new Error(
      'Ese historial trae muy pocas canciones distintas para montar los retos ' +
      `(artistas: ${artistas.length}, canciones: ${canciones.length}). ` +
      'Prueba con el historial extendido o escucha más música.',
    );
  }
  // Ojo: el formato de cuenta (StreamingHistory) no trae el álbum de cada
  // canción, así que `albumes` puede venir vacío: se completa después con
  // iTunes (ver completarAlbumes) antes de guardar.

  return {
    artistas,
    albumes,
    canciones,
    resumen: {
      escuchas: escuchas.length,
      horas: Math.round(msTotal / 3600000),
      artistasDistintos: porArtista.size,
      desde: primera ? primera.slice(0, 10) : null,
      hasta: ultima ? ultima.slice(0, 10) : null,
      importadoEl: new Date().toISOString().slice(0, 10),
    },
  };
}

// Completa los álbumes cuando el historial no los trae (StreamingHistory):
// pregunta a iTunes el álbum de tus canciones top y agrupa. `buscar` se
// inyecta (buscarCancion de itunes.js) para poder probarlo sin red.
export async function completarAlbumes(datos, buscar) {
  if (datos.albumes.length >= 3) return datos;
  const candidatas = datos.canciones.slice(0, 30);
  const porAlbum = new Map();
  // En tandas de 5 para no saturar la API de iTunes (~20/min orientativo).
  for (let i = 0; i < candidatas.length; i += 5) {
    const tanda = candidatas.slice(i, i + 5);
    const resultados = await Promise.all(
      tanda.map((c) => buscar(c.artista, c.titulo).catch(() => null)),
    );
    tanda.forEach((cancion, j) => {
      const info = resultados[j];
      if (!info?.album) return;
      cancion.album = cancion.album || info.album;
      cancion.anio = cancion.anio || info.anio;
      const clave = `${info.album}|${cancion.artista}`;
      const al = porAlbum.get(clave) || {
        nombre: info.album, artista: cancion.artista, anio: info.anio,
        portada: info.portada, reproducciones: 0, canciones: [],
      };
      al.reproducciones += cancion.reproducciones || 0;
      if (!al.canciones.includes(cancion.titulo)) al.canciones.push(cancion.titulo);
      porAlbum.set(clave, al);
    });
  }
  const albumes = [...porAlbum.values()]
    .filter((al) => al.canciones.length >= 2)
    .sort((a, b) => b.reproducciones - a.reproducciones)
    .slice(0, MAX_ALBUMES);
  if (albumes.length < 3) {
    throw new Error(
      'No se pudieron reconstruir tus álbumes desde ese historial. ' +
      'Prueba con el historial extendido (endsong), que sí trae el álbum de cada canción.',
    );
  }
  return { ...datos, albumes };
}

// --- Guardado en localStorage (solo el resumen agregado) -------------------

export function guardarHistorial(datos) {
  let texto = JSON.stringify(datos);
  // Si aun así ocupa demasiado, se recortan los tops hasta que quepa.
  let recorte = datos;
  while (texto.length > MAX_BYTES_RESUMEN && recorte.artistas.length > 20) {
    recorte = {
      ...recorte,
      artistas: recorte.artistas.slice(0, Math.floor(recorte.artistas.length / 2)),
      albumes: recorte.albumes.slice(0, Math.floor(recorte.albumes.length / 2)),
      canciones: recorte.canciones.slice(0, Math.floor(recorte.canciones.length / 2)),
    };
    texto = JSON.stringify(recorte);
  }
  try {
    localStorage.setItem(CLAVE, texto);
  } catch {
    throw new Error('No cabe el resumen en el almacenamiento del navegador. Borra datos de otros sitios o prueba con un historial más corto.');
  }
  return recorte;
}

export function leerHistorial() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE));
    return datos?.artistas?.length ? datos : null;
  } catch {
    return null;
  }
}

export function borrarHistorial() {
  localStorage.removeItem(CLAVE);
}
