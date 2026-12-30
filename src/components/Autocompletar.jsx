import { useMemo, useState } from 'react';
import { normalizar } from '../utils/semilla.js';

// Buscador con sugerencias sobre una lista de opciones { etiqueta, valor }.
export default function Autocompletar({ opciones, alElegir, placeholder, desactivado }) {
  const [texto, setTexto] = useState('');
  const sugerencias = useMemo(() => {
    const q = normalizar(texto);
    if (q.length < 2) return [];
    return opciones.filter((o) => normalizar(o.etiqueta).includes(q)).slice(0, 8);
  }, [texto, opciones]);

  return (
    <div className="autocompletar">
      <input
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={placeholder}
        disabled={desactivado}
        autoComplete="off"
      />
      {sugerencias.length > 0 && (
        <ul>
          {sugerencias.map((o) => (
            <li key={o.etiqueta}>
              <button
                type="button"
                onClick={() => {
                  alElegir(o.valor);
                  setTexto('');
                }}
              >
                {o.etiqueta}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
