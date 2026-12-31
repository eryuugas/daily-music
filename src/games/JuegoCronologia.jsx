import { useState } from 'react';
import Compartir from '../components/Compartir.jsx';
import Icono from '../components/Icono.jsx';
import { leerProgreso, guardarProgreso } from '../utils/progreso.js';
import { MAX_INTENTOS } from '../utils/reglas.js';
import { puntuarCronologia } from '../utils/juegosNuevos.js';
import { useIdioma } from '../i18n/Idioma.jsx';

// Juego 4: Cronología. Ordena 5 canciones de más antigua a más reciente
// con botones de subir/bajar (accesible sin arrastrar) y comprueba hasta
// 3 veces. Cada comprobación marca posición exacta / cerca / lejos sin
// revelar los años hasta el final.
export default function JuegoCronologia({ reto, fecha, claveProgreso, alTerminar }) {
  const { t } = useIdioma();
  const MAX = MAX_INTENTOS.cronologia;
  const clave = (c) => `${c.titulo}|${c.artista}`;
  const objetivoId = reto.ordenadas.map(clave).join('>');
  const guardado = leerProgreso(claveProgreso, objetivoId);
  const porClave = new Map(reto.inicial.map((c) => [clave(c), c]));

  const [orden, setOrden] = useState(
    () => guardado?.orden?.map((k) => porClave.get(k)).filter(Boolean) || reto.inicial,
  );
  const [comprobaciones, setComprobaciones] = useState(guardado?.comprobaciones || []);

  const ultima = comprobaciones.at(-1);
  const ganado = ultima?.exactas === 5;
  const terminado = ganado || comprobaciones.length >= MAX;

  function guardar(nuevoOrden, nuevasComprobaciones) {
    guardarProgreso(claveProgreso, objetivoId, {
      orden: nuevoOrden.map(clave),
      comprobaciones: nuevasComprobaciones,
    });
  }

  // Mueve una canción una posición arriba o abajo.
  function mover(indice, delta) {
    if (terminado) return;
    const destino = indice + delta;
    if (destino < 0 || destino >= orden.length) return;
    const nuevo = [...orden];
    [nuevo[indice], nuevo[destino]] = [nuevo[destino], nuevo[indice]];
    setOrden(nuevo);
    guardar(nuevo, comprobaciones);
  }

  function comprobar() {
    if (terminado) return;
    const { marcas, exactas } = puntuarCronologia(orden, reto.ordenadas);
    const nuevas = [...comprobaciones, { orden: orden.map(clave), marcas, exactas }];
    setComprobaciones(nuevas);
    guardar(orden, nuevas);
    if (exactas === 5 || nuevas.length >= MAX) {
      alTerminar(exactas === 5, nuevas.length, {
        intentosReales: nuevas.length,
        pistas: 0,
        maxIntentos: MAX,
        puntos: exactas,
        maxPuntos: 5,
      });
    }
  }

  // Marcas visibles: las de la última comprobación, solo si el orden
  // actual sigue siendo el comprobado (si mueves algo, se limpian).
  const ordenComprobado =
    ultima && ultima.orden.every((k, i) => k === clave(orden[i]));
  const marcas = ordenComprobado || terminado ? ultima?.marcas : null;

  const emojis = comprobaciones
    .map((c) =>
      c.marcas.map((m) => (m === 'exacta' ? '🟩' : m === 'cerca' ? '🟨' : '⬛')).join(''),
    )
    .join('\n');

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono cronologia"><Icono nombre="cronologia" clase="icono-oscuro" /></span>
        {t('cronologiaTitulo')}
      </h2>
      <p className="descripcion-juego">{t('cronologiaDescripcionJuego')}</p>
      <p className="contador-intentos">
        {t('comprobacionDe', { n: Math.min(comprobaciones.length + 1, MAX), max: MAX })}
      </p>

      <ol className="cronologia-lista">
        {orden.map((cancion, i) => (
          <li key={clave(cancion)} className={`cronologia-item ${marcas ? marcas[i] : ''}`}>
            <span className="cronologia-posicion" aria-hidden="true">{i + 1}</span>
            <span className="cronologia-texto">
              <strong>{cancion.titulo}</strong>
              <span>{cancion.artista}</span>
            </span>
            {terminado && <span className="cronologia-anio">{cancion.anio}</span>}
            {!terminado && (
              <span className="cronologia-botones">
                <button
                  type="button"
                  className="boton-mover"
                  onClick={() => mover(i, -1)}
                  disabled={i === 0}
                  aria-label={t('subirCancion', { titulo: cancion.titulo })}
                >
                  <Icono nombre="arriba" clase="icono-verde" />
                </button>
                <button
                  type="button"
                  className="boton-mover"
                  onClick={() => mover(i, 1)}
                  disabled={i === orden.length - 1}
                  aria-label={t('bajarCancion', { titulo: cancion.titulo })}
                >
                  <Icono nombre="abajo" clase="icono-verde" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="nota-ajustes">{t('cronologiaLeyenda')}</p>

      {!terminado && (
        <button type="button" className="boton principal" onClick={comprobar}>
          <Icono nombre="acierto" clase="icono-oscuro" /> {t('comprobarOrden')}
        </button>
      )}

      {terminado && (
        <div className={`resultado ${ganado ? 'ganado' : 'perdido'}`}>
          <Icono nombre={ganado ? 'trofeo' : 'fallo'} clase={ganado ? 'icono-verde' : 'icono-rojo'} />
          <p>
            {ganado
              ? t('cronologiaGanado')
              : t('cronologiaPerdido', { exactas: ultima?.exactas ?? 0 })}
          </p>
          {!ganado && (
            <ol className="cronologia-solucion">
              {reto.ordenadas.map((c) => (
                <li key={clave(c)}>«{c.titulo}» · {c.artista} · {c.anio}</li>
              ))}
            </ol>
          )}
          <Compartir
            texto={`daily-music 🕰️ ${fecha}\n${ganado ? comprobaciones.length : 'X'}/${MAX}\n${emojis}`}
          />
        </div>
      )}
    </section>
  );
}
