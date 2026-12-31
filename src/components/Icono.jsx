// Iconos como imágenes SVG servidas por CDN (Lucide vía jsDelivr).
// Se cargan por link, sin instalar paquetes ni guardar ficheros en el repo.
// El color se aplica con filtros CSS (clases .icono-* en estilos.css),
// porque un <img> no hereda el color del texto como haría un SVG inline.
const BASE = 'https://cdn.jsdelivr.net/npm/lucide-static@1.96.0/icons';

// Nombre lógico en español -> fichero del icono en Lucide.
const ICONOS = {
  racha: 'flame',
  ajustes: 'settings',
  artista: 'mic',
  album: 'disc-3',
  cancion: 'headphones',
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
  completado: 'circle-check',
  demo: 'flask-conical',
  cargando: 'loader-circle',
  guardar: 'save',
  arriba: 'arrow-up',
  abajo: 'arrow-down',
  reloj: 'clock',
  aviso: 'triangle-alert',
  ondas: 'audio-lines',
  salir: 'log-out',
  entrar: 'log-in',
  usuario: 'circle-user-round',
  copiar: 'copy',
  externo: 'external-link',
  escudo: 'shield-check',
  lista: 'list-music',
  // ListenBrainz no tiene logo en Simple Icons; cerebro de Lucide le va al pelo.
  listenbrainz: 'brain',
  gratis: 'badge-check',
  estadisticas: 'chart-column',
  medalla: 'medal',
  diana: 'target',
  corona: 'crown',
  destellos: 'sparkles',
  'calendario-ok': 'calendar-check',
  estrella: 'star',
  rayo: 'zap',
  subir: 'upload',
  historial: 'history',
  candado: 'lock',
  borrar: 'trash-2',
  anterior: 'chevron-left',
  dificultad: 'gauge',
};

// Logos de marca (Spotify): Simple Icons vía jsDelivr, también por link.
const LOGOS = {
  spotify: 'https://cdn.jsdelivr.net/npm/simple-icons@13/icons/spotify.svg',
};

// Icono decorativo: el texto que lo acompaña ya dice lo que significa,
// por eso va con alt="" y aria-hidden. Si el icono va solo (botón de
// ajustes), el botón lleva su aria-label.
export default function Icono({ nombre, clase = '', tamano }) {
  const fichero = ICONOS[nombre] || nombre;
  return (
    <img
      className={`icono ${clase}`}
      src={LOGOS[nombre] || `${BASE}/${fichero}.svg`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      width={tamano}
      height={tamano}
      draggable="false"
    />
  );
}
