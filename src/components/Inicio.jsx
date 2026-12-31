import Icono from './Icono.jsx';
import { leerResultados } from '../utils/racha.js';
import { intentosEnCurso } from '../utils/progreso.js';
import { MAX_INTENTOS, SEGUNDOS_CANCION } from '../utils/reglas.js';
import { useIdioma } from '../i18n/Idioma.jsx';

// Definición de las seis tarjetas de juego de la pantalla de inicio.
// Título y descripción salen del diccionario i18n según el idioma.
const JUEGOS = [
  { id: 'artista', ruta: '#/artista', icono: 'artista', titulo: 'artistaTitulo', descripcion: 'artistaDescripcion' },
  { id: 'album', ruta: '#/album', icono: 'album', titulo: 'albumTitulo', descripcion: 'albumDescripcion', detalle: 'albumDetalle' },
  { id: 'cancion', ruta: '#/cancion', icono: 'cancion', titulo: 'cancionTitulo', descripcion: 'cancionDescripcion' },
  { id: 'cronologia', ruta: '#/cronologia', icono: 'cronologia', titulo: 'cronologiaTitulo', descripcion: 'cronologiaDescripcion', detalle: 'cronologiaDetalle' },
  { id: 'zoom', ruta: '#/zoom', icono: 'zoom', titulo: 'zoomTitulo', descripcion: 'zoomDescripcion', detalle: 'zoomDetalle' },
  { id: 'intruso', ruta: '#/intruso', icono: 'intruso', titulo: 'intrusoTitulo', descripcion: 'intrusoDescripcion', detalle: 'intrusoDetalle' },
];

// Estado de hoy de un juego: completado (resultado guardado), en curso
// (hay intentos sin terminar) o sin jugar.
function estadoDe(juego, fecha, resultados, t) {
  const resultado = resultados[fecha]?.[juego.id];
  if (resultado) {
    // Cronología e intruso se miden en puntos; el resto, en intentos.
    if (resultado.maxPuntos) {
      return {
        tipo: resultado.ganado ? 'ganado' : 'perdido',
        icono: resultado.ganado ? 'trofeo' : 'fallo',
        texto: t('completadoPuntos', { puntos: resultado.puntos ?? 0, max: resultado.maxPuntos }),
      };
    }
    const max = resultado.maxIntentos || MAX_INTENTOS[juego.id];
    return resultado.ganado
      ? { tipo: 'ganado', icono: 'trofeo', texto: t('completadoEn', { intentos: resultado.intentos, max }) }
      : { tipo: 'perdido', icono: 'fallo', texto: t('completadoSinAcierto') };
  }
  const enCurso = intentosEnCurso(fecha, juego.id);
  if (enCurso > 0) {
    return { tipo: 'en-curso', icono: 'reloj', texto: t('enCurso', { n: enCurso }) };
  }
  return { tipo: 'sin-jugar', icono: 'reproducir', texto: t('sinJugar') };
}

// Pantalla de inicio: seis tarjetas en rejilla, cada una enlaza a la
// ventana de su juego, con barra de progreso de retos completados hoy.
export default function Inicio({ fecha }) {
  const { t } = useIdioma();
  const resultados = leerResultados();
  const detalleDe = (juego) => {
    if (juego.id === 'cancion') {
      return t('rondasSegundos', {
        rondas: SEGUNDOS_CANCION.length,
        desde: SEGUNDOS_CANCION[0],
        hasta: SEGUNDOS_CANCION.at(-1),
      });
    }
    if (juego.detalle && (juego.id === 'cronologia' || juego.id === 'intruso')) {
      return t(juego.detalle);
    }
    return `${t('intentos', { n: MAX_INTENTOS[juego.id] })}${juego.detalle ? ` · ${t(juego.detalle)}` : ''}`;
  };
  const completadosHoy = JUEGOS.filter((j) => resultados[fecha]?.[j.id]).length;
  return (
    <section className="inicio" aria-label={t('juegosHoy')}>
      <p className="inicio-intro">{t('inicioIntro')}</p>
      <div className="progreso-dia">
        <div
          className="progreso-dia-barra"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={JUEGOS.length}
          aria-valuenow={completadosHoy}
          aria-label={t('retosCompletados', { n: completadosHoy, total: JUEGOS.length })}
        >
          <span style={{ width: `${(completadosHoy / JUEGOS.length) * 100}%` }} />
        </div>
        <span className="progreso-dia-texto">
          {t('retosCompletados', { n: completadosHoy, total: JUEGOS.length })}
        </span>
      </div>
      <div className="tarjetas-juego">
        {JUEGOS.map((juego, i) => {
          const estado = estadoDe(juego, fecha, resultados, t);
          return (
            <a
              key={juego.id}
              href={juego.ruta}
              className={`tarjeta-juego ${juego.id}`}
              style={{ animationDelay: `${i * 70}ms` }}
              aria-label={`${t(juego.titulo)}. ${estado.texto}`}
            >
              <span className="tarjeta-juego-icono">
                <Icono nombre={juego.icono} clase="icono-oscuro" />
              </span>
              <span className="tarjeta-juego-texto">
                <span className="tarjeta-juego-titulo">{t(juego.titulo)}</span>
                <span className="tarjeta-juego-descripcion">{t(juego.descripcion)}</span>
                <span className="tarjeta-juego-meta">
                  <span className={`chip-estado ${estado.tipo}`}>
                    <Icono nombre={estado.icono} clase={estado.tipo === 'ganado' ? 'icono-oscuro' : 'icono-verde'} />
                    {estado.texto}
                  </span>
                  <span className="tarjeta-juego-detalle">{detalleDe(juego)}</span>
                </span>
              </span>
              <Icono nombre="siguiente" clase="icono-suave tarjeta-juego-flecha" />
            </a>
          );
        })}
      </div>
      <a className="enlace-estadisticas" href="#/estadisticas">
        <Icono nombre="estadisticas" clase="icono-verde" />
        <span>{t('tuRachaCalendarioLogros')}</span>
        <Icono nombre="siguiente" clase="icono-suave" />
      </a>
    </section>
  );
}
