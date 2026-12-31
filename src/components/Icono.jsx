// Iconos como imágenes SVG servidas por CDN (Lucide vía jsDelivr).
// Se cargan por link, sin instalar paquetes ni guardar ficheros en el repo.
// El color se aplica con filtros CSS (clases .icono-* en estilos.css, con
// valores propios para tema claro y oscuro), porque un <img> no hereda el
// color del texto como haría un SVG inline.
const BASE = 'https://cdn.jsdelivr.net/npm/lucide-static@1.96.0/icons';

// Nombre lógico en español -> fichero del icono en Lucide.
const ICONOS = {
  racha: 'flame',
  ajustes: 'settings',
  artista: 'mic',
  album: 'disc-3',
  cancion: 'headphones',
  cronologia: 'history',
  zoom: 'zoom-in',
  intruso: 'user-x',
  reproducir: 'play',
  compartir: 'share-2',
  trofeo: 'trophy',
  calendario: 'calendar-days',
  acierto: 'check',
  fallo: 'x',
  volver: 'arrow-left',
  musica: 'music',
  saltar: 'skip-forward',
  pista: 'lightbulb',
  siguiente: 'chevron-right',
  anterior: 'chevron-left',
  completado: 'circle-check',
  cargando: 'loader-circle',
  arriba: 'arrow-up',
  abajo: 'arrow-down',
  reloj: 'clock',
  aviso: 'triangle-alert',
  ondas: 'audio-lines',
  estadisticas: 'chart-column',
  medalla: 'medal',
  diana: 'target',
  corona: 'crown',
  destellos: 'sparkles',
  'calendario-ok': 'calendar-check',
  estrella: 'star',
  rayo: 'zap',
  sol: 'sun',
  luna: 'moon',
  idioma: 'languages',
};

// Icono decorativo: el texto que lo acompaña ya dice lo que significa,
// por eso va con alt="" y aria-hidden. Si el icono va solo (botón de
// ajustes), el botón lleva su aria-label.
export default function Icono({ nombre, clase = '', tamano }) {
  const fichero = ICONOS[nombre] || nombre;
  return (
    <img
      className={`icono ${clase}`}
      src={`${BASE}/${fichero}.svg`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      width={tamano}
      height={tamano}
      draggable="false"
    />
  );
}
