import { useEffect, useMemo, useState } from 'react';
import Ajustes from './components/Ajustes.jsx';
import Inicio from './components/Inicio.jsx';
import Icono from './components/Icono.jsx';
import JuegoArtista from './games/JuegoArtista.jsx';
import JuegoAlbum from './games/JuegoAlbum.jsx';
import JuegoCancion from './games/JuegoCancion.jsx';
import JuegoCronologia from './games/JuegoCronologia.jsx';
import JuegoZoom from './games/JuegoZoom.jsx';
import JuegoIntruso from './games/JuegoIntruso.jsx';
import { cancionesCronologia, rondasIntruso } from './utils/juegosNuevos.js';
import Estadisticas from './components/Estadisticas.jsx';
import { ARTISTAS_DEMO, ALBUMES_DEMO, CANCIONES_DEMO } from './data/catalogoDemo.js';
import { elegirDelDia, hoyISO } from './utils/semilla.js';
import { guardarResultado, calcularRacha, leerResultados } from './utils/racha.js';
import { logrosNuevos } from './utils/logros.js';
import { useIdioma } from './i18n/Idioma.jsx';

// Sin cuentas ni fuentes personales: los retos salen siempre del catálogo
// de la web, con la misma semilla diaria para todo el mundo. La clave de
// progreso conserva el «demo» de siempre para no perder la partida de hoy.
const USUARIO = 'demo';
const CLAVE_TEMA = 'daily-music-tema';

// Limpieza única de la época con cuentas: borra sesiones, claves y ajustes
// antiguos del navegador. Progreso, racha y resultados se quedan.
const CLAVES_ANTIGUAS = [
  'daily-music-ajustes',
  'daily-music-spotify',
  'daily-music-historial-spotify',
];
function limpiarClavesAntiguas() {
  try {
    CLAVES_ANTIGUAS.forEach((clave) => localStorage.removeItem(clave));
    sessionStorage.removeItem('daily-music-spotify-pkce');
  } catch {
    /* sin almacenamiento no hay nada que limpiar */
  }
}

// Ventanas de la web, una por hash: funciona en GitHub Pages sin servidor
// y cada juego tiene su propio enlace (#/artista, #/album, #/cancion).
const RUTAS = ['artista', 'album', 'cancion', 'cronologia', 'zoom', 'intruso', 'ajustes', 'estadisticas'];
const rutaActual = () => {
  const ruta = window.location.hash.replace('#/', '').replace('#', '');
  return RUTAS.includes(ruta) ? ruta : 'inicio';
};

// Tema inicial: el guardado, o el del sistema la primera vez.
function temaInicial() {
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA);
    if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  } catch {
    /* se usa el del sistema */
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
}

export default function App() {
  const { t, locale } = useIdioma();
  const fecha = hoyISO();
  const [ruta, setRuta] = useState(rutaActual);
  const [tema, setTema] = useState(temaInicial);
  const [racha, setRacha] = useState(calcularRacha);
  const [avisoLogros, setAvisoLogros] = useState([]);

  // Al arrancar: fuera claves de la época con cuentas.
  useEffect(limpiarClavesAntiguas, []);

  // Aplica el tema al documento y lo recuerda; el color de la barra del
  // navegador (theme-color) acompaña al fondo de cada tema.
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', tema === 'claro' ? '#f2f7f0' : '#0b1f14');
    try {
      localStorage.setItem(CLAVE_TEMA, tema);
    } catch {
      /* sin localStorage el tema dura lo que dure la visita */
    }
  }, [tema]);

  // Escucha cambios de hash para cambiar de ventana y subir arriba del todo.
  useEffect(() => {
    const alCambiar = () => {
      setRuta(rutaActual());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  // Fecha de hoy en bonito según idioma: «jueves, 31 de diciembre».
  const fechaBonita = new Intl.DateTimeFormat(locale, {
    weekday: 'long', day: 'numeric', month: 'long',
  }).format(new Date());

  // Retos del día desde el catálogo, con semilla determinista por fecha.
  const objetivos = useMemo(() => {
    const album = elegirDelDia(ALBUMES_DEMO, USUARIO, 'album', fecha);
    let zoom = elegirDelDia(ALBUMES_DEMO, USUARIO, 'zoom', fecha);
    // Que el zoom no repita el álbum del juego 2 el mismo día.
    if (zoom === album) {
      zoom = ALBUMES_DEMO[(ALBUMES_DEMO.indexOf(zoom) + 1) % ALBUMES_DEMO.length];
    }
    return {
      artista: elegirDelDia(ARTISTAS_DEMO, USUARIO, 'artista', fecha),
      album,
      cancion: elegirDelDia(CANCIONES_DEMO, USUARIO, 'cancion', fecha),
      cronologia: cancionesCronologia(CANCIONES_DEMO, fecha, USUARIO),
      zoom,
      intruso: rondasIntruso(ARTISTAS_DEMO, fecha, USUARIO),
    };
  }, [fecha]);

  const alTerminar = (juego) => (ganado, intentos, detalle = {}) => {
    const antes = leerResultados();
    const despues = guardarResultado(juego, fecha, { ganado, intentos, ...detalle });
    setRacha(calcularRacha());
    const nuevos = logrosNuevos(antes, despues);
    if (nuevos.length) setAvisoLogros(nuevos);
  };

  const claveProgreso = (juego) => `${fecha}|${USUARIO}|${juego}`;

  return (
    <main className="app">
      <header className="cabecera">
        <a className="logo" href="#/" aria-label={t('irInicio')}>
          <span className="logo-icono">
            <Icono nombre="musica" clase="icono-oscuro" />
          </span>
          <span className="logo-texto">daily-music</span>
        </a>
        <div className="cabecera-acciones">
          <span className="racha" title={t('rachaTitulo', { n: racha })}>
            <Icono nombre="racha" clase="icono-naranja" />
            <strong>{racha}</strong>
            <span className="solo-lectores">{t('diasRacha')}</span>
          </span>
          <a className="boton-icono" href="#/estadisticas" aria-label={t('estadisticasYAjustes')}>
            <Icono nombre="estadisticas" clase="icono-claro" />
          </a>
          <a className="boton-icono" href="#/ajustes" aria-label={t('ajustes')}>
            <Icono nombre="ajustes" clase="icono-claro" />
          </a>
        </div>
      </header>
      <p className="fecha-hoy">
        <Icono nombre="calendario" clase="icono-verde" /> {fechaBonita}
      </p>

      {avisoLogros.length > 0 && (
        <p className="aviso logro-nuevo" role="status">
          <Icono nombre="medalla" clase="icono-amarillo" />
          <span>
            {t('logroNuevo')}{' '}
            <strong>{avisoLogros.map((l) => t(`logro.${l.id}.titulo`)).join(' · ')}</strong>{' '}
            <a href="#/estadisticas">{t('verLogros')}</a>
          </span>
          <button type="button" className="boton boton-mini" onClick={() => setAvisoLogros([])}>
            {t('vale')}
          </button>
        </p>
      )}

      {/* Cada juego vive en su propia ventana; el inicio es la portada. */}
      {ruta !== 'inicio' && (
        <a className="volver" href="#/">
          <Icono nombre="volver" clase="icono-verde" /> {t('volverInicio')}
        </a>
      )}

      {ruta === 'inicio' && <Inicio fecha={fecha} />}
      {ruta === 'estadisticas' && <Estadisticas />}
      {ruta === 'ajustes' && <Ajustes tema={tema} alCambiarTema={setTema} />}

      {ruta === 'artista' && (
        <JuegoArtista
          key={`a-${fecha}`}
          artistas={ARTISTAS_DEMO}
          objetivo={objetivos.artista}
          fecha={fecha}
          claveProgreso={claveProgreso('artista')}
          alTerminar={alTerminar('artista')}
        />
      )}
      {ruta === 'album' && (
        <JuegoAlbum
          key={`b-${fecha}`}
          albumes={ALBUMES_DEMO}
          objetivo={objetivos.album}
          fecha={fecha}
          claveProgreso={claveProgreso('album')}
          alTerminar={alTerminar('album')}
        />
      )}
      {ruta === 'cronologia' && (
        <JuegoCronologia
          key={`d-${fecha}`}
          reto={objetivos.cronologia}
          fecha={fecha}
          claveProgreso={claveProgreso('cronologia')}
          alTerminar={alTerminar('cronologia')}
        />
      )}
      {ruta === 'zoom' && (
        <JuegoZoom
          key={`e-${fecha}`}
          albumes={ALBUMES_DEMO}
          objetivo={objetivos.zoom}
          fecha={fecha}
          claveProgreso={claveProgreso('zoom')}
          alTerminar={alTerminar('zoom')}
        />
      )}
      {ruta === 'intruso' && (
        <JuegoIntruso
          key={`f-${fecha}`}
          rondas={objetivos.intruso}
          fecha={fecha}
          claveProgreso={claveProgreso('intruso')}
          alTerminar={alTerminar('intruso')}
        />
      )}
      {ruta === 'cancion' && (
        <JuegoCancion
          key={`c-${fecha}`}
          canciones={CANCIONES_DEMO}
          objetivo={objetivos.cancion}
          fecha={fecha}
          claveProgreso={claveProgreso('cancion')}
          alTerminar={alTerminar('cancion')}
        />
      )}

      <footer>
        <p>{t('pie')}</p>
      </footer>
    </main>
  );
}
