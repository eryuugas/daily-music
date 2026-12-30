import { useState } from 'react';

// Ajustes: usuario/clave de Last.fm y hueco preparado para Spotify (v0.2+).
// Todo se guarda solo en el navegador del usuario (localStorage).
export default function Ajustes({ ajustes, alGuardar }) {
  const [borrador, setBorrador] = useState(ajustes);
  const campo = (clave) => ({
    value: borrador[clave] || '',
    onChange: (e) => setBorrador({ ...borrador, [clave]: e.target.value.trim() }),
  });

  return (
    <section className="tarjeta">
      <h2>⚙️ Ajustes</h2>
      <p>
        Sin configurar nada juegas en <strong>modo demo</strong> con datos de ejemplo. Para que los
        retos salgan de <em>tus</em> gustos, conecta Last.fm: crea tu cuenta, activa el scrobbling
        desde Spotify y pega aquí tu usuario y una clave API gratuita (
        <a href="https://www.last.fm/api/account/create" target="_blank" rel="noreferrer">
          last.fm/api/account/create
        </a>
        ).
      </p>
      <label>
        Usuario de Last.fm
        <input placeholder="tu_usuario" {...campo('lastfmUsuario')} />
      </label>
      <label>
        Clave API de Last.fm
        <input placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" {...campo('lastfmClave')} />
      </label>
      <label>
        Client ID de Spotify (próximamente, modo «trae tu propia app»)
        <input placeholder="Aún no activo en v0.1" disabled {...campo('spotifyClientId')} />
      </label>
      <button type="button" className="boton principal" onClick={() => alGuardar(borrador)}>
        Guardar y cargar mis gustos
      </button>
    </section>
  );
}
