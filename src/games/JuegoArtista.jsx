import { useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { DIFICULTADES, etiquetaCompartir } from '../utils/dificultad.js';
import BotonPista from '../components/BotonPista.jsx';

// Compara un intento con el objetivo y devuelve el estado de cada celda.
// La flecha indica si el objetivo es mayor ('arriba') o menor ('abajo').
function comparar(intento, objetivo) {
  const generoComun = (intento.generos || []).some((g) => (objetivo.generos || []).includes(g));
  const flecha = (a, b) => (a == null || b == null || a === b ? '' : b > a ? 'arriba' : 'abajo');
  return [
    { texto: intento.nombre, estado: normalizar(intento.nombre) === normalizar(objetivo.nombre) ? 'verde' : 'gris' },
    {
      texto: (intento.generos || []).slice(0, 2).join(', ') || '—',
      estado: generoComun ? (intento.generos?.[0] === objetivo.generos?.[0] ? 'verde' : 'amarillo') : 'gris',
    },
    {
      texto: intento.decada ? `${intento.decada}s` : '—',
      flecha: flecha(intento.decada, objetivo.decada),
      estado: intento.decada && intento.decada === objetivo.decada ? 'verde' : 'gris',
    },
    {
      texto: intento.oyentes ? Intl.NumberFormat('es', { notation: 'compact' }).format(intento.oyentes) : '—',
      flecha: flecha(intento.oyentes, objetivo.oyentes),
      estado: intento.oyentes && objetivo.oyentes && Math.abs(Math.log10(intento.oyentes / objetivo.oyentes)) < 0.3 ? 'amarillo' : 'gris',
    },
    {
      texto: intento.pais || '—',
      estado: intento.pais && intento.pais === objetivo.pais ? 'verde' : 'gris',
    },
  ];
}

// Juego 1: adivinar el artista del día estilo Wordle/Futbol11.
// Los intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoArtista({ artistas, objetivo, fecha, claveProgreso, alTerminar, dificultad = 'normal' }) {
  const config = DIFICULTADES[dificultad] || DIFICULTADES.normal;
  const MAX_INTENTOS = config.intentos.artista;
  const guardado = leerProgreso(claveProgreso, objetivo.nombre);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [pistas, setPistas] = useState(guardado?.pistas || []);
  // Las pistas compradas consumen intento igual que un fallo.
  const consumidos = intentos.length + pistas.length;
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  const terminado = ganado || consumidos >= MAX_INTENTOS;

  function guardar(nuevosIntentos, nuevasPistas) {
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos: nuevosIntentos, pistas: nuevasPistas });
  }

  function intentar(artista) {
    if (terminado || intentos.some((i) => i.nombre === artista.nombre)) return;
    const nuevos = [...intentos, artista];
    setIntentos(nuevos);
    guardar(nuevos, pistas);
    const acierto = normalizar(artista.nombre) === normalizar(objetivo.nombre);
    const total = nuevos.length + pistas.length;
    if (acierto || total >= MAX_INTENTOS) {
      alTerminar(acierto, total, { intentosReales: nuevos.length, pistas: pistas.length, maxIntentos: MAX_INTENTOS });
    }
  }

  // Pistas comprables: 1ª la inicial, 2ª el género exacto (o la década).
  const textosPista = [
    `el artista empieza por «${objetivo.nombre[0]}»`,
    objetivo.generos?.[0]
      ? `su género principal es ${objetivo.generos[0]}`
      : objetivo.decada
        ? `es de los ${objetivo.decada}s`
        : `su nombre tiene ${objetivo.nombre.length} caracteres`,
  ];
  const puedeComprar = !terminado && pistas.length < config.maxPistas && consumidos + 1 < MAX_INTENTOS;
  function comprarPista() {
    if (!puedeComprar) return;
    const nuevas = [...pistas, textosPista[pistas.length]];
    setPistas(nuevas);
    guardar(intentos, nuevas);
  }

  const filas = intentos.map((i) => comparar(i, objetivo));
  const emojis = filas
    .map((f) => f.map((c) => ({ verde: '🟩', amarillo: '🟨', gris: '⬛' })[c.estado]).join(''))
    .join('\n');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono artista"><Icono nombre="artista" clase="icono-oscuro" /></span>
        Artista del día
      </h2>
      <p className="descripcion-juego">
        Adivina el artista en {MAX_INTENTOS} intentos. Verde = acierto, amarillo = cerca,
        flechas = el objetivo es mayor o menor.
      </p>
      <p className="contador-intentos">Intento {Math.min(consumidos + 1, MAX_INTENTOS)} de {MAX_INTENTOS} · {config.texto}</p>
      <Autocompletar
        opciones={artistas.map((a) => ({ etiqueta: a.nombre, valor: a }))}
        alElegir={intentar}
        placeholder="Escribe un artista…"
        desactivado={terminado}
      />
      <BotonPista
        pistas={pistas}
        maxPistas={config.maxPistas}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistas.length === 0 ? 'la inicial' : 'el género exacto'}
      />
      <div className="rejilla" role="table" aria-label="Intentos">
        <div className="fila cabecera"><span>Artista</span><span>Género</span><span>Década</span><span>Oyentes</span><span>País</span></div>
        {filas.map((fila, i) => (
          <div className="fila" key={i}>
            {fila.map((celda, j) => (
              <span
                key={j}
                className={`celda ${celda.estado}`}
                style={{ animationDelay: `${j * 110}ms` }}
              >
                {celda.texto}
                {celda.flecha && (
                  <Icono
                    nombre={celda.flecha}
                    clase={`icono-flecha ${celda.estado === 'gris' ? 'icono-claro' : 'icono-oscuro'}`}
                  />
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
      {terminado && (
        <div className={`resultado ${ganado ? 'ganado' : 'perdido'}`}>
          <Icono nombre={ganado ? 'trofeo' : 'fallo'} clase={ganado ? 'icono-verde' : 'icono-rojo'} />
          <p>{ganado ? `¡Correcto! Era ${objetivo.nombre}.` : `Era ${objetivo.nombre}. Mañana más.`}</p>
          <Compartir texto={`daily-music 🎤 ${fecha}${etiquetaCompartir(dificultad, pistas.length)}\n${ganado ? consumidos : 'X'}/${MAX_INTENTOS}\n${emojis}`} />
        </div>
      )}
    </section>
  );
}
