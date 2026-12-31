// Reglas fijas de los seis juegos (sin selector de dificultad: los
// ajustes solo llevan tema e idioma). Intentos normales de siempre y
// hasta 2 pistas comprables por partida en los juegos de adivinar.
export const MAX_INTENTOS = {
  artista: 8,
  album: 6,
  cancion: 5,
  cronologia: 3, // comprobaciones del orden
  zoom: 6,
  intruso: 3, // rondas
};
export const SEGUNDOS_CANCION = [1, 2, 4, 8, 16]; // tiempo de escucha por ronda
export const MAX_PISTAS = 2;
export const PUNTOS_INTRUSO = 6; // 3 rondas x (intruso + motivo)
export const PUNTOS_PARA_GANAR_INTRUSO = 4;

// Etiqueta corta para compartir si compró pistas: «· 💡×2».
export const etiquetaPistas = (pistas = 0) => (pistas > 0 ? ` · 💡×${pistas}` : '');
