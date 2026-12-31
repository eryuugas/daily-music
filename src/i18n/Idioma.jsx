import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { IDIOMAS, LOCALES, traducir } from './textos.js';

// Contexto de idioma: guarda la elección en localStorage, la primera vez
// usa el idioma del navegador (español si empieza por «es», inglés si no)
// y aplica el cambio al instante, sin recargar. También actualiza el
// atributo lang del documento y el título de la pestaña.
const CLAVE_IDIOMA = 'daily-music-idioma';
const ContextoIdioma = createContext(null);

function idiomaInicial() {
  try {
    const guardado = localStorage.getItem(CLAVE_IDIOMA);
    if (IDIOMAS.includes(guardado)) return guardado;
  } catch {
    /* localStorage no disponible: se usa el del navegador */
  }
  return (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function ProveedorIdioma({ children }) {
  const [idioma, setIdioma] = useState(idiomaInicial);

  useEffect(() => {
    document.documentElement.lang = idioma;
    document.title = traducir(idioma, 'tituloDocumento');
    try {
      localStorage.setItem(CLAVE_IDIOMA, idioma);
    } catch {
      /* sin localStorage el idioma dura lo que dure la visita */
    }
  }, [idioma]);

  const t = useCallback(
    (clave, params) => traducir(idioma, clave, params),
    [idioma],
  );

  return (
    <ContextoIdioma.Provider value={{ idioma, setIdioma, t, locale: LOCALES[idioma] }}>
      {children}
    </ContextoIdioma.Provider>
  );
}

// Hook para los componentes: const { t, idioma, setIdioma, locale } = useIdioma();
export function useIdioma() {
  const contexto = useContext(ContextoIdioma);
  if (!contexto) throw new Error('useIdioma necesita <ProveedorIdioma> por encima');
  return contexto;
}
