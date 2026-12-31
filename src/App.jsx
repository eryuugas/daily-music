import { useEffect, useMemo, useState } from 'react';
import Ajustes from './components/Ajustes.jsx';
import Inicio from './components/Inicio.jsx';
import Icono from './components/Icono.jsx';
import JuegoArtista from './games/JuegoArtista.jsx';
import JuegoAlbum from './games/JuegoAlbum.jsx';
import JuegoCancion from './games/JuegoCancion.jsx';
import { ARTISTAS_DEMO, ALBUMES_DEMO, CANCIONES_DEMO } from './data/catalogoDemo.js';
import { elegirDelDia, hoyISO } from './utils/semilla.js';
import { guardarResultado, calcularRacha } from './utils/racha.js';
import * as lastfm from './services/lastfm.js';

const CLAVE_AJUSTES = 'daily-music-ajustes';
const leerAjustes = () => {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_AJUSTES)) || {};
  } catch {
    return {};
  }
};

// Ventanas de la web, una por hash: funciona en GitHub Pages sin servidor
// y cada juego tiene su propio enlace (#/artista, #/album, #/cancion).
const RUTAS = ['artista', 'album', 'cancion', 'ajustes'];
const rutaActual = () => {
  const ruta = window.location.hash.replace('#/', '').replace('#', '');
  return RUTAS.includes(ruta) ? ruta : 'inicio';
};

// Fecha de hoy en bonito: «jueves, 31 de diciembre».
const fechaBonita = () =>
  new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

export default function App() {
  const fecha = hoyISO();
  const [ruta, setRuta] = useState(rutaActual);
  const [ajustes, setAjustes] = useState(leerAjustes);
  const [racha, setRacha] = useState(calcularRacha);
  const [estado, setEstado] = useState('demo'); // demo | cargando | lastfm | error
  const [mensaje, setMensaje] = useState('');
  const [datos, setDatos] = useState({ artistas: ARTISTAS_DEMO, albumes: ALBUMES_DEMO, canciones: CANCIONES_DEMO });

  const claveLastfm = ajustes.lastfmClave || import.meta.env.VITE_LASTFM_API_KEY || '';
  const usuario = estado === 'lastfm' ? ajustes.lastfmUsuario : 'demo';

  // Escucha cambios de hash para cambiar de ventana y subir arriba del todo.
  useEffect(() => {
    const alCambiar = () => {
      setRuta(rutaActual());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  // Si hay usuario + clave de Last.fm, los retos salen de sus tops.
  useEffect(() => {
    if (!ajustes.lastfmUsuario || !claveLastfm) {
      setEstado('demo');
      setDatos({ artistas: ARTISTAS_DEMO, albumes: ALBUMES_DEMO, canciones: CANCIONES_DEMO });
      return;
    }
    let cancelado = false;
    setEstado('cargando');
    (async () => {
      try {
        const [artistasBase, albumesBase, canciones] = await Promise.all([
          lastfm.topArtistas(claveLastfm, ajustes.lastfmUsuario),
          lastfm.topAlbumes(claveLastfm, ajustes.lastfmUsuario),
          lastfm.topCanciones(claveLastfm, ajustes.lastfmUsuario),
        ]);
        // Géneros/oyentes de los 20 artistas principales (para comparar).
        const artistas = await Promise.all(
          artistasBase.slice(0, 20).map(async (a) => ({ ...a, ...(await lastfm.infoArtista(claveLastfm, a.nombre).catch(() => ({}))) })),
        );
        // Tracklist de los álbumes candidatos al reto del día.
        const albumes = [];
        for (const album of albumesBase.slice(0, 15)) {
          const info = await lastfm.infoAlbum(claveLastfm, album.artista, album.nombre).catch(() => null);
          if (info?.canciones?.length >= 2) albumes.push({ ...album, ...info });
        }
        if (cancelado) return;
        if (!artistas.length || !albumes.length || !canciones.length) throw new Error('Last.fm no devolvió suficientes datos');
        setDatos({ artistas, albumes, canciones });
        setEstado('lastfm');
        setMensaje('');
      } catch (e) {
        if (cancelado) return;
        setEstado('error');
        setMensaje(`No se pudo cargar Last.fm (${e.message}). Sigues en modo demo.`);
        setDatos({ artistas: ARTISTAS_DEMO, albumes: ALBUMES_DEMO, canciones: CANCIONES_DEMO });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [ajustes.lastfmUsuario, claveLastfm]);

  const objetivos = useMemo(
    () => ({
      artista: elegirDelDia(datos.artistas, usuario, 'artista', fecha),
      album: elegirDelDia(datos.albumes, usuario, 'album', fecha),
      cancion: elegirDelDia(datos.canciones, usuario, 'cancion', fecha),
    }),
    [datos, usuario, fecha],
  );

  const alTerminar = (juego) => (ganado, intentos) => {
    guardarResultado(juego, fecha, { ganado, intentos });
    setRacha(calcularRacha());
  };

  // Clave de progreso por partida: fecha + usuario + juego.
  const claveProgreso = (juego) => `${fecha}|${usuario}|${juego}`;

  return (
    <main className="app">
      <header className="cabecera">
        <a className="logo" href="#/" aria-label="daily-music, ir al inicio">
          <span className="logo-icono">
            <Icono nombre="musica" clase="icono-oscuro" />
          </span>
          <span className="logo-texto">daily-music</span>
        </a>
        <div className="cabecera-acciones">
          <span className="racha" title={`Racha de ${racha} día${racha === 1 ? '' : 's'}`}>
            <Icono nombre="racha" clase="icono-naranja" />
            <strong>{racha}</strong>
            <span className="solo-lectores">días de racha</span>
          </span>
          <a className="boton-icono" href="#/ajustes" aria-label="Ajustes">
            <Icono nombre="ajustes" clase="icono-claro" />
          </a>
        </div>
      </header>
      <p className="fecha-hoy">
        <Icono nombre="calendario" clase="icono-verde" /> {fechaBonita()}
      </p>

      {estado !== 'lastfm' && ruta === 'inicio' && (
        <p className="aviso demo">
          <Icono nombre="demo" clase="icono-amarillo" />
          <span>
            <strong>Modo demo</strong>: datos de ejemplo. Conecta tu Last.fm en{' '}
            <a href="#/ajustes">Ajustes</a> para jugar con tus gustos.
          </span>
        </p>
      )}
      {estado === 'cargando' && (
        <p className="aviso">
          <Icono nombre="cargando" clase="icono-verde girando" /> Cargando tus gustos de Last.fm…
        </p>
      )}
      {mensaje && (
        <p className="aviso error">
          <Icono nombre="aviso" clase="icono-rojo" /> {mensaje}
        </p>
      )}

      {/* Cada juego vive en su propia ventana; el inicio es la portada. */}
      {ruta !== 'inicio' && (
        <a className="volver" href="#/">
          <Icono nombre="volver" clase="icono-verde" /> Volver al inicio
        </a>
      )}

      {ruta === 'inicio' && <Inicio fecha={fecha} usuario={usuario} />}

      {ruta === 'ajustes' && (
        <Ajustes
          ajustes={ajustes}
          alGuardar={(nuevos) => {
            localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(nuevos));
            setAjustes(nuevos);
            window.location.hash = '#/';
          }}
        />
      )}

      {/* key por usuario/fecha para reiniciar los juegos al cambiar de perfil */}
      {ruta === 'artista' && (
        <JuegoArtista
          key={`a-${usuario}-${fecha}`}
          artistas={datos.artistas}
          objetivo={objetivos.artista}
          fecha={fecha}
          claveProgreso={claveProgreso('artista')}
          alTerminar={alTerminar('artista')}
        />
      )}
      {ruta === 'album' && (
        <JuegoAlbum
          key={`b-${usuario}-${fecha}`}
          albumes={datos.albumes}
          objetivo={objetivos.album}
          fecha={fecha}
          claveProgreso={claveProgreso('album')}
          alTerminar={alTerminar('album')}
        />
      )}
      {ruta === 'cancion' && (
        <JuegoCancion
          key={`c-${usuario}-${fecha}`}
          canciones={datos.canciones}
          objetivo={objetivos.cancion}
          fecha={fecha}
          claveProgreso={claveProgreso('cancion')}
          alTerminar={alTerminar('cancion')}
        />
      )}

      <footer>
        <p>daily-music v0.1 · Hecho con Last.fm + Deezer/iTunes · Sin backend, sin pagar un duro.</p>
      </footer>
    </main>
  );
}
