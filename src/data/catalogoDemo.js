// Catálogo de la web: la única fuente de retos, sin cuentas ni registros.
// Artistas y canciones reales y conocidos; oyentes/década son valores
// aproximados solo para poder comparar en los juegos. El grueso vive en
// tres ficheros por ámbito (español, urbano/latino e internacional) en
// formato compacto de tuplas; aquí se juntan con los originales.
import { ARTISTAS_ES, CANCIONES_ES } from './catalogo-es.js';
import { ARTISTAS_URBANO, CANCIONES_URBANO } from './catalogo-urbano.js';
import { ARTISTAS_INTL, CANCIONES_INTL } from './catalogo-intl.js';

const ARTISTAS_ORIGINALES = [
  { nombre: 'Extremoduro', generos: ['rock español', 'rock'], decada: 1980, oyentes: 900000, pais: 'España' },
  { nombre: 'Robe', generos: ['rock español', 'rock'], decada: 2010, oyentes: 500000, pais: 'España' },
  { nombre: 'Bad Bunny', generos: ['reguetón', 'urbano'], decada: 2010, oyentes: 80000000, pais: 'Puerto Rico' },
  { nombre: 'Quevedo', generos: ['reguetón', 'urbano'], decada: 2020, oyentes: 20000000, pais: 'España' },
  { nombre: 'Rosalía', generos: ['pop', 'flamenco fusión'], decada: 2010, oyentes: 30000000, pais: 'España' },
  { nombre: 'C. Tangana', generos: ['urbano', 'pop'], decada: 2010, oyentes: 8000000, pais: 'España' },
  { nombre: 'Duki', generos: ['trap', 'urbano'], decada: 2010, oyentes: 15000000, pais: 'Argentina' },
  { nombre: 'Karol G', generos: ['reguetón', 'pop'], decada: 2010, oyentes: 45000000, pais: 'Colombia' },
  { nombre: 'Shakira', generos: ['pop', 'latino'], decada: 1990, oyentes: 50000000, pais: 'Colombia' },
  { nombre: 'Manu Chao', generos: ['rock', 'mestizaje'], decada: 1990, oyentes: 4000000, pais: 'Francia' },
  { nombre: 'Estopa', generos: ['pop rock', 'rumba'], decada: 1990, oyentes: 2500000, pais: 'España' },
  { nombre: 'Fito & Fitipaldis', generos: ['rock español', 'pop rock'], decada: 1990, oyentes: 1500000, pais: 'España' },
  { nombre: 'La Oreja de Van Gogh', generos: ['pop'], decada: 1990, oyentes: 6000000, pais: 'España' },
  { nombre: 'Aitana', generos: ['pop'], decada: 2010, oyentes: 9000000, pais: 'España' },
  { nombre: 'Leiva', generos: ['pop rock', 'rock español'], decada: 2010, oyentes: 1200000, pais: 'España' },
  { nombre: 'Vetusta Morla', generos: ['indie', 'rock'], decada: 2000, oyentes: 800000, pais: 'España' },
  { nombre: 'Arctic Monkeys', generos: ['indie', 'rock'], decada: 2000, oyentes: 45000000, pais: 'Reino Unido' },
  { nombre: 'The Strokes', generos: ['indie', 'rock'], decada: 2000, oyentes: 18000000, pais: 'EE. UU.' },
  { nombre: 'Queen', generos: ['rock', 'clásico'], decada: 1970, oyentes: 55000000, pais: 'Reino Unido' },
  { nombre: 'The Beatles', generos: ['rock', 'clásico'], decada: 1960, oyentes: 40000000, pais: 'Reino Unido' },
  { nombre: 'Michael Jackson', generos: ['pop', 'clásico'], decada: 1970, oyentes: 60000000, pais: 'EE. UU.' },
  { nombre: 'Eminem', generos: ['rap', 'hip hop'], decada: 1990, oyentes: 70000000, pais: 'EE. UU.' },
  { nombre: 'Kendrick Lamar', generos: ['rap', 'hip hop'], decada: 2010, oyentes: 55000000, pais: 'EE. UU.' },
  { nombre: 'Daft Punk', generos: ['electrónica', 'dance'], decada: 1990, oyentes: 25000000, pais: 'Francia' },
  { nombre: 'Coldplay', generos: ['pop', 'rock'], decada: 2000, oyentes: 75000000, pais: 'Reino Unido' },
  { nombre: 'Ed Sheeran', generos: ['pop'], decada: 2010, oyentes: 80000000, pais: 'Reino Unido' },
  { nombre: 'Taylor Swift', generos: ['pop', 'country'], decada: 2000, oyentes: 90000000, pais: 'EE. UU.' },
  { nombre: 'Billie Eilish', generos: ['pop', 'alternativo'], decada: 2010, oyentes: 70000000, pais: 'EE. UU.' },
  { nombre: 'Peso Pluma', generos: ['regional mexicano', 'urbano'], decada: 2020, oyentes: 35000000, pais: 'México' },
  { nombre: 'Feid', generos: ['reguetón', 'urbano'], decada: 2010, oyentes: 40000000, pais: 'Colombia' },
];

// Canciones originales: título, artista, álbum y año.
const CANCIONES_ORIGINALES = [
  ['La vereda de la puerta de atrás', 'Extremoduro', 'Yo, minoría absoluta', 2002],
  ['Puta', 'Extremoduro', 'Yo, minoría absoluta', 2002],
  ['So payaso', 'Extremoduro', 'Agila', 1996],
  ['Jesucristo García', 'Extremoduro', 'Rock transgresivo', 1989],
  ['Pedrá', 'Robe', 'Lo que aletea en nuestras cabezas', 2015],
  ['Un suspiro acompasado', 'Robe', 'Lo que aletea en nuestras cabezas', 2015],
  ['Tití me preguntó', 'Bad Bunny', 'Un verano sin ti', 2022],
  ['Ojitos lindos', 'Bad Bunny', 'Un verano sin ti', 2022],
  ['Me porto bonito', 'Bad Bunny', 'Un verano sin ti', 2022],
  ['Columbia', 'Quevedo', 'Donde quiero estar', 2023],
  ['Vista al mar', 'Quevedo', 'Donde quiero estar', 2023],
  ['La falda', 'Quevedo', 'Donde quiero estar', 2023],
  ['Despechá', 'Rosalía', 'Motomami', 2022],
  ['La fama', 'Rosalía', 'Motomami', 2022],
  ['Con altura', 'Rosalía', 'El mal querer', 2018],
  ['Demasiadas mujeres', 'C. Tangana', 'El madrileño', 2021],
  ['Tú me dejaste de querer', 'C. Tangana', 'El madrileño', 2021],
  ['Givenchy', 'Duki', 'Temporada de reggaetón', 2021],
  ['Provenza', 'Karol G', 'Mañana será bonito', 2023],
  ['TQG', 'Karol G', 'Mañana será bonito', 2023],
  ['Hips Don\'t Lie', 'Shakira', 'Oral Fixation Vol. 2', 2005],
  ['Me gustas tú', 'Manu Chao', 'Próxima estación: Esperanza', 2001],
  ['La raja de tu falda', 'Estopa', 'Estopa', 1999],
  ['Por la raja de tu falda', 'Estopa', 'Estopa', 1999],
  ['La casa por el tejado', 'Fito & Fitipaldis', 'Lo más lejos, a tu lado', 2003],
  ['20 de enero', 'La Oreja de Van Gogh', 'Lo que te conté mientras te hacías la dormida', 2003],
  ['Mon amour', 'Aitana', '11 razones', 2020],
  ['Terriblemente cruel', 'Leiva', 'Pólvora', 2014],
  ['Copenhague', 'Vetusta Morla', 'Un día en el mundo', 2008],
  ['Do I Wanna Know?', 'Arctic Monkeys', 'AM', 2013],
  ['R U Mine?', 'Arctic Monkeys', 'AM', 2013],
  ['Last Nite', 'The Strokes', 'Is This It', 2001],
  ['Bohemian Rhapsody', 'Queen', 'A Night at the Opera', 1975],
  ['Love of My Life', 'Queen', 'A Night at the Opera', 1975],
  ['Hey Jude', 'The Beatles', 'Hey Jude', 1970],
  ['Come Together', 'The Beatles', 'Abbey Road', 1969],
  ['Billie Jean', 'Michael Jackson', 'Thriller', 1982],
  ['Beat It', 'Michael Jackson', 'Thriller', 1982],
  ['Lose Yourself', 'Eminem', '8 Mile', 2002],
  ['Without Me', 'Eminem', 'The Eminem Show', 2002],
  ['HUMBLE.', 'Kendrick Lamar', 'DAMN.', 2017],
  ['DNA.', 'Kendrick Lamar', 'DAMN.', 2017],
  ['Get Lucky', 'Daft Punk', 'Random Access Memories', 2013],
  ['Yellow', 'Coldplay', 'Parachutes', 2000],
  ['Shape of You', 'Ed Sheeran', '÷ (Divide)', 2017],
  ['Anti-Hero', 'Taylor Swift', 'Midnights', 2022],
  ['Bad Guy', 'Billie Eilish', 'When We All Fall Asleep, Where Do We Go?', 2019],
  ['Ella baila sola', 'Peso Pluma', 'Génesis', 2023],
  ['Classy 101', 'Feid', 'Inter Shibuya - La Mafia', 2021],
  ['Feliz cumpleaños Ferxxo', 'Feid', 'Feliz cumpleaños Ferxxo, te pirateamos el álbum', 2022],
];

// Tuplas de los ficheros por ámbito -> objetos del formato interno.
const artistaDe = ([nombre, genero1, genero2, decada, oyentes, pais]) => ({
  nombre,
  generos: genero2 ? [genero1, genero2] : [genero1],
  decada,
  oyentes,
  pais,
});
const cancionDe = ([titulo, artista, album, anio]) => ({ titulo, artista, album, anio });

// Sin duplicados entre ámbitos (algún artista latino puede venir en dos
// ficheros): se queda la primera aparición.
const sinDuplicados = (lista, clave) => {
  const vistos = new Set();
  return lista.filter((x) => {
    const k = clave(x).toLowerCase();
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
};

export const ARTISTAS_DEMO = sinDuplicados(
  [
    ...ARTISTAS_ORIGINALES,
    ...ARTISTAS_ES.map(artistaDe),
    ...ARTISTAS_URBANO.map(artistaDe),
    ...ARTISTAS_INTL.map(artistaDe),
  ],
  (a) => a.nombre,
);

export const CANCIONES_DEMO = sinDuplicados(
  [
    ...CANCIONES_ORIGINALES.map(cancionDe),
    ...CANCIONES_ES.map(cancionDe),
    ...CANCIONES_URBANO.map(cancionDe),
    ...CANCIONES_INTL.map(cancionDe),
  ],
  (c) => `${c.titulo}|${c.artista}`,
);

// Álbumes derivados de las canciones (con su tracklist conocido).
export const ALBUMES_DEMO = Object.values(
  CANCIONES_DEMO.reduce((acc, c) => {
    const clave = `${c.album}|${c.artista}`;
    acc[clave] ??= { nombre: c.album, artista: c.artista, anio: c.anio, canciones: [] };
    acc[clave].canciones.push(c.titulo);
    return acc;
  }, {}),
).filter((a) => a.canciones.length >= 2);
