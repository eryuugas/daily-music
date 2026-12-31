// Progreso en curso de cada juego en localStorage.
// Al ser cada juego una ventana distinta, al volver al inicio el componente
// se desmonta: guardar los intentos permite retomar la partida donde iba
// y mostrar el estado «en curso» en la pantalla de inicio.
const CLAVE = 'daily-music-progreso';

function leerTodo() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || {};
  } catch {
    return {};
  }
}

// clave: identificador único de la partida (fecha + usuario + juego).
// Devuelve el progreso guardado o null si no hay o es de otro objetivo.
export function leerProgreso(clave, objetivo) {
  const guardado = leerTodo()[clave];
  if (!guardado || guardado.objetivo !== objetivo) return null;
  return guardado.datos;
}

export function guardarProgreso(clave, objetivo, datos) {
  const todo = leerTodo();
  todo[clave] = { objetivo, datos };
  // Limpieza: fuera partidas de días anteriores para no acumular basura.
  const hoy = new Date().toISOString().slice(0, 10);
  for (const k of Object.keys(todo)) {
    if (!k.startsWith(hoy)) delete todo[k];
  }
  localStorage.setItem(CLAVE, JSON.stringify(todo));
}

// Nº de intentos consumidos en curso de un juego hoy (para la tarjeta del
// inicio). Cada juego guarda su progreso con su forma: intentos (artista,
// álbum, canción, zoom), comprobaciones (cronología) o respuestas
// (intruso); las pistas compradas también consumen intento y van aparte.
// La clave lleva «demo» como siempre, para no perder la partida de hoy.
export function intentosEnCurso(fecha, juego) {
  const guardado = leerTodo()[`${fecha}|demo|${juego}`];
  const datos = guardado?.datos || {};
  const base =
    datos.intentos?.length || datos.comprobaciones?.length || datos.respuestas?.length || 0;
  return base + (datos.pistas?.length || 0);
}
