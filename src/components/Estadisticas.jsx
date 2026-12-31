import { useState } from 'react';
import Icono from './Icono.jsx';
import { leerResultados } from '../utils/racha.js';
import { estadisticas, logros, JUEGOS } from '../utils/logros.js';
import { useIdioma } from '../i18n/Idioma.jsx';

const ICONOS_JUEGO = { artista: 'artista', album: 'album', cancion: 'cancion', cronologia: 'cronologia', zoom: 'zoom', intruso: 'intruso' };
const CLAVES_NOMBRE = { artista: 'nombreArtista', album: 'nombreAlbum', cancion: 'nombreCancion', cronologia: 'nombreCronologia', zoom: 'nombreZoom', intruso: 'nombreIntruso' };

// Ventana #/estadisticas: calendario de racha, números por juego y logros.
// Todo sale de los resultados guardados en el navegador.
export default function Estadisticas() {
  const { t, locale } = useIdioma();
  const resultados = leerResultados();
  const stats = estadisticas(resultados);
  const listaLogros = logros(resultados);
  const hoy = new Date();
  // Mes visible del calendario (año/mes), navegable hacia atrás.
  const [mesVisible, setMesVisible] = useState({ anio: hoy.getFullYear(), mes: hoy.getMonth() });

  const moverMes = (delta) => {
    const d = new Date(mesVisible.anio, mesVisible.mes + delta, 1);
    setMesVisible({ anio: d.getFullYear(), mes: d.getMonth() });
  };
  const esMesActual = mesVisible.anio === hoy.getFullYear() && mesVisible.mes === hoy.getMonth();
  const nombreMes = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
    .format(new Date(mesVisible.anio, mesVisible.mes, 1));
  const fechaCorta = (iso) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
      .format(new Date(`${iso}T12:00:00`));

  // Celdas del calendario: huecos hasta el lunes de la primera semana.
  const primerDia = new Date(mesVisible.anio, mesVisible.mes, 1);
  const huecos = (primerDia.getDay() + 6) % 7; // lunes = 0
  const diasEnMes = new Date(mesVisible.anio, mesVisible.mes + 1, 0).getDate();
  const celdas = [
    ...Array.from({ length: huecos }, () => null),
    ...Array.from({ length: diasEnMes }, (_, i) => i + 1),
  ];
  const claveFecha = (dia) =>
    `${mesVisible.anio}-${String(mesVisible.mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

  return (
    <section className="tarjeta ventana-juego" aria-label={t('estadisticasYAjustes')}>
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono estadisticas"><Icono nombre="estadisticas" clase="icono-oscuro" /></span>
        {t('estadisticas')}
      </h2>

      <div className="resumen-stats">
        <div className="stat-grande">
          <Icono nombre="racha" clase="icono-naranja" />
          <strong>{stats.rachaActual}</strong>
          <span>{t('rachaActual')}</span>
        </div>
        <div className="stat-grande">
          <Icono nombre="trofeo" clase="icono-amarillo" />
          <strong>{stats.mejorRacha}</strong>
          <span>{t('mejorRacha')}</span>
        </div>
        <div className="stat-grande">
          <Icono nombre="calendario" clase="icono-verde" />
          <strong>{stats.diasJugados}</strong>
          <span>{t('diasJugados')}</span>
        </div>
        <div className="stat-grande">
          <Icono nombre="diana" clase="icono-verde" />
          <strong>{stats.totalGanadas}/{stats.totalPartidas}</strong>
          <span>{t('partidasGanadas')}</span>
        </div>
      </div>

      {/* Calendario del mes con los juegos de cada día */}
      <div className="calendario-cabecera">
        <button type="button" className="boton boton-mini" onClick={() => moverMes(-1)} aria-label={t('mesAnterior')}>
          <Icono nombre="anterior" clase="icono-verde" />
        </button>
        <h3>{nombreMes}</h3>
        <button
          type="button"
          className="boton boton-mini"
          onClick={() => moverMes(1)}
          disabled={esMesActual}
          aria-label={t('mesSiguiente')}
        >
          <Icono nombre="siguiente" clase="icono-verde" />
        </button>
      </div>
      <div className="calendario" role="grid" aria-label={t('calendarioDe', { mes: nombreMes })}>
        {t('diasSemana').split(',').map((d, i) => (
          <span key={i} className="calendario-dia-semana" aria-hidden="true">{d}</span>
        ))}
        {celdas.map((dia, i) => {
          if (!dia) return <span key={i} className="calendario-celda vacia" />;
          const fecha = claveFecha(dia);
          const delDia = resultados[fecha] || {};
          const jugados = JUEGOS.filter((j) => delDia[j]);
          const esHoy = fecha === hoy.toISOString().slice(0, 10);
          const resumenDia = jugados.length
            ? jugados.map((j) => `${t(CLAVES_NOMBRE[j])}: ${delDia[j].ganado ? t('ganado') : t('sinAcierto')}`).join(', ')
            : t('sinJugarDia');
          return (
            <span
              key={i}
              className={`calendario-celda ${esHoy ? 'hoy' : ''} ${jugados.length ? 'jugado' : ''}`}
              role="gridcell"
              aria-label={t('diaResumen', { dia, mes: nombreMes, resumen: resumenDia })}
              title={resumenDia}
            >
              <span className="calendario-numero">{dia}</span>
              <span className="calendario-puntos">
                {JUEGOS.map((j) => (
                  <span
                    key={j}
                    className={`punto ${j} ${delDia[j] ? (delDia[j].ganado ? 'ganado' : 'perdido') : ''}`}
                  />
                ))}
              </span>
            </span>
          );
        })}
      </div>
      <p className="nota-ajustes">{t('notaCalendario')}</p>

      {/* Números por juego */}
      <h3 className="titulo-seccion">{t('porJuego')}</h3>
      <div className="stats-juegos">
        {JUEGOS.map((juego) => {
          const s = stats.porJuego[juego];
          return (
            <div key={juego} className="stat-juego">
              <p className="stat-juego-titulo">
                <Icono nombre={ICONOS_JUEGO[juego]} clase="icono-verde" /> {t(CLAVES_NOMBRE[juego])}
              </p>
              {s.partidas ? (
                <ul>
                  <li>{t('partidasAcierto', { partidas: s.partidas, porcentaje: s.porcentaje })}</li>
                  <li>{s.intentosMedios != null ? t('intentosMedios', { n: s.intentosMedios }) : t('aunSinVictorias')}</li>
                  <li>{t('aciertosPrimera', { n: s.aLaPrimera })}</li>
                </ul>
              ) : (
                <p className="nota-ajustes">{t('aunSinPartidas')}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Logros */}
      <h3 className="titulo-seccion">
        {t('logros')} · {listaLogros.filter((l) => l.desbloqueado).length}/{listaLogros.length}
      </h3>
      <div className="logros">
        {listaLogros.map((logro) => (
          <div key={logro.id} className={`logro ${logro.desbloqueado ? 'desbloqueado' : 'bloqueado'}`}>
            <span className="logro-icono">
              <Icono nombre={logro.icono} clase={logro.desbloqueado ? 'icono-oscuro' : 'icono-suave'} />
            </span>
            <span className="logro-texto">
              <strong>{t(`logro.${logro.id}.titulo`)}</strong>
              <span>{t(`logro.${logro.id}.descripcion`)}</span>
              {logro.desbloqueado && logro.fecha && (
                <span className="logro-fecha">{t('conseguidoEl', { fecha: fechaCorta(logro.fecha) })}</span>
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
