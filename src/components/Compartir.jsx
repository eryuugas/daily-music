import { useState } from 'react';
import Icono from './Icono.jsx';
import { useIdioma } from '../i18n/Idioma.jsx';

// Botón para compartir el resultado con emojis (copia al portapapeles).
export default function Compartir({ texto }) {
  const { t } = useIdioma();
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
      <Icono nombre={copiado ? 'completado' : 'compartir'} clase="icono-verde" />
      {copiado ? t('copiado') : t('compartirResultado')}
    </button>
  );
}
