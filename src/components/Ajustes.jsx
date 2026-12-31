import { useState } from 'react';
import Icono from './Icono.jsx';
import ImportarHistorial from './ImportarHistorial.jsx';
import { DIFICULTADES } from '../utils/dificultad.js';

// Ajustes: fuente de gustos y sus credenciales. ListenBrainz es la vía
// gratuita principal (sin clave); Spotify pide Premium al dueño de la app
// y Last.fm pide Pro al dueño de la clave API.
// Todo se guarda solo en el navegador del usuario (localStorage).
const FUENTES = [
  { id: 'listenbrainz', icono: 'listenbrainz', texto: 'ListenBrainz · gratis' },
  { id: 'historial', icono: 'historial', texto: 'Mi historial de Spotify' },
  { id: 'spotify', icono: 'spotify', texto: 'Spotify' },
  { id: 'lastfm', icono: 'lista', texto: 'Last.fm' },
  { id: 'demo', icono: 'demo', texto: 'Demo' },
];

export default function Ajustes({ ajustes, perfilSpotify, alGuardar, alCerrarSesionSpotify, alImportarHistorial }) {
  const [borrador, setBorrador] = useState(ajustes);
  const campo = (clave) => ({
    value: borrador[clave] || '',
    onChange: (e) => setBorrador({ ...borrador, [clave]: e.target.value.trim() }),
  });
  const modo = borrador.modo || 'demo';

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono ajustes"><Icono nombre="ajustes" clase="icono-oscuro" /></span>
        Ajustes
      </h2>

      <p className="descripcion-juego">¿De dónde salen los retos diarios?</p>
      <div className="selector-fuente" role="radiogroup" aria-label="Fuente de gustos">
        {FUENTES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={modo === f.id}
            className={`boton ${modo === f.id ? 'principal' : ''}`}
            onClick={() => setBorrador({ ...borrador, modo: f.id })}
          >
            <Icono nombre={f.icono} clase={modo === f.id ? 'icono-oscuro' : 'icono-verde'} />
            {f.texto}
          </button>
        ))}
      </div>

      {modo === 'listenbrainz' && (
        <>
          <p>
            <strong>La vía gratuita:</strong> ListenBrainz registra lo que escuchas y
            daily-music lee tus tops solo con tu usuario, sin clave ni suscripción.
            Crea tu cuenta en{' '}
            <a href="https://listenbrainz.org" target="_blank" rel="noreferrer">listenbrainz.org</a>{' '}
            y conecta Spotify en <strong>Settings → Connect services</strong> (o importa tu
            historial de Last.fm en Settings → Import listens). Las estadísticas se calculan
            periódicamente: una cuenta nueva puede tardar unas horas en tener retos.
          </p>
          <label>
            Usuario de ListenBrainz
            <input placeholder="tu_usuario" autoComplete="username" spellCheck="false" {...campo('listenbrainzUsuario')} />
          </label>
        </>
      )}

      {modo === 'historial' && (
        <>
          <p>
            Retos desde el fichero de datos de Spotify, <strong>al momento</strong> y sin
            cuentas: ideal mientras ListenBrainz aún calcula tus estadísticas.
          </p>
          <ImportarHistorial alImportar={alImportarHistorial} />
        </>
      )}

      {modo === 'spotify' && (
        <>
          {perfilSpotify ? (
            <p className="sesion-actual">
              {perfilSpotify.avatar ? (
                <img className="avatar" src={perfilSpotify.avatar} alt="" />
              ) : (
                <Icono nombre="usuario" clase="icono-verde" />
              )}
              Sesión de Spotify: <strong>{perfilSpotify.nombre}</strong>
            </p>
          ) : (
            <p>
              Aún no hay sesión de Spotify. Guarda tu Client ID y entra desde la{' '}
              <a href="#/login">pantalla de inicio de sesión</a>.
            </p>
          )}
          <label>
            Client ID de tu app de Spotify
            <input placeholder="ej. 4f2a9c…" autoComplete="off" spellCheck="false" {...campo('spotifyClientId')} />
          </label>
          <p className="nota-ajustes">
            Cada jugador usa su app porque Spotify limita cada app a 5 personas y exige
            Premium al dueño de la app. Pasos completos en la{' '}
            <a href="#/login">pantalla de inicio de sesión</a>. Sin Premium, usa ListenBrainz.
          </p>
          {perfilSpotify && (
            <button type="button" className="boton" onClick={alCerrarSesionSpotify}>
              <Icono nombre="salir" clase="icono-rojo" /> Cerrar sesión de Spotify
            </button>
          )}
        </>
      )}

      {modo === 'lastfm' && (
        <>
          <p>
            Last.fm registra lo que escuchas en Spotify (<em>scrobbling</em>) y daily-music lee
            tus tops con tu usuario y una clave API. Ojo: desde diciembre de 2026 el dueño de
            la clave necesita <strong>Last.fm Pro</strong> para leer datos; si no lo tienes,
            usa ListenBrainz, que es gratis (
            <a href="https://www.last.fm/api/account/create" target="_blank" rel="noreferrer">
              last.fm/api/account/create
            </a>
            ).
          </p>
          <label>
            Usuario de Last.fm
            <input placeholder="tu_usuario" autoComplete="username" {...campo('lastfmUsuario')} />
          </label>
          <label>
            Clave API de Last.fm
            <input placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" autoComplete="off" {...campo('lastfmClave')} />
          </label>
        </>
      )}

      {modo === 'demo' && (
        <p>
          Modo demo: retos con un catálogo de ejemplo, sin conectar ninguna cuenta.
          Cuando quieras jugar con tus gustos sin pagar, elige ListenBrainz arriba.
        </p>
      )}

      <p className="descripcion-juego" style={{ marginTop: 18 }}>
        <Icono nombre="dificultad" clase="icono-verde" /> Dificultad de los retos
      </p>
      <div className="selector-fuente" role="radiogroup" aria-label="Dificultad">
        {Object.values(DIFICULTADES).map((d) => (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={(borrador.dificultad || 'normal') === d.id}
            className={`boton ${(borrador.dificultad || 'normal') === d.id ? 'principal' : ''}`}
            onClick={() => setBorrador({ ...borrador, dificultad: d.id })}
          >
            {d.texto}
          </button>
        ))}
      </div>
      <p className="nota-ajustes">
        {DIFICULTADES[borrador.dificultad || 'normal'].descripcion} En Fácil tienes más
        intentos y fragmentos más largos; en Difícil, menos intentos y solo una pista
        comprable. La dificultad queda registrada en tu resultado y al compartir.
      </p>

      <button type="button" className="boton principal boton-grande" onClick={() => alGuardar(borrador)}>
        <Icono nombre="guardar" clase="icono-oscuro" /> Guardar y cargar mis gustos
      </button>
    </section>
  );
}
