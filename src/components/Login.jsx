import { useState } from 'react';
import Icono from './Icono.jsx';
import { iniciarSesionSpotify, uriRedireccion } from '../services/spotify.js';
import ImportarHistorial from './ImportarHistorial.jsx';

// Pantalla de inicio de sesión (#/login).
// Vía principal y gratuita: ListenBrainz (solo tu nombre de usuario, sin
// clave ni suscripción). Spotify queda como opción para quien tenga
// Premium, y demo/Last.fm como alternativas.
export default function Login({
  clientIdInicial,
  listenbrainzInicial,
  errorInicial,
  alGuardarClientId,
  alElegirListenBrainz,
  alElegirHistorial,
  alElegirDemo,
  alElegirLastfm,
}) {
  const [usuarioLb, setUsuarioLb] = useState(listenbrainzInicial || '');
  const [clientId, setClientId] = useState(clientIdInicial || '');
  const [error, setError] = useState(errorInicial || '');
  const [copiado, setCopiado] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const uri = uriRedireccion();

  function jugarConListenBrainz() {
    const limpio = usuarioLb.trim();
    if (!limpio) {
      setError('Escribe tu usuario de ListenBrainz para jugar con tus gustos. Es gratis y no pide clave.');
      return;
    }
    setError('');
    alElegirListenBrainz(limpio);
  }

  async function continuarSpotify() {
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
          <Icono nombre="listenbrainz" clase="icono-oscuro" />
        </span>
        <h2>Juega con tu música, gratis</h2>
        <p>
          Los tres retos diarios saldrán de tus artistas, álbumes y canciones más escuchadas.
          Con <strong>ListenBrainz</strong> no pagas nada ni necesitas claves: solo tu nombre
          de usuario.
        </p>
      </div>

      {error && (
        <p className="aviso error" role="alert">
          <Icono nombre="aviso" clase="icono-rojo" /> {error}
        </p>
      )}

      {/* Vía gratuita principal: ListenBrainz */}
      <div className="login-explicacion login-principal">
        <p>
          <Icono nombre="gratis" clase="icono-verde" /> <strong>ListenBrainz</strong> es el
          registro abierto de escuchas de MusicBrainz. Conecta tu Spotify allí una vez y
          daily-music lee tus tops sin login, sin clave y sin suscripción.
        </p>
        <ol className="login-pasos">
          <li>
            Crea tu cuenta gratis en{' '}
            <a href="https://listenbrainz.org" target="_blank" rel="noreferrer">
              listenbrainz.org <Icono nombre="externo" clase="icono-verde icono-mini" />
            </a>
            .
          </li>
          <li>
            En <strong>Settings → Connect services</strong>, conecta Spotify para que registre
            tus escuchas. Si vienes de Last.fm, puedes importar tu historial en
            Settings → Import listens.
          </li>
          <li>
            Escucha música con normalidad. Las estadísticas se calculan periódicamente, así
            que una cuenta nueva puede tardar unas horas en tener retos (abajo tienes el
            atajo de subir tu historial de Spotify y jugar ya).
          </li>
          <li>Escribe aquí tu usuario de ListenBrainz y a jugar:</li>
        </ol>
      </div>

      <label>
        Tu usuario de ListenBrainz
        <input
          placeholder="tu_usuario"
          autoComplete="username"
          spellCheck="false"
          value={usuarioLb}
          onChange={(e) => setUsuarioLb(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && jugarConListenBrainz()}
        />
      </label>

      <button
        type="button"
        className="boton principal boton-grande boton-spotify"
        onClick={jugarConListenBrainz}
      >
        <Icono nombre="listenbrainz" clase="icono-oscuro" />
        Jugar con ListenBrainz (gratis)
      </button>

      {/* Atajo sin esperas: tu historial de Spotify, procesado en el navegador */}
      <div className="login-alternativas">
        <p className="login-o">o juega ya con tu historial, sin esperar a ListenBrainz</p>
      </div>
      <div className="login-explicacion">
        <ImportarHistorial alImportar={(datos) => datos && alElegirHistorial()} />
      </div>

      {/* Opción Spotify: solo si el dueño de la app tiene Premium */}
      <div className="login-alternativas">
        <p className="login-o">o, si tienes Spotify Premium, entra directo con tu Spotify</p>
      </div>
      <div className="login-explicacion">
        <p>
          <Icono nombre="escudo" clase="icono-verde" /> Spotify limita cada app a{' '}
          <strong>5 personas</strong> y exige que el dueño de la app tenga{' '}
          <strong>Spotify Premium</strong> (quien inicia sesión no lo necesita). Si lo tienes,
          crea tu app gratuita en 2 minutos y pega aquí tu Client ID. Sin compartir tu
          contraseña: el inicio de sesión lo hace Spotify.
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
          onKeyDown={(e) => e.key === 'Enter' && continuarSpotify()}
        />
      </label>

      <button
        type="button"
        className="boton boton-grande boton-spotify"
        onClick={continuarSpotify}
        disabled={entrando}
      >
        <Icono nombre="spotify" clase="icono-verde" />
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
