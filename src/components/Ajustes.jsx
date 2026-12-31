import { useState } from 'react';
import Icono from './Icono.jsx';

// Ajustes: fuente de gustos (Spotify / Last.fm / demo) y sus credenciales.
// Todo se guarda solo en el navegador del usuario (localStorage).
const FUENTES = [
  { id: 'spotify', icono: 'spotify', texto: 'Spotify' },
  { id: 'lastfm', icono: 'lista', texto: 'Last.fm' },
  { id: 'demo', icono: 'demo', texto: 'Demo' },
];

export default function Ajustes({ ajustes, perfilSpotify, alGuardar, alCerrarSesionSpotify }) {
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
            Cada jugador usa su app gratuita porque Spotify limita cada app a 5 personas.
            Pasos completos en la <a href="#/login">pantalla de inicio de sesión</a>.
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
            tus tops solo con tu usuario y una clave API gratuita (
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
          Cuando quieras jugar con tus gustos, elige Spotify o Last.fm arriba.
        </p>
      )}

      <button type="button" className="boton principal boton-grande" onClick={() => alGuardar(borrador)}>
        <Icono nombre="guardar" clase="icono-oscuro" /> Guardar y cargar mis gustos
      </button>
    </section>
  );
}
