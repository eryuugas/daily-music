// Semilla diaria determinista: misma fecha + mismo usuario => mismo reto,
// sin servidor. Hash sencillo tipo FNV-1a.
export function hoyISO(fecha = new Date()) {
  return fecha.toISOString().slice(0, 10);
}

export function hashTexto(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Elige un elemento de la lista según fecha, usuario y juego.
export function elegirDelDia(lista, usuario, juego, fecha = hoyISO()) {
  if (!lista?.length) return null;
  const indice = hashTexto(`${fecha}|${usuario || 'demo'}|${juego}`) % lista.length;
  return lista[indice];
}

// Normaliza para comparar/buscar sin acentos ni mayúsculas.
export function normalizar(texto = '') {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
