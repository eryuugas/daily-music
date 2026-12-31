// Reglas fijas de los tres juegos (sin selector de dificultad: los ajustes
// solo llevan tema e idioma). Intentos normales de siempre y hasta 2 pistas
// comprables por partida, cada una consumiendo un intento/ronda.
export const MAX_INTENTOS = { artista: 8, album: 6, cancion: 5 };
export const SEGUNDOS_CANCION = [1, 2, 4, 8, 16]; // tiempo de escucha por ronda
export const MAX_PISTAS = 2;

// Etiqueta corta para compartir si compró pistas: «· 💡×2».
export const etiquetaPistas = (pistas = 0) => (pistas > 0 ? ` · 💡×${pistas}` : '');
