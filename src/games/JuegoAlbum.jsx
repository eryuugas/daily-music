import { useEffect, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { buscarAlbum } from '../services/itunes.js';

const MAX_INTENTOS = 6;

// Juego 2: adivinar el álbum a partir de una canción que está dentro.
// Cada fallo desbloquea una pista: otra canción, año/artista, portada más clara.
// Los intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoAlbum({ albumes, objetivo, fecha, claveProgreso, alTerminar }) {
  const [intentos, setIntentos] = useState(
    () => leerProgreso(claveProgreso, objetivo.nombre)?.intentos || [],
  );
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
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos: nuevos });
    const acierto = normalizar(album.nombre) === normalizar(objetivo.nombre);
    if (acierto || nuevos.length >= MAX_INTENTOS) alTerminar(acierto, nuevos.length);
  }

  const desenfoque = terminado ? 0 : Math.max(0, 24 - pistas * 6);
  const emojis = intentos.map((i) => (normalizar(i.nombre) === normalizar(objetivo.nombre) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono album"><Icono nombre="album" clase="icono-oscuro" /></span>
        Álbum del día
      </h2>
      <p className="descripcion-juego">Esta canción está dentro del álbum. ¿Cuál es?</p>
      <p className="contador-intentos">Intento {Math.min(intentos.length + 1, MAX_INTENTOS)} de {MAX_INTENTOS}</p>
      <ul className="pistas">
        <li><Icono nombre="musica" clase="icono-verde" /> «{objetivo.canciones[0]}»</li>
        {pistas >= 1 && objetivo.canciones[1] && (
          <li><Icono nombre="musica" clase="icono-verde" /> También contiene «{objetivo.canciones[1]}»</li>
        )}
        {pistas >= 2 && (
          <li>
            <Icono nombre="calendario" clase="icono-verde" /> Año: {anio || 'desconocido'} · Artista: {objetivo.artista[0]}…
          </li>
        )}
        {pistas >= 3 && objetivo.canciones[2] && (
          <li><Icono nombre="musica" clase="icono-verde" /> Y también «{objetivo.canciones[2]}»</li>
        )}
        {pistas >= 4 && (
          <li><Icono nombre="artista" clase="icono-verde" /> Artista: {objetivo.artista}</li>
        )}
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
          {intentos.map((i, n) => {
            const acierto = normalizar(i.nombre) === normalizar(objetivo.nombre);
            return (
              <li key={n} className={acierto ? 'acierto' : ''}>
                <Icono nombre={acierto ? 'acierto' : 'fallo'} clase={acierto ? 'icono-verde' : 'icono-rojo'} />
                {i.nombre}
              </li>
            );
          })}
        </ul>
      )}
      {terminado && (
        <div className={`resultado ${ganado ? 'ganado' : 'perdido'}`}>
          <Icono nombre={ganado ? 'trofeo' : 'fallo'} clase={ganado ? 'icono-verde' : 'icono-rojo'} />
          <p>{ganado ? '¡Correcto!' : 'No ha podido ser.'} Era «{objetivo.nombre}» de {objetivo.artista}.</p>
          <Compartir texto={`daily-music 💿 ${fecha}\n${ganado ? intentos.length : 'X'}/${MAX_INTENTOS} ${emojis}`} />
        </div>
      )}
    </section>
  );
}
