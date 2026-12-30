import { useEffect, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import { normalizar } from '../utils/semilla.js';
import { buscarAlbum } from '../services/itunes.js';

const MAX_INTENTOS = 6;

// Juego 2: adivinar el álbum a partir de una canción que está dentro.
// Cada fallo desbloquea una pista: otra canción, año/artista, portada más clara.
export default function JuegoAlbum({ albumes, objetivo, fecha, alTerminar }) {
  const [intentos, setIntentos] = useState([]);
  const [portada, setPortada] = useState(objetivo.portada || null);
  const [anio, setAnio] = useState(objetivo.anio || null);
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  const terminado = ganado || intentos.length >= MAX_INTENTOS;
  const pistas = intentos.length; // nº de pistas desbloqueadas

  useEffect(() => {
    // Portada y año desde iTunes si Last.fm/demo no los traen.
    if (!portada || !anio) {
      buscarAlbum(objetivo.artista, objetivo.nombre)
        .then((r) => {
          if (r?.portada) setPortada(r.portada);
          if (r?.anio) setAnio(r.anio);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objetivo]);

  function intentar(album) {
    if (terminado || intentos.some((i) => i.nombre === album.nombre)) return;
    const nuevos = [...intentos, album];
    setIntentos(nuevos);
    const acierto = normalizar(album.nombre) === normalizar(objetivo.nombre);
    if (acierto || nuevos.length >= MAX_INTENTOS) alTerminar(acierto, nuevos.length);
  }

  const desenfoque = terminado ? 0 : Math.max(0, 24 - pistas * 6);
  const emojis = intentos.map((i) => (normalizar(i.nombre) === normalizar(objetivo.nombre) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta">
      <h2>💿 Álbum del día</h2>
      <p>Esta canción está dentro del álbum. ¿Cuál es?</p>
      <ul className="pistas">
        <li>🎵 «{objetivo.canciones[0]}»</li>
        {pistas >= 1 && objetivo.canciones[1] && <li>🎵 También contiene «{objetivo.canciones[1]}»</li>}
        {pistas >= 2 && <li>🗓️ Año: {anio || 'desconocido'} · Artista: {objetivo.artista[0]}…</li>}
        {pistas >= 3 && objetivo.canciones[2] && <li>🎵 Y también «{objetivo.canciones[2]}»</li>}
        {pistas >= 4 && <li>🎤 Artista: {objetivo.artista}</li>}
      </ul>
      {portada && (
        <img
          className="portada"
          src={portada}
          alt="Portada desenfocada del álbum del día"
          style={{ filter: `blur(${desenfoque}px)` }}
        />
      )}
      <Autocompletar
        opciones={albumes.map((a) => ({ etiqueta: `${a.nombre} — ${a.artista}`, valor: a }))}
        alElegir={intentar}
        placeholder="Escribe un álbum…"
        desactivado={terminado}
      />
      {intentos.length > 0 && (
        <ul className="intentos">
          {intentos.map((i, n) => (
            <li key={n}>{normalizar(i.nombre) === normalizar(objetivo.nombre) ? '🟩' : '⬛'} {i.nombre}</li>
          ))}
        </ul>
      )}
      {terminado && (
        <>
          <p>{ganado ? '¡Correcto! 🎉' : 'No ha podido ser.'} Era «{objetivo.nombre}» de {objetivo.artista}.</p>
          <Compartir texto={`daily-music 💿 ${fecha}\n${ganado ? intentos.length : 'X'}/${MAX_INTENTOS} ${emojis}`} />
        </>
      )}
    </section>
  );
}
