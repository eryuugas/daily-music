import Icono from './Icono.jsx';
import { useIdioma } from '../i18n/Idioma.jsx';

// Pistas extra «comprables»: cada una consume un intento/ronda a cambio de
// una ayuda concreta, con límite por partida. Las pistas ya compradas se
// listan encima del botón y quedan en el resultado.
export default function BotonPista({ pistas, maxPistas, puedeComprar, alComprar, siguientePista }) {
  const { t } = useIdioma();
  return (
    <div className="pistas-compradas">
      {pistas.map((pista, i) => (
        <p key={i} className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> {t('pistaComprada', { pista })}
        </p>
      ))}
      {puedeComprar && siguientePista && (
        <button type="button" className="boton" onClick={alComprar}>
          <Icono nombre="pista" clase="icono-amarillo" />
          {t('comprarPista', { que: siguientePista })}
          {maxPistas - pistas.length > 1 ? t('teQuedanPistas', { n: maxPistas - pistas.length }) : ''}
        </button>
      )}
    </div>
  );
}
