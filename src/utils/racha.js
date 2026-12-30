// Resultados y racha en localStorage (sin cuentas ni servidor).
const CLAVE = 'daily-music-resultados';

export function leerResultados() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || {};
  } catch {
    return {};
  }
}

// Guarda el resultado de un juego en una fecha: { ganado, intentos }
export function guardarResultado(juego, fecha, resultado) {
  const todos = leerResultados();
  todos[fecha] = { ...todos[fecha], [juego]: resultado };
  localStorage.setItem(CLAVE, JSON.stringify(todos));
  return todos;
}

// Racha: días seguidos (contando hoy o ayer) con al menos un juego ganado.
export function calcularRacha(resultados = leerResultados()) {
  let racha = 0;
  const dia = new Date();
  const clave = (d) => d.toISOString().slice(0, 10);
  if (!Object.values(resultados[clave(dia)] || {}).some((r) => r.ganado)) {
    dia.setDate(dia.getDate() - 1); // si hoy aún no, la racha puede seguir viva
  }
  while (Object.values(resultados[clave(dia)] || {}).some((r) => r.ganado)) {
    racha++;
    dia.setDate(dia.getDate() - 1);
  }
  return racha;
}
