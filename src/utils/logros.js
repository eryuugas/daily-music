// Estadísticas y logros a partir de los resultados guardados.
//
// Formato guardado (compatible con lo de siempre, los campos nuevos son
// opcionales): { '2026-12-31': { artista: { ganado, intentos,
//   intentosReales?, pistas?, dificultad?, maxIntentos? }, ... } }
// Los resultados antiguos sin dificultad/pistas cuentan como Normal sin
// pistas, que es lo que eran.
import { calcularRacha } from './racha.js';

export const JUEGOS = ['artista', 'album', 'cancion'];
export const NOMBRES_JUEGO = { artista: 'Artista', album: 'Álbum', cancion: 'Canción' };

// Aplana el objeto de resultados a una lista ordenada por fecha:
// [{ fecha, juego, ganado, intentos, pistas, dificultad, maxIntentos }]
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
        dificultad: r.dificultad || 'normal',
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
    id: 'primer-acierto', icono: 'medalla', titulo: 'Primer acierto',
    descripcion: 'Gana tu primera partida.',
    fechaDe: (lista) => lista.find((r) => r.ganado)?.fecha,
  },
  {
    id: 'a-la-primera', icono: 'diana', titulo: 'A la primera',
    descripcion: 'Acierta un reto en el primer intento.',
    fechaDe: (lista) => lista.find((r) => r.ganado && r.intentos === 1)?.fecha,
  },
  {
    id: 'triplete', icono: 'corona', titulo: 'Triplete',
    descripcion: 'Completa los tres juegos en un mismo día.',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find((f) => JUEGOS.every((j) => resultados[f]?.[j])),
  },
  {
    id: 'triplete-perfecto', icono: 'destellos', titulo: 'Día perfecto',
    descripcion: 'Gana los tres juegos en un mismo día.',
    fechaDe: (lista, resultados) =>
      Object.keys(resultados).sort().find((f) => JUEGOS.every((j) => resultados[f]?.[j]?.ganado)),
  },
  ...[3, 7, 30].map((n) => ({
    id: `racha-${n}`, icono: 'racha', titulo: `Racha de ${n}`,
    descripcion: `Encadena ${n} días seguidos ganando al menos un juego.`,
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
    id: `partidas-${n}`, icono: 'calendario-ok', titulo: `${n} partidas`,
    descripcion: `Juega ${n} partidas en total.`,
    fechaDe: (lista) => lista[n - 1]?.fecha,
  })),
  {
    id: 'sin-pistas-dificil', icono: 'rayo', titulo: 'Sin red',
    descripcion: 'Gana una partida en Difícil sin comprar pistas.',
    fechaDe: (lista) =>
      lista.find((r) => r.ganado && r.dificultad === 'dificil' && r.pistas === 0)?.fecha,
  },
  {
    id: 'coleccionista', icono: 'estrella', titulo: 'Coleccionista',
    descripcion: 'Gana al menos una vez en cada uno de los tres juegos.',
    fechaDe: (lista) => {
      const vistos = new Set();
      for (const r of lista) {
        if (r.ganado) vistos.add(r.juego);
        if (vistos.size === 3) return r.fecha;
      }
      return undefined;
    },
  },
];

// Lista de logros con su estado: [{ id, icono, titulo, descripcion,
// desbloqueado, fecha }]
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
