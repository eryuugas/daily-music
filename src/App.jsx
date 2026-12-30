import { useEffect, useMemo, useState } from 'react';
import Ajustes from './components/Ajustes.jsx';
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

export default function App() {
  const fecha = hoyISO();
  const [ajustes, setAjustes] = useState(leerAjustes);
  const [verAjustes, setVerAjustes] = useState(false);
  const [racha, setRacha] = useState(calcularRacha);
  const [estado, setEstado] = useState('demo'); // demo | cargando | lastfm | error
  const [mensaje, setMensaje] = useState('');
  const [datos, setDatos] = useState({ artistas: ARTISTAS_DEMO, albumes: ALBUMES_DEMO, canciones: CANCIONES_DEMO });

  const claveLastfm = ajustes.lastfmClave || import.meta.env.VITE_LASTFM_API_KEY || '';
  const usuario = estado === 'lastfm' ? ajustes.lastfmUsuario : 'demo';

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

  return (
    <main className="app">
      <header>
        <h1>⚽🎵 daily-music</h1>
        <p className="subtitulo">Tres juegos diarios con tu música · {fecha} · 🔥 racha: {racha}</p>
        <button type="button" className="boton" onClick={() => setVerAjustes(!verAjustes)}>
          ⚙️ Ajustes
        </button>
      </header>

      {estado !== 'lastfm' && (
        <p className="aviso demo">
          🧪 <strong>Modo demo</strong>: datos de ejemplo. Conecta tu Last.fm en Ajustes para jugar
          con tus gustos.
        </p>
      )}
      {estado === 'cargando' && <p className="aviso">Cargando tus gustos de Last.fm…</p>}
      {mensaje && <p className="aviso error">{mensaje}</p>}
      {verAjustes && (
        <Ajustes
          ajustes={ajustes}
          alGuardar={(nuevos) => {
            localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(nuevos));
            setAjustes(nuevos);
            setVerAjustes(false);
          }}
        />
      )}

      {/* key por usuario/fecha para reiniciar los juegos al cambiar de perfil */}
      <JuegoArtista key={`a-${usuario}-${fecha}`} artistas={datos.artistas} objetivo={objetivos.artista} fecha={fecha} alTerminar={alTerminar('artista')} />
      <JuegoAlbum key={`b-${usuario}-${fecha}`} albumes={datos.albumes} objetivo={objetivos.album} fecha={fecha} alTerminar={alTerminar('album')} />
      <JuegoCancion key={`c-${usuario}-${fecha}`} canciones={datos.canciones} objetivo={objetivos.cancion} fecha={fecha} alTerminar={alTerminar('cancion')} />

      <footer>
        <p>daily-music v0.1 · Hecho con Last.fm + Deezer/iTunes · Sin backend, sin pagar un duro.</p>
      </footer>
    </main>
  );
}
