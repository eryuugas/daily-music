import { useEffect, useRef, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import { normalizar } from '../utils/semilla.js';
import { buscarCancion } from '../services/itunes.js';
import { buscarCancionDeezer } from '../services/deezer.js';

const SEGUNDOS = [1, 2, 4, 8, 16]; // tiempo de escucha por ronda, estilo Heardle

// Juego 3: adivinar la canción escuchando fragmentos cada vez más largos.
export default function JuegoCancion({ canciones, objetivo, fecha, alTerminar }) {
  const [ronda, setRonda] = useState(0);
  const [intentos, setIntentos] = useState([]);
  const [preview, setPreview] = useState(null);
  const [errorAudio, setErrorAudio] = useState('');
  const audioRef = useRef(null);
  const ganado = intentos.some((i) => i && normalizar(i.titulo) === normalizar(objetivo.titulo));
  const terminado = ganado || ronda >= SEGUNDOS.length;

  useEffect(() => {
    // Preview de 30s: primero iTunes (CORS ok), si no, Deezer vía JSONP.
    (async () => {
      try {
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
    audio.currentTime = 0;
    audio.play();
    setTimeout(() => audio.pause(), SEGUNDOS[Math.min(ronda, SEGUNDOS.length - 1)] * 1000);
  }

  function avanzar(intento) {
    const nuevos = [...intentos, intento];
    setIntentos(nuevos);
    const acierto = intento && normalizar(intento.titulo) === normalizar(objetivo.titulo);
    const nuevaRonda = ronda + 1;
    setRonda(nuevaRonda);
    if (acierto || nuevaRonda >= SEGUNDOS.length) alTerminar(Boolean(acierto), nuevos.length);
  }

  const emojis = intentos.map((i) => (!i ? '⏭️' : normalizar(i.titulo) === normalizar(objetivo.titulo) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta">
      <h2>🎧 Canción del día</h2>
      <p>Escucha el fragmento y adivina. Cada fallo o salto te da más segundos.</p>
      <div className="barra-tiempo">
        {SEGUNDOS.map((s, i) => (
          <span key={s} className={i <= ronda ? 'activo' : ''}>{s}s</span>
        ))}
      </div>
      {preview ? (
        <>
          <audio ref={audioRef} src={preview} preload="auto" />
          <button type="button" className="boton principal" onClick={reproducir} disabled={terminado}>
            ▶️ Escuchar {SEGUNDOS[Math.min(ronda, SEGUNDOS.length - 1)]}s
          </button>
        </>
      ) : (
        <p className="aviso">{errorAudio || 'Cargando preview…'}</p>
      )}
      {ronda >= 2 && !terminado && <p className="pista-texto">Pista: el artista empieza por «{objetivo.artista[0]}».</p>}
      {ronda >= 4 && !terminado && <p className="pista-texto">Pista: es de {objetivo.artista}.</p>}
      <Autocompletar
        opciones={canciones.map((c) => ({ etiqueta: `${c.titulo} — ${c.artista}`, valor: c }))}
        alElegir={(c) => !terminado && avanzar(c)}
        placeholder="Escribe una canción…"
        desactivado={terminado}
      />
      {!terminado && (
        <button type="button" className="boton" onClick={() => avanzar(null)}>
          Saltar (+tiempo) ⏭️
        </button>
      )}
      {intentos.length > 0 && (
        <ul className="intentos">
          {intentos.map((i, n) => (
            <li key={n}>{!i ? '⏭️ Saltada' : `${normalizar(i.titulo) === normalizar(objetivo.titulo) ? '🟩' : '⬛'} ${i.titulo}`}</li>
          ))}
        </ul>
      )}
      {terminado && (
        <>
          <p>{ganado ? '¡Correcto! 🎉' : 'No ha podido ser.'} Era «{objetivo.titulo}» de {objetivo.artista}.</p>
          <Compartir texto={`daily-music 🎧 ${fecha}\n${ganado ? intentos.length : 'X'}/${SEGUNDOS.length} ${emojis}`} />
        </>
      )}
    </section>
  );
}
