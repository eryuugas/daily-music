import { useEffect, useState } from 'react';
import Autocompletar from '../components/Autocompletar.jsx';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { normalizar } from '../utils/semilla.js';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { buscarAlbum } from '../services/itunes.js';
import { MAX_INTENTOS, MAX_PISTAS, etiquetaPistas } from '../utils/reglas.js';
import { useIdioma } from '../i18n/Idioma.jsx';
import BotonPista from '../components/BotonPista.jsx';

// Juego 2: adivinar el álbum a partir de una canción que está dentro.
// Cada fallo desbloquea una pista: otra canción, año/artista, portada más clara.
// Los intentos se guardan en localStorage para retomar al cambiar de ventana.
export default function JuegoAlbum({ albumes, objetivo, fecha, claveProgreso, alTerminar }) {
  const { t } = useIdioma();
  const MAX = MAX_INTENTOS.album;
  const guardado = leerProgreso(claveProgreso, objetivo.nombre);
  const [intentos, setIntentos] = useState(guardado?.intentos || []);
  const [pistasCompradas, setPistasCompradas] = useState(guardado?.pistas || []);
  const [portada, setPortada] = useState(objetivo.portada || null);
  const [anio, setAnio] = useState(objetivo.anio || null);
  const ganado = intentos.some((i) => normalizar(i.nombre) === normalizar(objetivo.nombre));
  // Las pistas compradas consumen intento y también desbloquean pistas
  // progresivas y aclaran la portada, como un fallo más.
  const consumidos = intentos.length + pistasCompradas.length;
  const terminado = ganado || consumidos >= MAX;
  const pistas = consumidos; // nº de pistas desbloqueadas

  useEffect(() => {
    // Portada y año desde iTunes si el catálogo no los trae.
    if (!portada || !anio) {
      buscarAlbum(objetivo.artista, objetivo.nombre)
        .then((r) => {
          if (r?.portada) setPortada(r.portada);
          if (r?.anio) setAnio(r.anio);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objetivo]);

  function intentar(album) {
    if (terminado || intentos.some((i) => i.nombre === album.nombre)) return;
    const nuevos = [...intentos, album];
    setIntentos(nuevos);
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos: nuevos, pistas: pistasCompradas });
    const acierto = normalizar(album.nombre) === normalizar(objetivo.nombre);
    const total = nuevos.length + pistasCompradas.length;
    if (acierto || total >= MAX) {
      alTerminar(acierto, total, { intentosReales: nuevos.length, pistas: pistasCompradas.length, maxIntentos: MAX });
    }
  }

  // Pistas comprables: 1ª el año exacto, 2ª el artista completo.
  const textosPista = [
    anio ? t('pistaAlbumAnio', { anio }) : t('pistaAlbumAnioDesconocido'),
    t('pistaAlbumArtista', { artista: objetivo.artista }),
  ];
  const puedeComprar = !terminado && pistasCompradas.length < MAX_PISTAS && consumidos + 1 < MAX;
  function comprarPista() {
    if (!puedeComprar) return;
    const nuevas = [...pistasCompradas, textosPista[pistasCompradas.length]];
    setPistasCompradas(nuevas);
    guardarProgreso(claveProgreso, objetivo.nombre, { intentos, pistas: nuevas });
  }

  const desenfoque = terminado ? 0 : Math.max(0, 24 - pistas * 6);
  const emojis = intentos.map((i) => (normalizar(i.nombre) === normalizar(objetivo.nombre) ? '🟩' : '⬛')).join('');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono album"><Icono nombre="album" clase="icono-oscuro" /></span>
        {t('albumTitulo')}
      </h2>
      <p className="descripcion-juego">{t('albumDescripcionJuego')}</p>
      <p className="contador-intentos">{t('intentoDe', { n: Math.min(consumidos + 1, MAX), max: MAX })}</p>
      <ul className="pistas">
        <li><Icono nombre="musica" clase="icono-verde" /> «{objetivo.canciones[0]}»</li>
        {pistas >= 1 && objetivo.canciones[1] && (
          <li><Icono nombre="musica" clase="icono-verde" /> {t('tambienContiene', { cancion: objetivo.canciones[1] })}</li>
        )}
        {pistas >= 2 && (
          <li>
            <Icono nombre="calendario" clase="icono-verde" />{' '}
            {t('anioYArtista', { anio: anio || t('desconocido'), inicial: objetivo.artista[0] })}
          </li>
        )}
        {pistas >= 3 && objetivo.canciones[2] && (
          <li><Icono nombre="musica" clase="icono-verde" /> {t('yTambien', { cancion: objetivo.canciones[2] })}</li>
        )}
        {pistas >= 4 && (
          <li><Icono nombre="artista" clase="icono-verde" /> {t('artistaEs', { artista: objetivo.artista })}</li>
        )}
      </ul>
      <BotonPista
        pistas={pistasCompradas}
        maxPistas={MAX_PISTAS}
        puedeComprar={puedeComprar}
        alComprar={comprarPista}
        siguientePista={pistasCompradas.length === 0 ? t('pistaAnioExacto') : t('pistaElArtista')}
      />
      {portada && (
        <img
          className="portada"
          src={portada}
          alt={t('portadaAlt')}
          style={{ filter: `blur(${desenfoque}px)` }}
        />
      )}
      <Autocompletar
        opciones={albumes.map((a) => ({ etiqueta: `${a.nombre} — ${a.artista}`, valor: a }))}
        alElegir={intentar}
        placeholder={t('escribeAlbum')}
        desactivado={terminado}
      />
      {intentos.length > 0 && (
        <ul className="intentos">
          {intentos.map((i, n) => {
            const acierto = normalizar(i.nombre) === normalizar(objetivo.nombre);
            return (
              <li key={n} className={acierto ? 'acierto' : ''}>
                <Icono nombre={acierto ? 'acierto' : 'fallo'} clase={acierto ? 'icono-verde' : 'icono-rojo'} />
                {i.nombre}
              </li>
            );
          })}
        </ul>
      )}
      {terminado && (
        <div className={`resultado ${ganado ? 'ganado' : 'perdido'}`}>
          <Icono nombre={ganado ? 'trofeo' : 'fallo'} clase={ganado ? 'icono-verde' : 'icono-rojo'} />
          <p>
            {ganado ? t('correcto') : t('noHaPodidoSer')}{' '}
            {t('eraAlbumCancion', { titulo: objetivo.nombre, artista: objetivo.artista })}
          </p>
          <Compartir texto={`daily-music 💿 ${fecha}${etiquetaPistas(pistasCompradas.length)}\n${ganado ? consumidos : 'X'}/${MAX} ${emojis}`} />
        </div>
      )}
    </section>
  );
}
