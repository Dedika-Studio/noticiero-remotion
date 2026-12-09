// ====== NOTICIA: Primera tormenta invernal en México ======
// Investigada el sábado 28 de noviembre de 2026.
// Fuentes: El Financiero, Infobae, Heraldo de México, Milenio,
// Maya Comunicación y Reporte Índigo.
// Datos verificados: frente frío n.º 8 + masa de aire ártico,
// Alerta Naranja por lluvias en las 16 alcaldías de CDMX,
// mínima de 3.7 °C en el Ajusco, 50 mm de lluvia en Ajusco,
// nieve en Picacho-Ajusco (km 22.5), Nevado de Toluca cerrado,
// hasta 20 cm de nieve en el Cerro Xocotépetl (Jocotitlán),
// lluvias torrenciales en Guerrero, 13 estados bajo alerta.
// EDITA AQUÍ TUS NOTICIAS: cambia titulares, textos y coordenadas,
// la duración total se calcula sola.
export const BRAND = 'INFONOTICIAS';
export const SUBTITLE = 'México · 28 de noviembre de 2026';
// Gancho de la intro (una frase, lo más fuerte del día). Lo leen
// tanto el video horizontal como el vertical, así que se edita aquí
// y no en Noticiero.tsx.
export const INTRO_HOOK = 'México amaneció bajo la nieve. Llegó la primera tormenta invernal.';

// ====== LOCUCIÓN (Fish Audio, voz "Noticias ALAN") ======
// Cada escena dura lo que dura su voz + 12 frames (0.4 s) de pausa,
// para que la última palabra no se corte al cambiar de escena.
// Duraciones medidas con ffprobe (30 fps):
// intro 3.87 s -> 116 f, ajusco 6.37 s -> 192 f,
// toluca 6.84 s -> 206 f, jocotitlán 6.37 s -> 192 f,
// guerrero 6.30 s -> 189 f, cierre 3.74 s -> 112 f.
// Los audios viven en public/audio/ y se conectan en Noticiero.tsx
// con <Sequence> + <Audio>: un <Audio> suelto suena desde el frame 0
// y se solapa con los demás, por eso cada segmento va en su Sequence.
export const INTRO_VOICE = 'audio/01-intro.mp3';
export const OUTRO_VOICE = 'audio/06-cierre.mp3';

// ====== CLIPS DE APOYO (6 s cada uno, 1280x720, 30 fps) ======
// REGLA (corrección de Francisco, 28 nov 2026): nada de imágenes
// genéricas de nieve. Cada clip tiene que ser del lugar exacto que
// se menciona, del evento del 28 nov 2026, de preferencia video y
// si no hay video, foto verificada de ese lugar y esa fecha.
// Los clips de Mixkit se quitaron por eso: eran bosque/carretera/
// pinos/lluvia genéricos, no del Ajusco, ni del Nevado, ni del
// Xocotépetl, ni de Guerrero.
// Para cambiar un clip, pon el archivo en public/clips/ y cambia
// aquí el nombre en `clip` y su póster en `img`.
export type Story = {
  city: string;
  state?: string; // estado exacto según src/states-mx-us.json
  // (CDMX = 'Distrito Federal', Estado de México = 'México');
  // el video vertical lo remarca en rojo. Si falta, no se remarca.
  lon: number;
  lat: number;
  tag: string;
  headline: string;
  sub: string;
  clip: string; // ruta en public/, p. ej. 'clips/ajusco.mp4'
  img: string; // póster del clip, p. ej. 'img/ajusco.jpg'
  clipLabel: string; // texto que sale sobre el clip
  voice: string; // locución de esta escena, en public/audio/
  dur: number; // frames de esta escena (voz + 12 f de pausa)
  vertical: boolean; // true: el clip es vertical (720x1280) y su
  // panel se hace vertical, con titular y datos a la derecha
  datos: string[]; // hechos verificados de esta escena, se muestran
  // a la derecha del panel cuando el clip es vertical
};

export const STORIES: Story[] = [
  {
    city: 'Ciudad de México',
    state: 'Distrito Federal',
    lon: -99.27,
    lat: 19.22,
    tag: 'CLIMA',
    headline: 'Nieve en el Ajusco por la primera tormenta invernal',
    sub: 'Ciudad de México · Mínima de 3.7 °C en el Ajusco',
    clip: 'clips/ajusco.mp4',
    img: 'img/ajusco.jpg',
    clipLabel: 'AJUSCO, TLALPAN · 28 NOV 2026 · N+',
    voice: 'audio/02-ajusco.mp3',
    dur: 204,
    vertical: true,
    datos: ['Mínima de 3.7 °C en el Ajusco', '50 mm de lluvia, la más alta en CDMX', 'Parque Ajusco cerrado'],
  },
  {
    city: 'Nevado de Toluca',
    state: 'México',
    lon: -99.76,
    lat: 19.1,
    tag: 'CLIMA',
    headline: 'Cierran los accesos al Nevado de Toluca',
    sub: 'Estado de México · Intensa nevada',
    clip: 'clips/toluca.mp4',
    img: 'img/toluca.jpg',
    clipLabel: 'NEVADO DE TOLUCA · 28 NOV 2026 · MILENIO',
    voice: 'audio/03-toluca.mp3',
    dur: 218,
    vertical: false,
    datos: ['Accesos cerrados por la nevada', 'Policía de Alta Montaña en vigilancia'],
  },
  {
    city: 'Jocotitlán',
    state: 'México',
    lon: -99.79,
    lat: 19.7,
    tag: 'CLIMA',
    headline: 'Hasta 20 cm de nieve en el Cerro Xocotépetl',
    sub: 'Jocotitlán, Estado de México',
    clip: 'clips/jocotitlan.mp4',
    img: 'img/jocotitlan.jpg',
    clipLabel: 'CERRO JOCOTITLÁN · 28 NOV 2026 · N+',
    voice: 'audio/04-jocotitlan.mp3',
    dur: 204,
    vertical: true,
    datos: ['Hasta 20 cm de nieve acumulada', 'Acceso al Cerro Xocotépetl restringido'],
  },
  {
    city: 'Acapulco',
    state: 'Guerrero',
    lon: -99.91,
    lat: 16.85,
    tag: 'CLIMA',
    headline: 'Lluvias torrenciales en Guerrero',
    sub: 'Guerrero · Alerta en 13 estados del país',
    clip: 'clips/guerrero.mp4',
    img: 'img/guerrero.jpg',
    clipLabel: 'ACAPULCO · 28 NOV 2026 · LO REAL DE GUERRERO',
    voice: 'audio/05-guerrero.mp3',
    dur: 201,
    vertical: true,
    datos: ['Lluvia torrencial de 150 a 250 mm', '13 estados del país bajo alerta'],
  },
];

// Fuentes de los clips montados (todos del 28 nov 2026, verificados
// con fotogramas; los originales completos están en tmp/real/):
// - Ajusco: reel N+ "Nevadas en Edomex y CDMX", segmento 23-29 s:
//   pinos nevados en Tlalpan, con el texto en pantalla "En la zona
//   del Ajusco, en Tlalpan, hay hielo en las zonas altas" y
//   "Tlalpan, CDMX · Noviembre 28, 2026".
//   https://www.facebook.com/reel/1467104418116274/
// - Nevado de Toluca: Milenio, "Cierran Nevado de Toluca"
//   (YouTube P8-rljYH64A), segmento 62-68 s: acceso nevado con
//   valla y postes, recortado al video interior para quitar el
//   marco del estudio.
//   https://www.youtube.com/watch?v=P8-rljYH64A
// - Jocotitlán: mismo reel N+, segmento 10-16 s: antenas de
//   telecomunicaciones nevadas del Cerro Jocotitlán, con el texto
//   "Jocotitlán, Edomex · Noviembre 28, 2026" y "La primera
//   tormenta invernal cubrió de blanco". Fuente original de la
//   imagen: Facebook Operadores Cerro Jocotitlán.
// - Guerrero: Lo Real De Guerrero, reel del 28 nov, segmento
//   82-88 s: panorámica de Acapulco bajo cielo gris de lluvia,
//   con el mar al fondo.
//   https://www.facebook.com/reel/2401255734010029/
// REGLA (Francisco, 29 nov 2026): los videos largos se cortan con
// ffmpeg a 6 s y se ponen horizontales; pero si el video es vertical,
// NO se fuerza a horizontal con fondo desenfocado: el contenedor del
// video se hace vertical y los textos se reacomodan a su lado.
// PANEL VERTICAL GRANDE (Francisco, 29 nov 2026): las tarjetas
// verticales se veían chicas. El panel vertical es de 489x870,
// desde la altura del EN VIVO (y 120) hasta el cintillo (y 990),
// y el titular con los datos va a la derecha. El video del 28 nov
// v1 quedó con panel 320x569; la v2 ya lleva el panel grande.
// CADA CLIP DURA LO MISMO QUE SU ESCENA (dur): si el clip fuera
// más corto, el último cuadro se quedaría congelado hasta que
// cambiara la escena. Ajusco 6.8 s, Toluca 7.27 s, Jocotitlán
// 6.8 s, Guerrero 6.7 s. OJO Ajusco: la foto del Ajusco en el reel
// N+ solo dura ~5 s (23.5-28.5, a los 29 s entra el muñeco de
// nieve), así que su clip es un zoom lento continuo de 6.8 s
// generado desde esa foto verificada, no un corte del reel.
// Por eso cada historia lleva `vertical: true/false` y, en las
// verticales, `datos` (2-3 hechos verificados) para rellenar el
// espacio a la derecha del panel. Todos van sin el audio original:
// la única voz del video es la locución.
// NO se pudo bajar de YouTube: La Jornada Short OEMMlcLlYaE ni los
// tres videos de El Informador (S1D0wuBQ9Nk, _nwoi3OhYkk,
// HxU6O8Cq9Jc) — YouTube pide inicio de sesión ("confirma que no
// eres un robot"). Fotos verificadas de Jocotitlán (Ayuntamiento /
// Operadores Cerro Jocotitlán, con "2026" escrito en la nieve):
// https://www.infobae.com/mexico/2026/11/28/las-impactantes-imagenes-de-jocotitlan-cubierto-de-nieve-que-sorprenden-al-edomex/

// ====== TIEMPOS ======
export const FPS = 30;
export const INTRO = 128; // 4.27 s: voz 3.87 s + 0.4 s de pausa
export const OUTRO = 124; // 4.13 s: voz 3.74 s + 0.4 s de pausa
export const TRAVEL = 50; // frames que tarda el globo en girar a cada ciudad

// Frame global en el que empieza cada historia (tras la intro).
export const storyStart = (i: number): number => {
  let s = INTRO;
  for (let k = 0; k < i; k++) s += STORIES[k].dur;
  return s;
};

// Frame global en el que termina la última historia (= empieza el outro).
export const storiesEnd = (): number => storyStart(STORIES.length);

export const TOTAL = storiesEnd() + OUTRO; // 1079 frames = 35.97 s
