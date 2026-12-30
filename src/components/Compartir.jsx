import { useState } from 'react';

// Botón para compartir el resultado con emojis (copia al portapapeles).
export default function Compartir({ texto }) {
  const [copiado, setCopiado] = useState(false);
  async function compartir() {
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        setCopiado(true);
      }
    } catch {
      /* el usuario canceló el diálogo de compartir */
    }
  }
  return (
    <button type="button" className="boton" onClick={compartir}>
      {copiado ? '¡Copiado! ✅' : 'Compartir resultado 📋'}
    </button>
  );
}
