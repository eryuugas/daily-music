import { useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import { normalizar } from '../utils/semilla.js';

const MAX_INTENTOS = 8;

// Compara un intento con el objetivo y devuelve el estado de cada celda.
function comparar(intento, objetivo) {
  const generoComun = (intento.generos || []).some((g) => (objetivo.generos || []).includes(g));
  const flecha = (a, b) => (a == null || b == null || a === b ? '' : b > a ? ' ⬆️' : ' ⬇️');
  return [
    { texto: intento.nombre, estado: normalizar(intento.nombre) === normalizar(objetivo.nombre) ? 'verde' : 'gris' },
    {
      texto: (intento.generos || []).slice(0, 2).join(', ') || '—',
      estado: generoComun ? (intento.generos?.[0] === objetivo.generos?.[0] ? 'verde' : 'amarillo') : 'gris',
    },
    {
      texto: intento.decada ? `${intento.decada}s${flecha(intento.decada, objetivo.decada)}` : '—',
      estado: intento.decada && intento.decada === objetivo.decada ? 'verde' : 'gris',
    },
    {
      texto: intento.oyentes ? `${Intl.NumberFormat('es', { notation: 'compact' }).format(intento.oyentes)}${flecha(intento.oyentes, objetivo.oyentes)}` : '—',
      estado: intento.oyentes && objetivo.oyentes && Math.abs(Math.log10(intento.oyentes / objetivo.oyentes)) < 0.3 ? 'amarillo' : 'gris',
    },
    {
      texto: intento.pais || '—',
      estado: intento.pais && intento.pais === objetivo.pais ? 'verde' : 'gris',
    },
  ];
}

// Juego 1: adivinar el artista del día estilo Wordle/Futbol11.
export default function JuegoArtista({ artistas, objetivo, fecha, alTerminar }) {
  const [intentos, setIntentos] = useState([]);
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  const terminado = ganado || intentos.length >= MAX_INTENTOS;

  function intentar(artista) {
    if (terminado || intentos.some((i) => i.nombre === artista.nombre)) return;
    const nuevos = [...intentos, artista];
    setIntentos(nuevos);
    const acierto = normalizar(artista.nombre) === normalizar(objetivo.nombre);
    if (acierto || nuevos.length >= MAX_INTENTOS) alTerminar(acierto, nuevos.length);
  }

  const filas = intentos.map((i) => comparar(i, objetivo));
  const emojis = filas
    .map((f) => f.map((c) => ({ verde: '🟩', amarillo: '🟨', gris: '⬛' })[c.estado]).join(''))
    .join('\n');

  return (
    <section className="tarjeta">
      <h2>🎤 Artista del día</h2>
      <p>Adivina el artista en {MAX_INTENTOS} intentos. Verde = acierto, amarillo = cerca, flechas = mayor/menor.</p>
      <Autocompletar
        opciones={artistas.map((a) => ({ etiqueta: a.nombre, valor: a }))}
        alElegir={intentar}
        placeholder="Escribe un artista…"
        desactivado={terminado}
      />
      <div className="rejilla" role="table" aria-label="Intentos">
        <div className="fila cabecera"><span>Artista</span><span>Género</span><span>Década</span><span>Oyentes</span><span>País</span></div>
        {filas.map((fila, i) => (
          <div className="fila" key={i}>
            {fila.map((celda, j) => (
              <span key={j} className={`celda ${celda.estado}`}>{celda.texto}</span>
            ))}
          </div>
        ))}
      </div>
      {terminado && (
        <>
          <p>{ganado ? `¡Correcto! Era ${objetivo.nombre} 🎉` : `Era ${objetivo.nombre}. Mañana más.`}</p>
          <Compartir texto={`daily-music 🎤 ${fecha}\n${ganado ? intentos.length : 'X'}/${MAX_INTENTOS}\n${emojis}`} />
        </>
      )}
    </section>
  );
}
