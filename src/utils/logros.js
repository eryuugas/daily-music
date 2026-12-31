// Estadísticas y logros a partir de los resultados guardados.
//
// Formato guardado (compatible con lo de siempre, los campos nuevos son
// opcionales): { '2026-12-31': { artista: { ganado, intentos,
//   intentosReales?, pistas?, maxIntentos? }, ... } }
// Los resultados antiguos sin pistas cuentan como sin pistas, que es lo
// que eran. El título y la descripción de cada logro viven en el
// diccionario i18n (claves logro.<id>.titulo / .descripcion).
import { calcularRacha } from './racha.js';

export const JUEGOS = ['artista', 'album', 'cancion', 'cronologia', 'zoom', 'intruso'];

// Aplana el objeto de resultados a una lista ordenada por fecha:
// [{ fecha, juego, ganado, intentos, pistas, maxIntentos }]
export function aplanarResultados(resultados = {}) {
  const lista = [];
  for (const fecha of Object.keys(resultados).sort()) {
    for (const juego of JUEGOS) {
      const r = resultados[fecha]?.[juego];
      if (!r) continue;
      lista.push({
        fecha,
        juego,
        ganado: Boolean(r.ganado),
        intentos: r.intentos ?? 0,
        pistas: r.pistas ?? 0,
        maxIntentos: r.maxIntentos ?? null,
      });
    }
  }
  return lista;
}

// Mejor racha histórica: días seguidos con al menos un juego ganado.
export function mejorRacha(resultados = {}) {
  const diasGanados = Object.keys(resultados)
    .filter((f) => Object.values(resultados[f] || {}).some((r) => r.ganado))
    .sort();
  let mejor = 0;
  let actual = 0;
  let anterior = null;
  for (const fecha of diasGanados) {
    const dia = new Date(`${fecha}T12:00:00Z`);
    actual = anterior && (dia - anterior) / 86400000 === 1 ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    anterior = dia;
  }
  return mejor;
}

// Estadísticas por juego y totales.
export function estadisticas(resultados = {}) {
  const lista = aplanarResultados(resultados);
  const porJuego = {};
  for (const juego of JUEGOS) {
    const partidas = lista.filter((r) => r.juego === juego);
    const ganadas = partidas.filter((r) => r.ganado);
    porJuego[juego] = {
      partidas: partidas.length,
      ganadas: ganadas.length,
      porcentaje: partidas.length ? Math.round((ganadas.length / partidas.length) * 100) : 0,
      intentosMedios: ganadas.length
        ? Math.round((ganadas.reduce((s, r) => s + r.intentos, 0) / ganadas.length) * 10) / 10
        : null,
      aLaPrimera: ganadas.filter((r) => r.intentos === 1).length,
    };
  }
  return {
    porJuego,
    totalPartidas: lista.length,
    totalGanadas: lista.filter((r) => r.ganado).length,
    diasJugados: new Set(lista.map((r) => r.fecha)).size,
    rachaActual: calcularRacha(resultados),
    mejorRacha: mejorRacha(resultados),
  };
}

// Definición de logros: cada uno sabe si está desbloqueado y, cuando se
// puede saber, en qué fecha se consiguió (para el aviso de «nuevo logro»).
const DEFINICIONES = [
  {
    id: 'primer-acierto', icono: 'medalla',
    fechaDe: (lista) => lista.find((r) => r.ganado)?.fecha,
  },
  {
    id: 'a-la-primera', icono: 'diana',
    fechaDe: (lista) => lista.find((r) => r.ganado && r.intentos === 1)?.fecha,
  },
  {
    // Antes era «los tres juegos»; con seis, el triplete es completar
    // tres en un día y el sextete, los seis. Así nadie pierde el logro.
    id: 'triplete', icono: 'corona',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find(
        (f) => JUEGOS.filter((j) => resultados[f]?.[j]).length >= 3,
      ),
  },
  {
    id: 'triplete-perfecto', icono: 'destellos',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find(
        (f) => JUEGOS.filter((j) => resultados[f]?.[j]?.ganado).length >= 3,
      ),
  },
  {
    id: 'sextete', icono: 'corona',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find((f) => JUEGOS.every((j) => resultados[f]?.[j])),
  },
  {
    id: 'sextete-perfecto', icono: 'destellos',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find((f) => JUEGOS.every((j) => resultados[f]?.[j]?.ganado)),
  },
  ...[3, 7, 30].map((n) => ({
    id: `racha-${n}`, icono: 'racha',
    fechaDe: (lista, resultados) => {
      // Primer día en el que la racha (contando hacia atrás) llega a n.
      const dias = Object.keys(resultados).sort();
      for (const fecha of dias) {
        const hastaEseDia = Object.fromEntries(
          Object.entries(resultados).filter(([f]) => f <= fecha),
        );
        // Racha terminando en `fecha`: se calcula a mano para no depender
        // de la fecha de hoy como hace calcularRacha.
        let racha = 0;
        const dia = new Date(`${fecha}T12:00:00Z`);
        const clave = (d) => d.toISOString().slice(0, 10);
        while (Object.values(hastaEseDia[clave(dia)] || {}).some((r) => r.ganado)) {
          racha++;
          dia.setDate(dia.getUTCDate() - 1);
        }
        if (racha >= n) return fecha;
      }
      return undefined;
    },
  })),
  ...[10, 50, 100].map((n) => ({
    id: `partidas-${n}`, icono: 'calendario-ok',
    fechaDe: (lista) => lista[n - 1]?.fecha,
  })),
  {
    id: 'sin-pistas', icono: 'rayo',
    fechaDe: (lista) => lista.find((r) => r.ganado && r.pistas === 0)?.fecha,
  },
  {
    id: 'coleccionista', icono: 'estrella',
    fechaDe: (lista) => {
      const vistos = new Set();
      for (const r of lista) {
        if (r.ganado) vistos.add(r.juego);
        if (vistos.size === JUEGOS.length) return r.fecha;
      }
      return undefined;
    },
  },
];

// Lista de logros con su estado: [{ id, icono, desbloqueado, fecha }]
export function logros(resultados = {}) {
  const lista = aplanarResultados(resultados);
  return DEFINICIONES.map(({ fechaDe, ...logro }) => {
    const fecha = fechaDe(lista, resultados) || null;
    return { ...logro, desbloqueado: Boolean(fecha), fecha };
  });
}

// Logros que aparecen al pasar de `antes` a `despues` (para el aviso
// discreto al terminar una partida).
export function logrosNuevos(antes = {}, despues = {}) {
  const yaTenias = new Set(logros(antes).filter((l) => l.desbloqueado).map((l) => l.id));
  return logros(despues).filter((l) => l.desbloqueado && !yaTenias.has(l.id));
}
