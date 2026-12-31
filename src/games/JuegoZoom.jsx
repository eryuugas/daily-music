import { useEffect, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import BotonPista from '../components/BotonPista.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { buscarAlbum } from '../services/itunes.js';
import { MAX_INTENTOS, MAX_PISTAS, etiquetaPistas } from '../utils/reglas.js';
import { ESCALAS_ZOOM, origenZoom } from '../utils/juegosNuevos.js';
import { useIdioma } from '../i18n/Idioma.jsx';

// Juego 5: Zoom de portada. La portada empieza muy ampliada (solo se ve
// un recorte) y se aleja con cada fallo. Si iTunes no tiene la portada,
// se juega con pistas de texto progresivas.
export default function JuegoZoom({ albumes, objetivo, fecha, claveProgreso, alTerminar }) {
  const { t } = useIdioma();
  const MAX = MAX_INTENTOS.zoom;
  const guardado = leerProgreso(claveProgreso, objetivo.nombre);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [pistasCompradas, setPistasCompradas] = useState(guardado?.pistas || []);
  const [portada, setPortada] = useState(objetivo.portada || null);
  const [sinPortada, setSinPortada] = useState(false);
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  const consumidos = intentos.length + pistasCompradas.length;
  const terminado = ganado || consumidos >= MAX;
  const origen = origenZoom(fecha);

  useEffect(() => {
    if (!portada) {
      buscarAlbum(objetivo.artista, objetivo.nombre)
        .then((r) => {
          if (r?.portada) setPortada(r.portada);
          else setSinPortada(true);
        })
        .catch(() => setSinPortada(true));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objetivo]);

  function intentar(album) {
    if (terminado || intentos.some((i) => i.nombre === album.nombre)) return;
    const nuevos = [...intentos, album];
    setIntentos(nuevos);
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos: nuevos, pistas: pistasCompradas });
    const acierto = normalizar(album.nombre) === normalizar(objetivo.nombre);
    const total = nuevos.length + pistasCompradas.length;
    if (acierto || total >= MAX) {
      alTerminar(acierto, total, {
        intentosReales: nuevos.length,
        pistas: pistasCompradas.length,
        maxIntentos: MAX,
      });
    }
  }

  // Pistas comprables: 1ª una canción del álbum, 2ª el artista.
  const textosPista = [
    t('pistaZoomCancion', { cancion: objetivo.canciones[0] }),
    t('pistaAlbumArtista', { artista: objetivo.artista }),
  ];
  const puedeComprar = !terminado && pistasCompradas.length < MAX_PISTAS && consumidos + 1 < MAX;
  function comprarPista() {
    if (!puedeComprar) return;
    const nuevas = [...pistasCompradas, textosPista[pistasCompradas.length]];
    setPistasCompradas(nuevas);
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos, pistas: nuevas });
  }

  const escala = terminado ? 1 : ESCALAS_ZOOM[Math.min(consumidos, ESCALAS_ZOOM.length - 1)];
  const emojis = intentos
    .map((i) => (normalizar(i.nombre) === normalizar(objetivo.nombre) ? '🟩' : '⬛'))
    .join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono zoom"><Icono nombre="zoom" clase="icono-oscuro" /></span>
        {t('zoomTitulo')}
      </h2>
      <p className="descripcion-juego">{t('zoomDescripcionJuego')}</p>
      <p className="contador-intentos">
        {t('intentoDe', { n: Math.min(consumidos + 1, MAX), max: MAX })}
      </p>

      {portada ? (
        <div className="zoom-marco">
          <img
            className="zoom-portada"
            src={portada}
            alt={t('zoomPortadaAlt')}
            style={{
              transform: `scale(${escala})`,
              transformOrigin: `${origen.x}% ${origen.y}%`,
            }}
          />
        </div>
      ) : (
        <div className="zoom-marco zoom-sin-portada" role="status">
          <Icono nombre={sinPortada ? 'album' : 'cargando'} clase={sinPortada ? 'icono-verde' : 'icono-verde girando'} />
          <p>{sinPortada ? t('zoomSinPortada') : t('cargandoPreview')}</p>
        </div>
      )}

      {/* Sin portada (o como ayuda), pistas de texto progresivas */}
      {(sinPortada || consumidos >= 3) && !terminado && (
        <ul className="pistas">
          <li>
            <Icono nombre="musica" clase="icono-verde" />{' '}
            {t('zoomPistaCancion', { cancion: objetivo.canciones[0] })}
          </li>
          {consumidos >= 2 && (
            <li>
              <Icono nombre="calendario" clase="icono-verde" />{' '}
              {t('anioYArtista', { anio: objetivo.anio || t('desconocido'), inicial: objetivo.artista[0] })}
            </li>
          )}
          {consumidos >= 4 && (
            <li>
              <Icono nombre="artista" clase="icono-verde" />{' '}
              {t('artistaEs', { artista: objetivo.artista })}
            </li>
          )}
        </ul>
      )}

      <BotonPista
        pistas={pistasCompradas}
        maxPistas={MAX_PISTAS}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistasCompradas.length === 0 ? t('pistaZoomQueCancion') : t('pistaElArtista')}
      />

      <Autocompletar
        opciones={albumes.map((a) => ({ etiqueta: `${a.nombre} — ${a.artista}`, valor: a }))}
        alElegir={intentar}
        placeholder={t('escribeAlbum')}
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
          <p>
            {ganado ? t('correcto') : t('noHaPodidoSer')}{' '}
            {t('eraAlbumCancion', { titulo: objetivo.nombre, artista: objetivo.artista })}
          </p>
          <Compartir
            texto={`daily-music 🔍 ${fecha}${etiquetaPistas(pistasCompradas.length)}\n${ganado ? consumidos : 'X'}/${MAX} ${emojis}`}
          />
        </div>
      )}
    </section>
  );
}
