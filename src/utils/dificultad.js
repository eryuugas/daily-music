// Dificultad de los retos diarios.
//
// Afecta de verdad a tres cosas:
// 1. De qué zona de tus tops sale el reto del día (ver `zonaDeTops`).
// 2. Cuántos intentos/rondas tienes en cada juego.
// 3. Cuántas pistas extra puedes comprar (cada una consume un intento).
//
// - Fácil:   retos de tu top más escuchado, más intentos y fragmentos
//            de escucha más largos desde el principio.
// - Normal:  como hasta ahora, retos de todos tus tops.
// - Difícil: retos de la zona menos escuchada de tus tops y menos intentos.
//
// La dificultad elegida se guarda en el resultado del día y sale en el
// texto de compartir, para que comparar resultados sea justo.
export const DIFICULTADES = {
  facil: {
    id: 'facil',
    texto: 'Fácil',
    descripcion: 'Retos de tu top más escuchado y más intentos.',
    intentos: { artista: 10, album: 8 },
    segundosCancion: [2, 4, 8, 16, 30],
    maxPistas: 2,
  },
  normal: {
    id: 'normal',
    texto: 'Normal',
    descripcion: 'Retos de todos tus tops, como hasta ahora.',
    intentos: { artista: 8, album: 6 },
    segundosCancion: [1, 2, 4, 8, 16],
    maxPistas: 2,
  },
  dificil: {
    id: 'dificil',
    texto: 'Difícil',
    descripcion: 'Retos de la zona menos escuchada de tus tops y menos intentos.',
    intentos: { artista: 6, album: 5 },
    segundosCancion: [1, 2, 4, 7],
    maxPistas: 1,
  },
};

export const dificultadValida = (id) => (DIFICULTADES[id] ? id : 'normal');

// Intentos máximos de un juego según dificultad (la canción va por rondas:
// su máximo es el nº de fragmentos).
export function maxIntentos(dificultad, juego) {
  const d = DIFICULTADES[dificultadValida(dificultad)];
  return juego === 'cancion' ? d.segundosCancion.length : d.intentos[juego];
}

// Zona de la lista de la que puede salir el reto del día según dificultad.
// `peso` ordena de más a menos escuchado/popular (reproducciones en tus
// tops; en demo, oyentes del artista). Sin pesos útiles se usa el orden
// que ya trae la lista (los tops vienen ordenados por escuchas).
// - Fácil: primer cuarto (mínimo 5).
// - Normal: toda la lista.
// - Difícil: mitad menos escuchada (si la lista es corta, la segunda mitad).
export function zonaDeTops(lista, dificultad, peso = (x) => x.reproducciones ?? x.oyentes ?? null) {
  if (!lista?.length) return lista || [];
  const nivel = dificultadValida(dificultad);
  if (nivel === 'normal' || lista.length <= 5) return lista;
  const conPeso = lista.some((x) => peso(x) != null);
  const ordenada = conPeso
    ? [...lista].sort((a, b) => (peso(b) ?? 0) - (peso(a) ?? 0))
    : lista;
  if (nivel === 'facil') return ordenada.slice(0, Math.max(5, Math.ceil(ordenada.length / 4)));
  return ordenada.slice(Math.floor(ordenada.length / 2));
}

// Etiqueta corta para compartir: «· Fácil», «· Difícil» (Normal no se marca,
// para que el texto de siempre no cambie) y «· 💡×2» si compró pistas.
export function etiquetaCompartir(dificultad, pistas = 0) {
  const nivel = dificultadValida(dificultad);
  const partes = [];
  if (nivel !== 'normal') partes.push(DIFICULTADES[nivel].texto);
  if (pistas > 0) partes.push(`💡×${pistas}`);
  return partes.length ? ` · ${partes.join(' · ')}` : '';
}
