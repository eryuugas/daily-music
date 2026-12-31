import { useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { MAX_INTENTOS, MAX_PISTAS, etiquetaPistas } from '../utils/reglas.js';
import { traducirGenero, traducirPais } from '../i18n/textos.js';
import { useIdioma } from '../i18n/Idioma.jsx';
import BotonPista from '../components/BotonPista.jsx';

// Compara un intento con el objetivo y devuelve el estado de cada celda.
// La flecha indica si el objetivo es mayor ('arriba') o menor ('abajo').
// Géneros y país se muestran en el idioma elegido; el nombre, tal cual.
function comparar(intento, objetivo, idioma, locale) {
  const generoComun = (intento.generos || []).some((g) => (objetivo.generos || []).includes(g));
  const flecha = (a, b) => (a == null || b == null || a === b ? '' : b > a ? 'arriba' : 'abajo');
  return [
    { texto: intento.nombre, estado: normalizar(intento.nombre) === normalizar(objetivo.nombre) ? 'verde' : 'gris' },
    {
      texto: (intento.generos || []).slice(0, 2).map((g) => traducirGenero(g, idioma)).join(', ') || '—',
      estado: generoComun ? (intento.generos?.[0] === objetivo.generos?.[0] ? 'verde' : 'amarillo') : 'gris',
    },
    {
      texto: intento.decada ? `${intento.decada}s` : '—',
      flecha: flecha(intento.decada, objetivo.decada),
      estado: intento.decada && intento.decada === objetivo.decada ? 'verde' : 'gris',
    },
    {
      texto: intento.oyentes ? Intl.NumberFormat(locale, { notation: 'compact' }).format(intento.oyentes) : '—',
      flecha: flecha(intento.oyentes, objetivo.oyentes),
      estado: intento.oyentes && objetivo.oyentes && Math.abs(Math.log10(intento.oyentes / objetivo.oyentes)) < 0.3 ? 'amarillo' : 'gris',
    },
    {
      texto: traducirPais(intento.pais, idioma) || '—',
      estado: intento.pais && intento.pais === objetivo.pais ? 'verde' : 'gris',
    },
  ];
}

// Juego 1: adivinar el artista del día estilo Wordle/Futbol11.
// Los intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoArtista({ artistas, objetivo, fecha, claveProgreso, alTerminar }) {
  const { t, idioma, locale } = useIdioma();
  const MAX = MAX_INTENTOS.artista;
  const guardado = leerProgreso(claveProgreso, objetivo.nombre);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [pistas, setPistas] = useState(guardado?.pistas || []);
  // Las pistas compradas consumen intento igual que un fallo.
  const consumidos = intentos.length + pistas.length;
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  const terminado = ganado || consumidos >= MAX;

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
    if (acierto || total >= MAX) {
      alTerminar(acierto, total, { intentosReales: nuevos.length, pistas: pistas.length, maxIntentos: MAX });
    }
  }

  // Pistas comprables: 1ª la inicial, 2ª el género exacto (o la década).
  const textosPista = [
    t('pistaArtistaInicial', { letra: objetivo.nombre[0] }),
    objetivo.generos?.[0]
      ? t('pistaArtistaGenero', { genero: traducirGenero(objetivo.generos[0], idioma) })
      : objetivo.decada
        ? t('pistaArtistaDecada', { decada: objetivo.decada })
        : t('pistaArtistaLongitud', { n: objetivo.nombre.length }),
  ];
  const puedeComprar = !terminado && pistas.length < MAX_PISTAS && consumidos + 1 < MAX;
  function comprarPista() {
    if (!puedeComprar) return;
    const nuevas = [...pistas, textosPista[pistas.length]];
    setPistas(nuevas);
    guardar(intentos, nuevas);
  }

  const filas = intentos.map((i) => comparar(i, objetivo, idioma, locale));
  const emojis = filas
    .map((f) => f.map((c) => ({ verde: '🟩', amarillo: '🟨', gris: '⬛' })[c.estado]).join(''))
    .join('\n');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono artista"><Icono nombre="artista" clase="icono-oscuro" /></span>
        {t('artistaTitulo')}
      </h2>
      <p className="descripcion-juego">{t('artistaDescripcionJuego', { max: MAX })}</p>
      <p className="contador-intentos">{t('intentoDe', { n: Math.min(consumidos + 1, MAX), max: MAX })}</p>
      <Autocompletar
        opciones={artistas.map((a) => ({ etiqueta: a.nombre, valor: a }))}
        alElegir={intentar}
        placeholder={t('escribeArtista')}
        desactivado={terminado}
      />
      <BotonPista
        pistas={pistas}
        maxPistas={MAX_PISTAS}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistas.length === 0 ? t('pistaInicial') : t('pistaGeneroExacto')}
      />
      <div className="rejilla" role="table" aria-label={t('tablaIntentos')}>
        <div className="fila cabecera">
          <span>{t('colArtista')}</span><span>{t('colGenero')}</span><span>{t('colDecada')}</span>
          <span>{t('colOyentes')}</span><span>{t('colPais')}</span>
        </div>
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
          <p>{ganado ? t('correctoEraArtista', { nombre: objetivo.nombre }) : t('eraArtista', { nombre: objetivo.nombre })}</p>
          <Compartir texto={`daily-music 🎤 ${fecha}${etiquetaPistas(pistas.length)}\n${ganado ? consumidos : 'X'}/${MAX}\n${emojis}`} />
        </div>
      )}
    </section>
  );
}
