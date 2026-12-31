// Lógica pura de los tres juegos nuevos (cronología, zoom e intruso).
// Todo determinista por fecha: misma semilla para todo el mundo, sin
// servidor. Al ser funciones puras se pueden probar con node.
import { hashTexto } from './semilla.js';

// Generador pseudoaleatorio con semilla (mulberry32): rápido y estable.
export function rngSemilla(texto) {
  let a = hashTexto(texto);
  return function siguiente() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Baraja una copia de la lista con el rng dado (Fisher-Yates).
export function barajar(lista, rng) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/* ---------------- Cronología ---------------- */

// Elige 5 canciones del día con años distintos y bien separados entre sí
// (al menos 3 años entre cada pareja si el catálogo lo permite), para que
// ordenarlas sea un reto justo y no un cara o cruz entre años pegados.
export function cancionesCronologia(canciones, fecha, usuario = 'demo') {
  const rng = rngSemilla(`${fecha}|${usuario}|cronologia`);
  const mezcladas = barajar(canciones, rng);
  for (const separacion of [6, 4, 3, 2, 1]) {
    const elegidas = [];
    for (const c of mezcladas) {
      if (elegidas.length >= 5) break;
      if (elegidas.every((e) => Math.abs(e.anio - c.anio) >= separacion)) {
        elegidas.push(c);
      }
    }
    if (elegidas.length === 5) {
      // Orden inicial desordenado, pero nunca ya ordenado del todo.
      let inicial = barajar(elegidas, rng);
      const ordenadas = [...elegidas].sort((a, b) => a.anio - b.anio);
      if (inicial.every((c, i) => c === ordenadas[i])) {
        inicial = [...inicial.slice(1), inicial[0]];
      }
      return { inicial, ordenadas };
    }
  }
  return { inicial: mezcladas.slice(0, 5), ordenadas: mezcladas.slice(0, 5) };
}

// Puntuación de una comprobación: por cada posición, 'exacta' si la
// canción va ahí, 'cerca' si está a una posición de su sitio y 'lejos'
// en el resto. Devuelve también cuántas exactas hay.
export function puntuarCronologia(orden, ordenadas) {
  const posicionReal = new Map(ordenadas.map((c, i) => [c.titulo + '|' + c.artista, i]));
  const marcas = orden.map((c, i) => {
    const real = posicionReal.get(c.titulo + '|' + c.artista);
    if (real === i) return 'exacta';
    if (Math.abs(real - i) === 1) return 'cerca';
    return 'lejos';
  });
  return { marcas, exactas: marcas.filter((m) => m === 'exacta').length };
}

/* ---------------- Zoom de portada ---------------- */

// Escala de la portada según intentos consumidos: empieza muy ampliada
// (solo se ve un recorte) y se aleja con cada fallo hasta verse entera.
export const ESCALAS_ZOOM = [4.2, 3.1, 2.3, 1.7, 1.3, 1];

// Esquina del recorte inicial, elegida por semilla para que no sea
// siempre el centro: devuelve porcentajes para transform-origin.
export function origenZoom(fecha, usuario = 'demo') {
  const rng = rngSemilla(`${fecha}|${usuario}|zoom-origen`);
  const opciones = [18, 50, 82];
  return {
    x: opciones[Math.floor(rng() * 3)],
    y: opciones[Math.floor(rng() * 3)],
  };
}

/* ---------------- El intruso ---------------- */

export const MOTIVOS_INTRUSO = ['genero', 'decada', 'pais'];

// Valor de un artista para un motivo: género principal, década o país.
export const valorMotivo = (artista, motivo) =>
  motivo === 'genero' ? artista.generos[0] : motivo === 'decada' ? artista.decada : artista.pais;

// ¿Forman los 4 un 3-contra-1 limpio para este motivo? Devuelve el
// artista intruso si exactamente tres comparten valor y uno no.
export function intrusoParaMotivo(cuatro, motivo) {
  const valores = cuatro.map((a) => valorMotivo(a, motivo));
  for (let i = 0; i < 4; i++) {
    const resto = valores.filter((_, j) => j !== i);
    if (resto.every((v) => v === resto[0]) && valores[i] !== resto[0]) {
      return cuatro[i];
    }
  }
  return null;
}

// Genera una ronda válida: tres artistas comparten el motivo y el cuarto
// lo rompe. Además se exige que ningún OTRO motivo forme también un
// 3-contra-1 con un intruso distinto, para que la respuesta sea única.
export function generarRondaIntruso(artistas, rng, motivoForzado) {
  const motivos = motivoForzado ? [motivoForzado] : barajar(MOTIVOS_INTRUSO, rng);
  for (const motivo of motivos) {
    // Grupos de artistas que comparten valor para este motivo.
    const grupos = new Map();
    for (const a of artistas) {
      const v = valorMotivo(a, motivo);
      if (!grupos.has(v)) grupos.set(v, []);
      grupos.get(v).push(a);
    }
    const valoresValidos = [...grupos.entries()].filter(([, g]) => g.length >= 3);
    for (let intento = 0; intento < 300; intento++) {
      const [valor, grupo] = valoresValidos[Math.floor(rng() * valoresValidos.length)];
      const tres = barajar(grupo, rng).slice(0, 3);
      const candidatos = artistas.filter((a) => valorMotivo(a, motivo) !== valor);
      const intruso = candidatos[Math.floor(rng() * candidatos.length)];
      const cuatro = barajar([...tres, intruso], rng);
      // Unicidad: ningún otro motivo debe señalar a otro intruso.
      const ambiguo = MOTIVOS_INTRUSO.some((m) => {
        if (m === motivo) return false;
        const otro = intrusoParaMotivo(cuatro, m);
        return otro && otro !== intruso;
      });
      if (!ambiguo && intrusoParaMotivo(cuatro, motivo) === intruso) {
        return { artistas: cuatro, intruso, motivo, valorCompartido: valor };
      }
    }
  }
  return null;
}

// Las 3 rondas del día, una por motivo en orden barajado por semilla,
// sin repetir artista entre rondas si el catálogo lo permite.
export function rondasIntruso(artistas, fecha, usuario = 'demo') {
  const rng = rngSemilla(`${fecha}|${usuario}|intruso`);
  const motivos = barajar(MOTIVOS_INTRUSO, rng);
  const usados = new Set();
  const rondas = [];
  for (const motivo of motivos) {
    const disponibles = artistas.filter((a) => !usados.has(a.nombre));
    const ronda =
      generarRondaIntruso(disponibles, rng, motivo) ||
      generarRondaIntruso(artistas, rng, motivo);
    if (ronda) {
      ronda.artistas.forEach((a) => usados.add(a.nombre));
      rondas.push(ronda);
    }
  }
  return rondas;
}

// Puntos de una respuesta: 1 por señalar al intruso y 1 por el motivo.
export function puntuarIntruso(ronda, elegido, motivoElegido) {
  return {
    aciertoIntruso: elegido === ronda.intruso.nombre,
    aciertoMotivo: motivoElegido === ronda.motivo,
    puntos:
      (elegido === ronda.intruso.nombre ? 1 : 0) +
      (motivoElegido === ronda.motivo ? 1 : 0),
  };
}
