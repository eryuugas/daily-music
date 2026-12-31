import { useEffect, useMemo, useRef, useState } from 'react';
import Ajustes from './components/Ajustes.jsx';
import Inicio from './components/Inicio.jsx';
import Login from './components/Login.jsx';
import Icono from './components/Icono.jsx';
import JuegoArtista from './games/JuegoArtista.jsx';
import JuegoAlbum from './games/JuegoAlbum.jsx';
import JuegoCancion from './games/JuegoCancion.jsx';
import Estadisticas from './components/Estadisticas.jsx';
import { ARTISTAS_DEMO, ALBUMES_DEMO, CANCIONES_DEMO } from './data/catalogoDemo.js';
import { elegirDelDia, hoyISO } from './utils/semilla.js';
import { guardarResultado, calcularRacha, leerResultados } from './utils/racha.js';
import * as lastfm from './services/lastfm.js';
import * as spotify from './services/spotify.js';
import * as listenbrainz from './services/listenbrainz.js';
import { leerHistorial } from './services/historialSpotify.js';
import { dificultadValida, zonaDeTops } from './utils/dificultad.js';
import { logrosNuevos } from './utils/logros.js';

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
const RUTAS = ['artista', 'album', 'cancion', 'ajustes', 'login', 'estadisticas'];
const rutaActual = () => {
  const ruta = window.location.hash.replace('#/', '').replace('#', '');
  return RUTAS.includes(ruta) ? ruta : 'inicio';
};

// Fecha de hoy en bonito: «jueves, 31 de diciembre».
const fechaBonita = () =>
  new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

const DATOS_DEMO = { artistas: ARTISTAS_DEMO, albumes: ALBUMES_DEMO, canciones: CANCIONES_DEMO };

// Modo inicial si el usuario nunca eligió: sesión Spotify > ListenBrainz
// configurado > Last.fm configurado > ya jugaba en demo > sin elegir (login).
function modoInicial(ajustes) {
  if (ajustes.modo) return ajustes.modo;
  if (spotify.sesionSpotify()) return 'spotify';
  if (ajustes.listenbrainzUsuario) return 'listenbrainz';
  if (leerHistorial()) return 'historial';
  if (ajustes.lastfmUsuario) return 'lastfm';
  if (Object.keys(leerResultados()).length) return 'demo';
  return null;
}

export default function App() {
  const fecha = hoyISO();
  const [ruta, setRuta] = useState(rutaActual);
  const [ajustes, setAjustes] = useState(leerAjustes);
  const [modo, setModo] = useState(() => modoInicial(leerAjustes())); // listenbrainz | spotify | lastfm | demo | null
  const [racha, setRacha] = useState(calcularRacha);
  const [estado, setEstado] = useState('demo'); // demo | cargando | listenbrainz | lastfm | spotify | error
  const [mensaje, setMensaje] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [perfilSpotify, setPerfilSpotify] = useState(() => spotify.sesionSpotify()?.perfil || null);
  const [avisoLogros, setAvisoLogros] = useState([]);
  // Cambia al importar/borrar el historial para recargar los datos.
  const [versionHistorial, setVersionHistorial] = useState(0);
  const [datos, setDatos] = useState(DATOS_DEMO);
  const retornoProcesado = useRef(false);

  const claveLastfm = ajustes.lastfmClave || import.meta.env.VITE_LASTFM_API_KEY || '';
  const clientIdSpotify = ajustes.spotifyClientId || import.meta.env.VITE_SPOTIFY_CLIENT_ID || '';
  const dificultad = dificultadValida(ajustes.dificultad);
  const usuario =
    estado === 'spotify' ? `spotify:${perfilSpotify?.id || 'yo'}` :
    estado === 'listenbrainz' ? `listenbrainz:${ajustes.listenbrainzUsuario}` :
    estado === 'historial' ? 'historial:spotify' :
    estado === 'lastfm' ? ajustes.lastfmUsuario : 'demo';

  const guardarAjustes = (nuevos) => {
    localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(nuevos));
    setAjustes(nuevos);
    if (nuevos.modo) setModo(nuevos.modo);
  };

  const elegirModo = (nuevoModo, destino = '#/') => {
    guardarAjustes({ ...ajustes, modo: nuevoModo });
    window.location.hash = destino;
  };

  // Escucha cambios de hash para cambiar de ventana y subir arriba del todo.
  useEffect(() => {
    const alCambiar = () => {
      setRuta(rutaActual());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  // Primera vez sin sesión ni modo elegido: pantalla de inicio de sesión.
  // Quien ya eligió demo/Last.fm/Spotify no vuelve a verla salvo que la pida.
  useEffect(() => {
    if (!modo && ruta === 'inicio') window.location.hash = '#/login';
  }, [modo, ruta]);

  // Retorno del login de Spotify (?code=...): intercambia el código por
  // tokens una sola vez y entra a la home con modo Spotify.
  useEffect(() => {
    if (retornoProcesado.current) return;
    retornoProcesado.current = true;
    spotify
      .procesarRetornoSpotify()
      .then((sesion) => {
        if (!sesion) return;
        guardarAjustes({ ...leerAjustes(), modo: 'spotify', spotifyClientId: sesion.clientId });
        setRuta('inicio');
      })
      .catch((e) => {
        setErrorLogin(e.message);
        window.location.hash = '#/login';
      });
    // Solo al arrancar la app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Carga los gustos según la fuente elegida (ListenBrainz / Spotify / Last.fm / demo).
  useEffect(() => {
    let cancelado = false;
    const aDemo = (aviso = '') => {
      if (cancelado) return;
      setEstado(aviso ? 'error' : 'demo');
      setMensaje(aviso);
      setDatos(DATOS_DEMO);
    };

    if (modo === 'spotify') {
      if (!spotify.sesionSpotify()) {
        aDemo('Modo Spotify elegido pero sin sesión. Inicia sesión para jugar con tus gustos; mientras, sigues en modo demo.');
        return undefined;
      }
      setEstado('cargando');
      spotify
        .cargarDatosSpotify(clientIdSpotify)
        .then(({ perfil, artistas, albumes, canciones }) => {
          if (cancelado) return;
          setPerfilSpotify(perfil);
          setDatos({ artistas, albumes, canciones });
          setEstado('spotify');
          setMensaje('');
        })
        .catch((e) => aDemo(`No se pudo cargar Spotify (${e.message}) Sigues en modo demo.`));
      return () => {
        cancelado = true;
      };
    }

    if (modo === 'listenbrainz') {
      if (!ajustes.listenbrainzUsuario) {
        aDemo('Modo ListenBrainz elegido pero falta tu usuario en Ajustes. Sigues en modo demo.');
        return undefined;
      }
      setEstado('cargando');
      listenbrainz
        .cargarDatosListenBrainz(ajustes.listenbrainzUsuario)
        .then(({ artistas, albumes, canciones }) => {
          if (cancelado) return;
          setDatos({ artistas, albumes, canciones });
          setEstado('listenbrainz');
          setMensaje('');
        })
        .catch((e) => aDemo(`No se pudo cargar ListenBrainz (${e.message})`));
      return () => {
        cancelado = true;
      };
    }

    if (modo === 'lastfm') {
      if (!ajustes.lastfmUsuario || !claveLastfm) {
        aDemo('Modo Last.fm elegido pero falta usuario o clave en Ajustes. Sigues en modo demo.');
        return undefined;
      }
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
          aDemo(`No se pudo cargar Last.fm (${e.message}). Sigues en modo demo.`);
        }
      })();
      return () => {
        cancelado = true;
      };
    }

    if (modo === 'historial') {
      const historial = leerHistorial();
      if (!historial) {
        aDemo('Modo «Mi historial de Spotify» elegido pero aún no has subido tu historial. Hazlo en Ajustes; mientras, sigues en modo demo.');
        return undefined;
      }
      setDatos({ artistas: historial.artistas, albumes: historial.albumes, canciones: historial.canciones });
      setEstado('historial');
      setMensaje('');
      return undefined;
    }

    aDemo();
    return undefined;
  }, [modo, ajustes.listenbrainzUsuario, ajustes.lastfmUsuario, claveLastfm, clientIdSpotify, versionHistorial]);

  // Reto del día: la dificultad elige la zona de tus tops de la que sale
  // (Fácil = lo más escuchado, Difícil = la zona menos escuchada). En demo
  // el «peso» es la popularidad del catálogo (oyentes del artista).
  // Normal mantiene la semilla de siempre para no cambiar el reto de hoy.
  const objetivos = useMemo(() => {
    const oyentesPorArtista = new Map(datos.artistas.map((a) => [a.nombre, a.oyentes ?? a.reproducciones ?? 0]));
    const pesoCancionAlbum = (x) => x.reproducciones ?? oyentesPorArtista.get(x.artista) ?? null;
    const semilla = dificultad === 'normal' ? usuario : `${usuario}|${dificultad}`;
    return {
      artista: elegirDelDia(zonaDeTops(datos.artistas, dificultad), semilla, 'artista', fecha),
      album: elegirDelDia(zonaDeTops(datos.albumes, dificultad, pesoCancionAlbum), semilla, 'album', fecha),
      cancion: elegirDelDia(zonaDeTops(datos.canciones, dificultad, pesoCancionAlbum), semilla, 'cancion', fecha),
    };
  }, [datos, usuario, fecha, dificultad]);

  const alTerminar = (juego) => (ganado, intentos, detalle = {}) => {
    const antes = leerResultados();
    const despues = guardarResultado(juego, fecha, { ganado, intentos, dificultad, ...detalle });
    setRacha(calcularRacha());
    const nuevos = logrosNuevos(antes, despues);
    if (nuevos.length) setAvisoLogros(nuevos);
  };

  // Clave de progreso por partida: fecha + usuario + juego (+ dificultad si
  // no es Normal, para no mezclar partidas de distinto nivel).
  const claveProgreso = (juego) =>
    `${fecha}|${usuario}|${juego}${dificultad !== 'normal' ? `|${dificultad}` : ''}`;

  const fuenteActiva =
    estado === 'spotify' ? { icono: 'spotify', texto: `Spotify · ${perfilSpotify?.nombre || 'tu cuenta'}` } :
    estado === 'listenbrainz' ? { icono: 'listenbrainz', texto: `ListenBrainz · ${ajustes.listenbrainzUsuario}` } :
    estado === 'historial' ? { icono: 'historial', texto: 'Mi historial de Spotify' } :
    estado === 'lastfm' ? { icono: 'lista', texto: `Last.fm · ${ajustes.lastfmUsuario}` } :
    { icono: 'demo', texto: 'Modo demo' };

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
          <a className="boton-icono" href="#/estadisticas" aria-label="Estadísticas y logros">
            <Icono nombre="estadisticas" clase="icono-claro" />
          </a>
          <a className="boton-icono" href="#/ajustes" aria-label="Ajustes">
            <Icono nombre="ajustes" clase="icono-claro" />
          </a>
        </div>
      </header>
      <p className="fecha-hoy">
        <Icono nombre="calendario" clase="icono-verde" /> {fechaBonita()}
      </p>

      {ruta === 'inicio' && (
        <p className="fuente-activa">
          {estado === 'spotify' && perfilSpotify?.avatar ? (
            <img className="avatar" src={perfilSpotify.avatar} alt="" />
          ) : (
            <Icono nombre={fuenteActiva.icono} clase="icono-verde" />
          )}
          <span>
            Jugando con <strong>{fuenteActiva.texto}</strong>
            {estado === 'demo' && !mensaje && ' · datos de ejemplo'}
          </span>
          <a href={estado === 'demo' ? '#/login' : '#/ajustes'}>
            {estado === 'demo' ? 'Conectar mi música' : 'Cambiar'}
          </a>
        </p>
      )}
      {estado === 'cargando' && ruta !== 'login' && (
        <p className="aviso">
          <Icono nombre="cargando" clase="icono-verde girando" />{' '}
          Cargando tus gustos de {modo === 'spotify' ? 'Spotify' : modo === 'listenbrainz' ? 'ListenBrainz' : 'Last.fm'}…
        </p>
      )}
      {mensaje && ruta !== 'login' && (
        <p className="aviso error">
          <Icono nombre="aviso" clase="icono-rojo" />
          <span>
            {mensaje} {modo === 'spotify' && <a href="#/login">Ir a iniciar sesión</a>}
          </span>
        </p>
      )}

      {avisoLogros.length > 0 && (
        <p className="aviso logro-nuevo" role="status">
          <Icono nombre="medalla" clase="icono-amarillo" />
          <span>
            ¡Logro nuevo! <strong>{avisoLogros.map((l) => l.titulo).join(' · ')}</strong>{' '}
            <a href="#/estadisticas">Ver tus logros</a>
          </span>
          <button type="button" className="boton boton-mini" onClick={() => setAvisoLogros([])}>
            Vale
          </button>
        </p>
      )}

      {/* Cada juego vive en su propia ventana; el inicio es la portada. */}
      {ruta !== 'inicio' && ruta !== 'login' && (
        <a className="volver" href="#/">
          <Icono nombre="volver" clase="icono-verde" /> Volver al inicio
        </a>
      )}

      {ruta === 'inicio' && <Inicio fecha={fecha} usuario={usuario} dificultad={dificultad} />}
      {ruta === 'estadisticas' && <Estadisticas />}

      {ruta === 'login' && (
        <Login
          clientIdInicial={clientIdSpotify}
          errorInicial={errorLogin}
          alGuardarClientId={(clientId) =>
            guardarAjustes({ ...leerAjustes(), spotifyClientId: clientId })
          }
          listenbrainzInicial={ajustes.listenbrainzUsuario || ''}
          alElegirListenBrainz={(usuarioLb) => {
            guardarAjustes({ ...leerAjustes(), modo: 'listenbrainz', listenbrainzUsuario: usuarioLb });
            window.location.hash = '#/';
          }}
          alElegirHistorial={() => {
            setVersionHistorial((v) => v + 1);
            elegirModo('historial');
          }}
          alElegirDemo={() => elegirModo('demo')}
          alElegirLastfm={() => elegirModo('lastfm', '#/ajustes')}
        />
      )}

      {ruta === 'ajustes' && (
        <Ajustes
          ajustes={{ ...ajustes, modo: modo || 'demo' }}
          perfilSpotify={perfilSpotify}
          alGuardar={(nuevos) => {
            guardarAjustes(nuevos);
            window.location.hash = nuevos.modo === 'spotify' && !spotify.sesionSpotify() ? '#/login' : '#/';
          }}
          alImportarHistorial={() => setVersionHistorial((v) => v + 1)}
          alCerrarSesionSpotify={() => {
            spotify.cerrarSesionSpotify();
            setPerfilSpotify(null);
            guardarAjustes({ ...leerAjustes(), modo: 'demo' });
            window.location.hash = '#/';
          }}
        />
      )}

      {/* key por usuario/fecha para reiniciar los juegos al cambiar de perfil */}
      {ruta === 'artista' && (
        <JuegoArtista
          key={`a-${usuario}-${fecha}-${dificultad}`}
          artistas={datos.artistas}
          objetivo={objetivos.artista}
          fecha={fecha}
          claveProgreso={claveProgreso('artista')}
          alTerminar={alTerminar('artista')}
          dificultad={dificultad}
        />
      )}
      {ruta === 'album' && (
        <JuegoAlbum
          key={`b-${usuario}-${fecha}-${dificultad}`}
          albumes={datos.albumes}
          objetivo={objetivos.album}
          fecha={fecha}
          claveProgreso={claveProgreso('album')}
          alTerminar={alTerminar('album')}
          dificultad={dificultad}
        />
      )}
      {ruta === 'cancion' && (
        <JuegoCancion
          key={`c-${usuario}-${fecha}-${dificultad}`}
          canciones={datos.canciones}
          objetivo={objetivos.cancion}
          fecha={fecha}
          claveProgreso={claveProgreso('cancion')}
          alTerminar={alTerminar('cancion')}
          dificultad={dificultad}
        />
      )}

      <footer>
        <p>daily-music · ListenBrainz, Spotify, Last.fm + Deezer/iTunes · Sin backend, sin pagar un duro.</p>
      </footer>
    </main>
  );
}
