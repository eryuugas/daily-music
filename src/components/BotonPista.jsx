import Icono from './Icono.jsx';

// Pistas extra «comprables»: cada una consume un intento/ronda a cambio de
// una ayuda concreta, con límite por partida según dificultad. Las pistas
// ya compradas se listan encima del botón y quedan en el resultado.
export default function BotonPista({ pistas, maxPistas, puedeComprar, alComprar, siguientePista }) {
  return (
    <div className="pistas-compradas">
      {pistas.map((pista, i) => (
        <p key={i} className="pista-texto">
          <Icono nombre="pista" clase="icono-amarillo" /> Pista comprada: {pista}
        </p>
      ))}
      {puedeComprar && siguientePista && (
        <button type="button" className="boton" onClick={alComprar}>
          <Icono nombre="pista" clase="icono-amarillo" />
          Comprar pista ({siguientePista}) · cuesta 1 intento
          {maxPistas - pistas.length > 1 ? ` · te quedan ${maxPistas - pistas.length}` : ''}
        </button>
      )}
    </div>
  );
}
