import { useState } from 'react';
import Icono from './Icono.jsx';
import { iniciarSesionSpotify, uriRedireccion } from '../services/spotify.js';

// Pantalla de inicio de sesión (#/login): Spotify con la app gratuita de
// cada jugador, o alternativas sin cuenta (demo / Last.fm).
export default function Login({ clientIdInicial, errorInicial, alGuardarClientId, alElegirDemo, alElegirLastfm }) {
  const [clientId, setClientId] = useState(clientIdInicial || '');
  const [error, setError] = useState(errorInicial || '');
  const [copiado, setCopiado] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const uri = uriRedireccion();

  async function continuar() {
    const limpio = clientId.trim();
    if (!limpio) {
      setError('Pega tu Client ID para continuar. Lo tienes en tu app de developer.spotify.com/dashboard.');
      return;
    }
    setError('');
    setEntrando(true);
    alGuardarClientId(limpio);
    try {
      await iniciarSesionSpotify(limpio); // salta a accounts.spotify.com
    } catch (e) {
      setEntrando(false);
      setError(e.message);
    }
  }

  async function copiarUri() {
    try {
      await navigator.clipboard.writeText(uri);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <section className="tarjeta ventana-login" aria-label="Inicio de sesión">
      <div className="login-hero">
        <span className="login-logo">
          <Icono nombre="spotify" clase="icono-oscuro" />
        </span>
        <h2>Juega con tu Spotify</h2>
        <p>
          Los tres retos diarios saldrán de tus artistas, álbumes y canciones más escuchadas.
          Solo lectura: daily-music nunca publica ni modifica nada en tu cuenta.
        </p>
      </div>

      {error && (
        <p className="aviso error" role="alert">
          <Icono nombre="aviso" clase="icono-rojo" /> {error}
        </p>
      )}

      <div className="login-explicacion">
        <p>
          <Icono nombre="escudo" clase="icono-verde" /> Spotify limita cada app a{' '}
          <strong>5 personas</strong> y exige que el dueño de la app tenga{' '}
          <strong>Spotify Premium</strong> (quien inicia sesión no lo necesita). Si lo tienes,
          crea tu app gratuita en 2 minutos y pega aquí tu Client ID. Si no, juega con
          Last.fm o en modo demo, que no piden nada. Sin compartir tu contraseña: el inicio
          de sesión lo hace Spotify.
        </p>
        <ol className="login-pasos">
          <li>
            Entra en{' '}
            <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
              developer.spotify.com/dashboard <Icono nombre="externo" clase="icono-verde icono-mini" />
            </a>{' '}
            con tu cuenta y pulsa «Create app» (nombre: daily-music, por ejemplo).
          </li>
          <li>
            En «Redirect URI» pega exactamente esta dirección y guarda:
            <span className="uri-redireccion">
              <code>{uri}</code>
              <button type="button" className="boton boton-mini" onClick={copiarUri}>
                <Icono nombre={copiado ? 'acierto' : 'copiar'} clase="icono-verde" />
                {copiado ? 'Copiada' : 'Copiar'}
              </button>
            </span>
          </li>
          <li>
            En tu app, «User Management», añade tu propio correo de Spotify como usuario
            autorizado. Después copia el <strong>Client ID</strong> y pégalo aquí:
          </li>
        </ol>
      </div>

      <label>
        Tu Client ID de Spotify
        <input
          placeholder="ej. 4f2a9c…"
          autoComplete="off"
          spellCheck="false"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && continuar()}
        />
      </label>

      <button
        type="button"
        className="boton principal boton-grande boton-spotify"
        onClick={continuar}
        disabled={entrando}
      >
        <Icono nombre="spotify" clase="icono-oscuro" />
        {entrando ? 'Yendo a Spotify…' : 'Continuar con Spotify'}
      </button>

      <div className="login-alternativas">
        <p className="login-o">o si prefieres no conectar nada</p>
        <button type="button" className="boton boton-grande" onClick={alElegirDemo}>
          <Icono nombre="demo" clase="icono-amarillo" /> Jugar en modo demo
        </button>
        <button type="button" className="boton boton-grande" onClick={alElegirLastfm}>
          <Icono nombre="lista" clase="icono-verde" /> Usar mi Last.fm
        </button>
      </div>
    </section>
  );
}
