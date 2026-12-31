import { useEffect, useRef, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { buscarCancion } from '../services/itunes.js';
import { buscarCancionDeezer } from '../services/deezer.js';
import { MAX_PISTAS, SEGUNDOS_CANCION, etiquetaPistas } from '../utils/reglas.js';
import { useIdioma } from '../i18n/Idioma.jsx';
import BotonPista from '../components/BotonPista.jsx';

// Juego 3: adivinar la canción escuchando fragmentos cada vez más largos.
// Ronda e intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoCancion({ canciones, objetivo, fecha, claveProgreso, alTerminar }) {
  const { t } = useIdioma();
  const SEGUNDOS = SEGUNDOS_CANCION;
  const guardado = leerProgreso(claveProgreso, objetivo.titulo);
  const [ronda, setRonda] = useState(guardado?.ronda || 0);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [preview, setPreview] = useState(null);
  // Estado del audio: 'cargando' | 'ok' | 'sin-preview' | 'error'
  // (el mensaje se traduce al pintar, no al cargar).
  const [estadoAudio, setEstadoAudio] = useState('cargando');
  const [sonando, setSonando] = useState(false);
  const audioRef = useRef(null);
  const ganado = intentos.some((i) => i?.titulo && normalizar(i.titulo) === normalizar(objetivo.titulo));
  const pistasCompradas = intentos.filter((i) => i?.pista).map((i) => i.pista);
  const terminado = ganado || ronda >= SEGUNDOS.length;

  useEffect(() => {
    // Preview de 30s: iTunes (CORS ok) y, como reserva, Deezer vía JSONP.
    (async () => {
      try {
        const r = (await buscarCancion(objetivo.artista, objetivo.titulo)) ||
          (await buscarCancionDeezer(objetivo.artista, objetivo.titulo));
        if (r?.preview) {
          setPreview(r.preview);
          setEstadoAudio('ok');
        } else setEstadoAudio('sin-preview');
      } catch {
        setEstadoAudio('error');
      }
    })();
  }, [objetivo]);

  function reproducir() {
    const audio = audioRef.current;
    if (!audio || !preview) return;
    const segundos = SEGUNDOS[Math.min(ronda, SEGUNDOS.length - 1)];
    audio.currentTime = 0;
    audio.play();
    setSonando(true);
    setTimeout(() => {
      audio.pause();
      setSonando(false);
    }, segundos * 1000);
  }

  function avanzar(intento) {
    const nuevos = [...intentos, intento];
    const nuevaRonda = ronda + 1;
    setIntentos(nuevos);
    setRonda(nuevaRonda);
    guardarProgreso(claveProgreso, objetivo.titulo, { intentos: nuevos, ronda: nuevaRonda });
    const acierto = intento?.titulo && normalizar(intento.titulo) === normalizar(objetivo.titulo);
    if (acierto || nuevaRonda >= SEGUNDOS.length) {
      alTerminar(Boolean(acierto), nuevos.length, {
        intentosReales: nuevos.filter((i) => i?.titulo).length,
        pistas: nuevos.filter((i) => i?.pista).length,
        maxIntentos: SEGUNDOS.length,
      });
    }
  }

  // Pistas comprables: consumen una ronda. 1ª el artista, 2ª el álbum.
  const textosPista = [
    t('pistaCancionArtista', { artista: objetivo.artista }),
    objetivo.album
      ? t('pistaCancionAlbum', { album: objetivo.album })
      : t('pistaCancionLongitud', { n: objetivo.titulo.length }),
  ];
  const puedeComprar = !terminado && pistasCompradas.length < MAX_PISTAS && ronda + 1 < SEGUNDOS.length;
  function comprarPista() {
    if (puedeComprar) avanzar({ pista: textosPista[pistasCompradas.length] });
  }

  const emojis = intentos.map((i) => (!i ? '⏭️' : i.pista ? '💡' : normalizar(i.titulo) === normalizar(objetivo.titulo) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono cancion"><Icono nombre="cancion" clase="icono-oscuro" /></span>
        {t('cancionTitulo')}
      </h2>
      <p className="descripcion-juego">{t('cancionDescripcionJuego')}</p>
      <div className="barra-tiempo" aria-label={t('rondaDe', { n: Math.min(ronda + 1, SEGUNDOS.length), max: SEGUNDOS.length })}>
        {SEGUNDOS.map((s, i) => (
          <span key={s} className={i < ronda ? 'usado' : i === ronda ? 'activo' : ''}>{s}s</span>
        ))}
      </div>
      {preview ? (
        <>
          <audio ref={audioRef} src={preview} preload="auto" />
          <button
            type="button"
            className={`boton principal boton-escuchar ${sonando ? 'sonando' : ''}`}
            onClick={reproducir}
            disabled={terminado}
          >
            <Icono nombre={sonando ? 'ondas' : 'reproducir'} clase="icono-oscuro" />
            {sonando ? t('sonando') : t('escuchar', { segundos: SEGUNDOS[Math.min(ronda, SEGUNDOS.length - 1)] })}
          </button>
        </>
      ) : (
        <p className="aviso">
          <Icono
            nombre={estadoAudio === 'cargando' ? 'cargando' : 'aviso'}
            clase={`icono-verde ${estadoAudio === 'cargando' ? 'girando' : ''}`}
          />
          {estadoAudio === 'cargando' ? t('cargandoPreview')
            : estadoAudio === 'sin-preview' ? t('sinPreview')
            : t('errorAudio')}
        </p>
      )}
      {ronda >= 2 && !terminado && (
        <p className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> {t('pistaArtistaEmpieza', { letra: objetivo.artista[0] })}
        </p>
      )}
      {ronda >= 4 && !terminado && (
        <p className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> {t('pistaEsDe', { artista: objetivo.artista })}
        </p>
      )}
      <BotonPista
        pistas={[]}
        maxPistas={MAX_PISTAS}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistasCompradas.length === 0 ? t('pistaElArtista') : t('pistaElAlbum')}
      />
      <Autocompletar
        opciones={canciones.map((c) => ({ etiqueta: `${c.titulo} — ${c.artista}`, valor: c }))}
        alElegir={(c) => !terminado && avanzar(c)}
        placeholder={t('escribeCancion')}
        desactivado={terminado}
      />
      {!terminado && (
        <button type="button" className="boton" onClick={() => avanzar(null)}>
          <Icono nombre="saltar" clase="icono-claro" /> {t('saltar')}
        </button>
      )}
      {intentos.length > 0 && (
        <ul className="intentos">
          {intentos.map((i, n) => {
            if (!i) {
              return (
                <li key={n}>
                  <Icono nombre="saltar" clase="icono-suave" /> {t('saltada')}
                </li>
              );
            }
            if (i.pista) {
              return (
                <li key={n}>
                  <Icono nombre="pista" clase="icono-amarillo" /> {t('pistaComprada', { pista: i.pista })}
                </li>
              );
            }
            const acierto = normalizar(i.titulo) === normalizar(objetivo.titulo);
            return (
              <li key={n} className={acierto ? 'acierto' : ''}>
                <Icono nombre={acierto ? 'acierto' : 'fallo'} clase={acierto ? 'icono-verde' : 'icono-rojo'} />
                {i.titulo}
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
            {t('eraAlbumCancion', { titulo: objetivo.titulo, artista: objetivo.artista })}
          </p>
          <Compartir texto={`daily-music 🎧 ${fecha}${etiquetaPistas(pistasCompradas.length)}\n${ganado ? intentos.length : 'X'}/${SEGUNDOS.length} ${emojis}`} />
        </div>
      )}
    </section>
  );
}
