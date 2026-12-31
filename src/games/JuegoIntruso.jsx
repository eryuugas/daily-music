import { useState } from 'react';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { MAX_INTENTOS, PUNTOS_INTRUSO, PUNTOS_PARA_GANAR_INTRUSO } from '../utils/reglas.js';
import { MOTIVOS_INTRUSO, puntuarIntruso } from '../utils/juegosNuevos.js';
import { traducirGenero, traducirPais } from '../i18n/textos.js';
import { useIdioma } from '../i18n/Idioma.jsx';

// Juego 6: El intruso. Tres rondas: en cada una, tres artistas comparten
// género, década o país y uno rompe el patrón. Hay que señalar al
// intruso y acertar el motivo: 1 punto por cada cosa, 6 en total.
export default function JuegoIntruso({ rondas, fecha, claveProgreso, alTerminar }) {
  const { t, idioma } = useIdioma();
  const MAX = MAX_INTENTOS.intruso;
  const objetivoId = rondas.map((r) => r.intruso.nombre).join('|');
  const guardado = leerProgreso(claveProgreso, objetivoId);
  const [respuestas, setRespuestas] = useState(guardado?.respuestas || []);
  const [elegido, setElegido] = useState(null);
  const [motivo, setMotivo] = useState(null);

  const rondaActual = Math.min(respuestas.length, MAX - 1);
  const terminado = respuestas.length >= MAX;
  const puntos = respuestas.reduce(
    (suma, r, i) => suma + puntuarIntruso(rondas[i], r.elegido, r.motivo).puntos,
    0,
  );
  const ganado = terminado && puntos >= PUNTOS_PARA_GANAR_INTRUSO;

  // Texto del valor compartido según motivo e idioma.
  const textoValor = (ronda) => {
    if (ronda.motivo === 'genero') return traducirGenero(ronda.valorCompartido, idioma);
    if (ronda.motivo === 'decada') return `${ronda.valorCompartido}s`;
    return traducirPais(ronda.valorCompartido, idioma);
  };

  function confirmar() {
    if (terminado || !elegido || !motivo) return;
    const nuevas = [...respuestas, { elegido, motivo }];
    setRespuestas(nuevas);
    setElegido(null);
    setMotivo(null);
    guardarProgreso(claveProgreso, objetivoId, { respuestas: nuevas });
    if (nuevas.length >= MAX) {
      const total = nuevas.reduce(
        (suma, r, i) => suma + puntuarIntruso(rondas[i], r.elegido, r.motivo).puntos,
        0,
      );
      alTerminar(total >= PUNTOS_PARA_GANAR_INTRUSO, MAX, {
        intentosReales: MAX,
        pistas: 0,
        maxIntentos: MAX,
        puntos: total,
        maxPuntos: PUNTOS_INTRUSO,
      });
    }
  }

  const emojis = respuestas
    .map((r, i) => {
      const p = puntuarIntruso(rondas[i], r.elegido, r.motivo).puntos;
      return p === 2 ? '🟩' : p === 1 ? '🟨' : '⬛';
    })
    .join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono intruso"><Icono nombre="intruso" clase="icono-oscuro" /></span>
        {t('intrusoTitulo')}
      </h2>
      <p className="descripcion-juego">{t('intrusoDescripcionJuego')}</p>
      <p className="contador-intentos">
        {terminado
          ? t('intrusoPuntos', { puntos, max: PUNTOS_INTRUSO })
          : `${t('rondaDe', { n: rondaActual + 1, max: MAX })} · ${t('intrusoPuntos', { puntos, max: PUNTOS_INTRUSO })}`}
      </p>

      {/* Resumen de rondas ya jugadas */}
      {respuestas.map((r, i) => {
        const ronda = rondas[i];
        const p = puntuarIntruso(ronda, r.elegido, r.motivo);
        return (
          <p key={i} className={`intruso-resumen ${p.puntos === 2 ? 'pleno' : ''}`}>
            <Icono
              nombre={p.puntos === 2 ? 'acierto' : p.puntos === 1 ? 'pista' : 'fallo'}
              clase={p.puntos === 2 ? 'icono-verde' : p.puntos === 1 ? 'icono-amarillo' : 'icono-rojo'}
            />
            <span>
              {t('intrusoResumen', {
                ronda: i + 1,
                intruso: ronda.intruso.nombre,
                motivo: t(`motivo.${ronda.motivo}`),
                valor: textoValor(ronda),
                puntos: p.puntos,
              })}
            </span>
          </p>
        );
      })}

      {!terminado && (
        <>
          <div className="intruso-opciones" role="radiogroup" aria-label={t('intrusoQuien')}>
            {rondas[rondaActual].artistas.map((artista) => (
              <button
                key={artista.nombre}
                type="button"
                role="radio"
                aria-checked={elegido === artista.nombre}
                className={`intruso-opcion ${elegido === artista.nombre ? 'elegido' : ''}`}
                onClick={() => setElegido(artista.nombre)}
              >
                <Icono nombre="artista" clase="icono-verde" />
                <span>{artista.nombre}</span>
              </button>
            ))}
          </div>
          <p className="intruso-pregunta">{t('intrusoPorQue')}</p>
          <div className="selector-opciones" role="radiogroup" aria-label={t('intrusoPorQue')}>
            {MOTIVOS_INTRUSO.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={motivo === m}
                className={`boton boton-mini ${motivo === m ? 'principal' : ''}`}
                onClick={() => setMotivo(m)}
              >
                {t(`motivo.${m}`)}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="boton principal"
            onClick={confirmar}
            disabled={!elegido || !motivo}
          >
            <Icono nombre="acierto" clase="icono-oscuro" /> {t('confirmarRespuesta')}
          </button>
        </>
      )}

      {terminado && (
        <div className={`resultado ${ganado ? 'ganado' : 'perdido'}`}>
          <Icono nombre={ganado ? 'trofeo' : 'fallo'} clase={ganado ? 'icono-verde' : 'icono-rojo'} />
          <p>
            {ganado
              ? t('intrusoGanado', { puntos, max: PUNTOS_INTRUSO })
              : t('intrusoPerdido', { puntos, max: PUNTOS_INTRUSO })}
          </p>
          <Compartir texto={`daily-music 🕵️ ${fecha}\n${puntos}/${PUNTOS_INTRUSO} ${emojis}`} />
        </div>
      )}
    </section>
  );
}
