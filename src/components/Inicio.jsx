import Icono from './Icono.jsx';
import { leerResultados } from '../utils/racha.js';
import { intentosEnCurso } from '../utils/progreso.js';
import { DIFICULTADES, maxIntentos } from '../utils/dificultad.js';

// Definición de las tres tarjetas de juego de la pantalla de inicio.
const JUEGOS = [
  {
    id: 'artista',
    ruta: '#/artista',
    icono: 'artista',
    titulo: 'Artista del día',
    descripcion: 'Adivina el artista estilo Wordle: género, década, oyentes y país.',
  },
  {
    id: 'album',
    ruta: '#/album',
    icono: 'album',
    titulo: 'Álbum del día',
    descripcion: 'Te damos una canción que está dentro del álbum. ¿Cuál es?',
    detalle: 'pistas progresivas',
  },
  {
    id: 'cancion',
    ruta: '#/cancion',
    icono: 'cancion',
    titulo: 'Canción del día',
    descripcion: 'Escucha fragmentos cada vez más largos y adivina la canción.',
  },
];

// Estado de hoy de un juego: completado (resultado guardado), en curso
// (hay intentos sin terminar) o sin jugar.
function estadoDe(juego, fecha, usuario, resultados, dificultad) {
  const resultado = resultados[fecha]?.[juego.id];
  if (resultado) {
    const max = resultado.maxIntentos || maxIntentos(dificultad, juego.id);
    return resultado.ganado
      ? { tipo: 'ganado', icono: 'trofeo', texto: `Completado en ${resultado.intentos}/${max}` }
      : { tipo: 'perdido', icono: 'fallo', texto: 'Completado · sin acierto' };
  }
  const enCurso = intentosEnCurso(fecha, usuario, juego.id, dificultad);
  if (enCurso > 0) {
    return { tipo: 'en-curso', icono: 'reloj', texto: `En curso · ${enCurso} intento${enCurso === 1 ? '' : 's'}` };
  }
  return { tipo: 'sin-jugar', icono: 'reproducir', texto: 'Sin jugar' };
}

// Pantalla de inicio: tres tarjetas grandes, cada una enlaza a la ventana
// de su juego (#/artista, #/album, #/cancion).
export default function Inicio({ fecha, usuario, dificultad = 'normal' }) {
  const resultados = leerResultados();
  const config = DIFICULTADES[dificultad] || DIFICULTADES.normal;
  const detalleDe = (juego) =>
    juego.id === 'cancion'
      ? `${config.segundosCancion.length} rondas · ${config.segundosCancion[0]}s a ${config.segundosCancion.at(-1)}s`
      : `${maxIntentos(dificultad, juego.id)} intentos${juego.detalle ? ` · ${juego.detalle}` : ''}`;
  return (
    <section className="inicio" aria-label="Juegos de hoy">
      <p className="inicio-intro">Tres retos nuevos cada día, con tu música. Elige por dónde empezar:</p>
      <div className="tarjetas-juego">
        {JUEGOS.map((juego, i) => {
          const estado = estadoDe(juego, fecha, usuario, resultados, dificultad);
          return (
            <a
              key={juego.id}
              href={juego.ruta}
              className={`tarjeta-juego ${juego.id}`}
              style={{ animationDelay: `${i * 90}ms` }}
              aria-label={`${juego.titulo}. ${estado.texto}`}
            >
              <span className="tarjeta-juego-icono">
                <Icono nombre={juego.icono} clase="icono-oscuro" />
              </span>
              <span className="tarjeta-juego-texto">
                <span className="tarjeta-juego-titulo">{juego.titulo}</span>
                <span className="tarjeta-juego-descripcion">{juego.descripcion}</span>
                <span className="tarjeta-juego-meta">
                  <span className={`chip-estado ${estado.tipo}`}>
                    <Icono nombre={estado.icono} clase={estado.tipo === 'ganado' ? 'icono-oscuro' : 'icono-verde'} />
                    {estado.texto}
                  </span>
                  <span className="tarjeta-juego-detalle">{detalleDe(juego)} · {config.texto}</span>
                </span>
              </span>
              <Icono nombre="siguiente" clase="icono-suave tarjeta-juego-flecha" />
            </a>
          );
        })}
      </div>
      <a className="enlace-estadisticas" href="#/estadisticas">
        <Icono nombre="estadisticas" clase="icono-verde" />
        <span>Tu racha, calendario y logros</span>
        <Icono nombre="siguiente" clase="icono-suave" />
      </a>
    </section>
  );
}
