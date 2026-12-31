import { useEffect, useRef, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { buscarCancion } from '../services/itunes.js';
import { buscarCancionDeezer } from '../services/deezer.js';
import { DIFICULTADES, etiquetaCompartir } from '../utils/dificultad.js';
import BotonPista from '../components/BotonPista.jsx';

// Juego 3: adivinar la canción escuchando fragmentos cada vez más largos.
// Ronda e intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoCancion({ canciones, objetivo, fecha, claveProgreso, alTerminar, dificultad = 'normal' }) {
  const config = DIFICULTADES[dificultad] || DIFICULTADES.normal;
  // Tiempo de escucha por ronda según dificultad, estilo Heardle.
  const SEGUNDOS = config.segundosCancion;
  const guardado = leerProgreso(claveProgreso, objetivo.titulo);
  const [ronda, setRonda] = useState(guardado?.ronda || 0);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [preview, setPreview] = useState(null);
  const [errorAudio, setErrorAudio] = useState('');
  const [sonando, setSonando] = useState(false);
  const audioRef = useRef(null);
  const ganado = intentos.some((i) => i?.titulo && normalizar(i.titulo) === normalizar(objetivo.titulo));
  const pistasCompradas = intentos.filter((i) => i?.pista).map((i) => i.pista);
  const terminado = ganado || ronda >= SEGUNDOS.length;

  useEffect(() => {
    // Preview de 30s: la de Spotify si viene con la canción; si no,
    // iTunes (CORS ok) y, como reserva, Deezer vía JSONP.
    (async () => {
      try {
        if (objetivo.preview) {
          setPreview(objetivo.preview);
          return;
        }
        const r = (await buscarCancion(objetivo.artista, objetivo.titulo)) ||
          (await buscarCancionDeezer(objetivo.artista, objetivo.titulo));
        if (r?.preview) setPreview(r.preview);
        else setErrorAudio('No se encontró preview para esta canción; juega con las pistas de texto.');
      } catch {
        setErrorAudio('No se pudo cargar el audio; juega con las pistas de texto.');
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
    `es de ${objetivo.artista}`,
    objetivo.album ? `está en el álbum «${objetivo.album}»` : `el título tiene ${objetivo.titulo.length} caracteres`,
  ];
  const puedeComprar = !terminado && pistasCompradas.length < config.maxPistas && ronda + 1 < SEGUNDOS.length;
  function comprarPista() {
    if (puedeComprar) avanzar({ pista: textosPista[pistasCompradas.length] });
  }

  const emojis = intentos.map((i) => (!i ? '⏭️' : i.pista ? '💡' : normalizar(i.titulo) === normalizar(objetivo.titulo) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono cancion"><Icono nombre="cancion" clase="icono-oscuro" /></span>
        Canción del día
      </h2>
      <p className="descripcion-juego">Escucha el fragmento y adivina. Cada fallo o salto te da más segundos.</p>
      <div className="barra-tiempo" aria-label={`Ronda ${Math.min(ronda + 1, SEGUNDOS.length)} de ${SEGUNDOS.length}`}>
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
            {sonando ? 'Sonando…' : `Escuchar ${SEGUNDOS[Math.min(ronda, SEGUNDOS.length - 1)]}s`}
          </button>
        </>
      ) : (
        <p className="aviso">
          <Icono nombre={errorAudio ? 'aviso' : 'cargando'} clase={`icono-verde ${errorAudio ? '' : 'girando'}`} />
          {errorAudio || 'Cargando preview…'}
        </p>
      )}
      {ronda >= 2 && !terminado && (
        <p className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> Pista: el artista empieza por «{objetivo.artista[0]}».
        </p>
      )}
      {ronda >= 4 && !terminado && (
        <p className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> Pista: es de {objetivo.artista}.
        </p>
      )}
      <BotonPista
        pistas={[]}
        maxPistas={config.maxPistas}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistasCompradas.length === 0 ? 'el artista' : 'el álbum'}
      />
      <Autocompletar
        opciones={canciones.map((c) => ({ etiqueta: `${c.titulo} — ${c.artista}`, valor: c }))}
        alElegir={(c) => !terminado && avanzar(c)}
        placeholder="Escribe una canción…"
        desactivado={terminado}
      />
      {!terminado && (
        <button type="button" className="boton" onClick={() => avanzar(null)}>
          <Icono nombre="saltar" clase="icono-claro" /> Saltar (+tiempo)
        </button>
      )}
      {intentos.length > 0 && (
        <ul className="intentos">
          {intentos.map((i, n) => {
            if (!i) {
              return (
                <li key={n}>
                  <Icono nombre="saltar" clase="icono-suave" /> Saltada
                </li>
              );
            }
            if (i.pista) {
              return (
                <li key={n}>
                  <Icono nombre="pista" clase="icono-amarillo" /> Pista comprada: {i.pista}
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
          <p>{ganado ? '¡Correcto!' : 'No ha podido ser.'} Era «{objetivo.titulo}» de {objetivo.artista}.</p>
          <Compartir texto={`daily-music 🎧 ${fecha}${etiquetaCompartir(dificultad, pistasCompradas.length)}\n${ganado ? intentos.length : 'X'}/${SEGUNDOS.length} ${emojis}`} />
        </div>
      )}
    </section>
  );
}
