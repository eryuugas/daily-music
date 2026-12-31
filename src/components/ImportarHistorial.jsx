import { useRef, useState } from 'react';
import Icono from './Icono.jsx';
import {
  leerFicherosHistorial, procesarHistorial, completarAlbumes,
  guardarHistorial, leerHistorial, borrarHistorial,
} from '../services/historialSpotify.js';
import { buscarCancion } from '../services/itunes.js';

// Importar «Mi historial de Spotify»: sube el fichero de datos que Spotify
// deja descargar y los retos salen de tus tops al momento, sin esperar a
// que ListenBrainz calcule estadísticas. Todo se procesa en el navegador.
export default function ImportarHistorial({ alImportar }) {
  const [resumen, setResumen] = useState(() => leerHistorial()?.resumen || null);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(false);
  const inputRef = useRef(null);

  async function alElegirFicheros(e) {
    const ficheros = [...e.target.files];
    e.target.value = ''; // permite volver a elegir el mismo fichero
    if (!ficheros.length) return;
    setError('');
    setProcesando(true);
    try {
      const registros = await leerFicherosHistorial(ficheros);
      // Si el formato no trae álbumes (StreamingHistory), se reconstruyen
      // preguntando a iTunes por tus canciones top.
      const procesados = await completarAlbumes(procesarHistorial(registros), buscarCancion);
      const datos = guardarHistorial(procesados);
      setResumen(datos.resumen);
      alImportar?.(datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  }

  function borrar() {
    borrarHistorial();
    setResumen(null);
    alImportar?.(null);
  }

  return (
    <div className="importar-historial">
      <p>
        <Icono nombre="historial" clase="icono-verde" /> <strong>Mi historial de Spotify</strong>:
        sin esperar a nadie. En Spotify ve a <strong>Cuenta → Privacidad → Descargar tus
        datos</strong> y, cuando te llegue el ZIP, súbelo aquí tal cual (o el{' '}
        <code>StreamingHistory*.json</code> / <code>endsong_*.json</code> de dentro).
      </p>
      <p className="nota-ajustes">
        <Icono nombre="candado" clase="icono-verde icono-mini" /> El fichero se procesa{' '}
        <strong>solo en tu navegador</strong>: no se sube a ningún servidor. Guardamos
        únicamente un resumen con tus tops, no el historial crudo.
      </p>
      {resumen && (
        <p className="resumen-historial">
          <Icono nombre="completado" clase="icono-verde" /> Historial importado el{' '}
          {resumen.importadoEl}: {resumen.escuchas.toLocaleString('es')} escuchas
          {resumen.horas ? ` · ${resumen.horas.toLocaleString('es')} horas` : ''}
          {resumen.desde && resumen.hasta ? ` · de ${resumen.desde} a ${resumen.hasta}` : ''}.
        </p>
      )}
      {error && (
        <p className="aviso error" role="alert">
          <Icono nombre="aviso" clase="icono-rojo" /> {error}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".json,.zip,application/json,application/zip"
        multiple
        hidden
        onChange={alElegirFicheros}
      />
      <button
        type="button"
        className="boton"
        disabled={procesando}
        onClick={() => inputRef.current?.click()}
      >
        <Icono nombre={procesando ? 'cargando' : 'subir'} clase={`icono-verde ${procesando ? 'girando' : ''}`} />
        {procesando ? 'Procesando tu historial…' : resumen ? 'Actualizar con otro fichero' : 'Subir mi historial de Spotify'}
      </button>
      {resumen && (
        <button type="button" className="boton" onClick={borrar}>
          <Icono nombre="borrar" clase="icono-rojo" /> Borrar historial guardado
        </button>
      )}
    </div>
  );
}
