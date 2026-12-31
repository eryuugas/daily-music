import Icono from './Icono.jsx';
import { useIdioma } from '../i18n/Idioma.jsx';

// Ajustes (la rueda): SOLO modo claro/oscuro e idioma español/inglés.
// Sin cuentas ni fuentes: los retos salen del catálogo de la web.
// El tema lo guarda App en localStorage; el idioma, el proveedor i18n.
export default function Ajustes({ tema, alCambiarTema }) {
  const { t, idioma, setIdioma } = useIdioma();

  const opcionesTema = [
    { id: 'claro', icono: 'sol', texto: t('temaClaro') },
    { id: 'oscuro', icono: 'luna', texto: t('temaOscuro') },
  ];
  const opcionesIdioma = [
    { id: 'es', texto: t('idiomaEs') },
    { id: 'en', texto: t('idiomaEn') },
  ];

  return (
    <section className="tarjeta ventana-juego">
      <h2 className="titulo-juego">
        <span className="titulo-juego-icono ajustes"><Icono nombre="ajustes" clase="icono-oscuro" /></span>
        {t('ajustes')}
      </h2>
      <p className="descripcion-juego">{t('ajustesDescripcion')}</p>

      <h3 className="titulo-seccion">{t('tema')}</h3>
      <div className="selector-opciones" role="radiogroup" aria-label={t('tema')}>
        {opcionesTema.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            role="radio"
            aria-checked={tema === opcion.id}
            className={`boton ${tema === opcion.id ? 'principal' : ''}`}
            onClick={() => alCambiarTema(opcion.id)}
          >
            <Icono nombre={opcion.icono} clase={tema === opcion.id ? 'icono-oscuro' : 'icono-verde'} />
            {opcion.texto}
          </button>
        ))}
      </div>

      <h3 className="titulo-seccion">
        <Icono nombre="idioma" clase="icono-verde" /> {t('idioma')}
      </h3>
      <div className="selector-opciones" role="radiogroup" aria-label={t('idioma')}>
        {opcionesIdioma.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            role="radio"
            aria-checked={idioma === opcion.id}
            className={`boton ${idioma === opcion.id ? 'principal' : ''}`}
            onClick={() => setIdioma(opcion.id)}
          >
            {opcion.texto}
          </button>
        ))}
      </div>
    </section>
  );
}
