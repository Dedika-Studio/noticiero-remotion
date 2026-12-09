// ====== NOTICIERO VERTICAL (1080x1920) ======
// El mismo noticiero largo (mismas noticias, misma locución, misma
// duración) en formato vertical, para Facebook y TikTok. (Extra de
// Francisco, 30 nov 2026: el largo horizontal sigue yendo solo a
// YouTube; este vertical se suma y va a MUSE REELS.)
// Diseño: el de los cortos InfoNoticias (aprobado v8) — globo de
// fondo con zoom in/out a cada ciudad, estado remarcado en rojo,
// titular + clip + datos en la zona segura — pero con la estructura
// del largo: intro con marca y gancho, 12-15 noticias y outro.
// Los clips verticales usan la versión 1280x720 con fondo
// desenfocado (<nombre>-h.mp4), igual que en los cortos; los
// horizontales se usan tal cual. El gancho (INTRO_HOOK) y el estado
// de cada noticia se leen de data.ts, igual que el horizontal.
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {geoDistance, geoGraticule10, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import land50 from 'world-atlas/land-50m.json';
import statesGeo from './states-mx-us.json';
import {BRAND, INTRO, INTRO_HOOK, INTRO_VOICE, OUTRO, OUTRO_VOICE, STORIES, SUBTITLE, TOTAL, TRAVEL, storiesEnd, storyStart} from './data';

const LAND: any = feature(land50 as any, (land50 as any).objects.land);
const GRAT = geoGraticule10();
// Estados de México y EEUU (Natural Earth 10m, recortado): se remarca
// en rojo el estado de la escena durante el zoom y toda la nota.
const STATES: any[] = (statesGeo as any).features;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

// ---------- Cámara: zoom in/out por noticia (como los cortos) ----------
// Escala 480 = globo completo, 2600 = mapa muy de cerca del lugar.
// Zoom in en TRAVEL (50 f) al empezar cada noticia, se mantiene
// durante la noticia, zoom out en ZOOM_OUT (40 f) al final, antes
// de pasar a la siguiente ciudad. El globo se queda ancho durante
// la intro y el outro.
const ZOOM_OUT = 40;
type Cam = {f: number; lon: number; lat: number; scale: number; cx: number; cy: number};
const KEYS: Cam[] = [
  {f: 0, lon: -102, lat: 23, scale: 480, cx: 540, cy: 900}, // globo ancho en la intro
  {f: INTRO, lon: -102, lat: 23, scale: 480, cx: 540, cy: 900}, // sigue ancho al empezar la primera noticia
];
STORIES.forEach((s, i) => {
  const start = storyStart(i);
  const end = start + s.dur;
  KEYS.push({f: start + TRAVEL, lon: s.lon, lat: s.lat, scale: 2600, cx: 540, cy: 400}); // zoom in a la ciudad
  if (i < STORIES.length - 1) {
    KEYS.push({f: end - ZOOM_OUT, lon: s.lon, lat: s.lat, scale: 2600, cx: 540, cy: 400}); // mantiene el zoom
    KEYS.push({f: end, lon: -102, lat: 23, scale: 480, cx: 540, cy: 900}); // zoom out (termina cuando empieza la siguiente)
  } else {
    KEYS.push({f: end - ZOOM_OUT, lon: s.lon, lat: s.lat, scale: 2600, cx: 540, cy: 400}); // mantiene el zoom
    KEYS.push({f: end, lon: -102, lat: 23, scale: 480, cx: 540, cy: 900}); // zoom out (empieza el outro)
    KEYS.push({f: TOTAL, lon: -102, lat: 23, scale: 480, cx: 540, cy: 900}); // globo ancho en el outro
  }
});

const getCam = (f: number): Cam => {
  let a = KEYS[0];
  let b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
      a = KEYS[i];
      b = KEYS[i + 1];
      break;
    }
  }
  const t = Easing.inOut(Easing.cubic)((f - a.f) / Math.max(1, b.f - a.f));
  const lerp = (x: number, y: number) => x + (y - x) * t;
  return {f, lon: lerp(a.lon, b.lon), lat: lerp(a.lat, b.lat), scale: lerp(a.scale, b.scale), cx: lerp(a.cx, b.cx), cy: lerp(a.cy, b.cy)};
};

// Clip para el panel horizontal (980x480): los clips verticales usan
// la versión 1280x720 con fondo desenfocado (<nombre>-h.mp4), igual
// que en los cortos; los horizontales se usan tal cual.
const clipSrc = (s: (typeof STORIES)[number]) => (s.vertical ? s.clip.replace(/\.mp4$/, '-h.mp4') : s.clip);

export const NoticieroVertical: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = 30;

  const cam = getCam(frame);
  const z = cam.scale / 530; // factor de zoom (1 = globo completo)

  const projection = useMemo(() => geoOrthographic().clipAngle(90), []);
  projection.translate([cam.cx, cam.cy]);
  projection.scale(cam.scale);
  projection.rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection);
  const landD = path(LAND) ?? '';
  const gratD = path(GRAT) ?? '';

  const visible = (lon: number, lat: number) => geoDistance([lon, lat], [cam.lon, cam.lat]) < Math.PI / 2 - 0.06;

  // Escena activa según duraciones por historia (cada una dura su voz + pausa)
  let idx = -1;
  let segStart = INTRO;
  for (let i = 0; i < STORIES.length; i++) {
    if (frame >= storyStart(i) && frame < storyStart(i) + STORIES[i].dur) {
      idx = i;
      segStart = storyStart(i);
      break;
    }
  }
  const inStories = idx >= 0;
  const segDur = idx >= 0 ? STORIES[idx].dur : 0;
  const story = idx >= 0 ? STORIES[idx] : null;
  const isLast = idx === STORIES.length - 1;
  const storyEnd = idx >= 0 ? segStart + segDur : 0;
  const aidsStart = idx >= 0 ? segStart + TRAVEL : 0;
  const aidsEnd = idx >= 0 ? storyEnd - ZOOM_OUT : 0;

  // Estado remarcado: aparece durante el zoom in, se mantiene toda la
  // nota y se apaga en el zoom out. Si la historia no trae `state`,
  // no se remarca nada.
  const stateGeo = story && story.state ? STATES.find((f: any) => f.properties.name === story.state) : null;
  const stateD = stateGeo ? path(stateGeo) ?? '' : '';
  const stateIn = inStories ? interpolate(frame, [segStart, segStart + TRAVEL], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  const stateOut = inStories ? interpolate(frame, [aidsEnd, storyEnd], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;
  const stateOp = stateIn * stateOut;

  // Ayudas visuales: entran con spring cuando termina el zoom in y
  // salen en los últimos 10 f antes de que empiece el zoom out.
  const aidsIn = inStories ? spring({frame: frame - aidsStart, fps, config: {damping: 200}}) : 0;
  const aidsOut = inStories ? (isLast ? 1 : interpolate(frame, [aidsEnd - 10, aidsEnd], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})) : 0;
  const aidsOp = aidsIn * aidsOut;

  // Marcador: aparece al final del zoom in (últimos 12 f del zoom)
  // y se apaga en el zoom out.
  const mIn = inStories ? spring({frame: frame - (segStart + TRAVEL - 12), fps, config: {damping: 12}}) : 0;
  const pulse = (frame % 45) / 45;
  const mScale = Math.min(3.5, Math.max(0.6, z)); // el marcador crece con el zoom
  const labelScale = Math.min(2, Math.max(0.8, z)); // la etiqueta no crece tanto

  // Intro / outro
  const introOp = interpolate(frame, [0, 25, INTRO - 25, INTRO], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const outroStart = storiesEnd();
  const outroOp = interpolate(frame, [outroStart, outroStart + 25, TOTAL - 10], [0, 1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeAll = interpolate(frame, [TOTAL - 20, TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const p = story ? projection([story.lon, story.lat]) : null;
  const showMarker = inStories && story && frame >= segStart + TRAVEL - 12 && visible(story.lon, story.lat) && p;
  const lw = story ? story.city.length * 17 * labelScale + 44 * labelScale : 0;

  return (
    <AbsoluteFill style={{background: '#01030a', fontFamily: FONT, opacity: fadeAll}}>
      {/* Locución: intro + cada segmento en su Sequence + outro.
          Un <Audio> suelto suena desde el frame 0 y se solapa con los
          demás; startFrom solo recorta, no retrasa. */}
      <Sequence from={0} durationInFrames={INTRO}>
        <Audio src={staticFile(INTRO_VOICE)} />
      </Sequence>
      {STORIES.map((s, i) => (
        <Sequence key={i} from={storyStart(i)} durationInFrames={s.dur}>
          <Audio src={staticFile(s.voice)} />
        </Sequence>
      ))}
      <Sequence from={outroStart} durationInFrames={OUTRO}>
        <Audio src={staticFile(OUTRO_VOICE)} />
      </Sequence>

      {/* Fondo: resplandores */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% -10%, #0b2a6b 0%, #030a1e 45%, #01030a 100%)'}} />
      <div style={{position: 'absolute', left: -200, top: 900, width: 800, height: 800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,170,200,0.5) 0%, rgba(30,170,200,0) 65%)'}} />
      <div style={{position: 'absolute', left: 500, top: 1400, width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(210,40,80,0.45) 0%, rgba(210,40,80,0) 65%)'}} />

      {/* Globo */}
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <radialGradient id="ocean" cx="38%" cy="28%" r="85%">
            <stop offset="0%" stopColor="#3f78e0" />
            <stop offset="45%" stopColor="#18398a" />
            <stop offset="100%" stopColor="#061436" />
          </radialGradient>
          <radialGradient id="shade" cx="40%" cy="32%" r="80%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,10,0.65)" />
          </radialGradient>
          <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4fe3ff" />
            <stop offset="55%" stopColor="#6a7dff" />
            <stop offset="100%" stopColor="#ff2e9a" />
          </linearGradient>
          <filter id="blur"><feGaussianBlur stdDeviation="16" /></filter>
          <filter id="blurS"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>

        <circle cx={cam.cx} cy={cam.cy} r={cam.scale + 8} fill="none" stroke="#3d8bff" strokeWidth={22} opacity={0.55} filter="url(#blur)" />
        <circle cx={cam.cx} cy={cam.cy} r={cam.scale} fill="url(#ocean)" />
        <path d={gratD} fill="none" stroke="rgba(130,175,255,0.12)" strokeWidth={Math.max(1, z)} />
        <path d={landD} fill="rgba(140,170,230,0.9)" stroke="rgba(215,230,255,0.8)" strokeWidth={1.2 * Math.min(3, Math.max(1, z))} />
        {/* Estado de la escena remarcado en rojo */}
        {stateGeo && <path d={stateD} fill="rgba(255,45,70,0.30)" stroke="#ff2a3d" strokeWidth={2 * Math.min(3, Math.max(1, z))} opacity={stateOp} />}
        <circle cx={cam.cx} cy={cam.cy} r={cam.scale} fill="url(#shade)" />
        <circle cx={cam.cx} cy={cam.cy} r={cam.scale} fill="none" stroke="url(#rim)" strokeWidth={3} />

        {/* Puntos de los lugares de la historia cuando se ven en el globo */}
        {STORIES.map((s, i) => {
          if (i === idx) return null;
          if (!visible(s.lon, s.lat)) return null;
          const q = projection([s.lon, s.lat]);
          if (!q) return null;
          return <circle key={i} cx={q[0]} cy={q[1]} r={4} fill="#ff6b6b" stroke="#fff" strokeWidth={1} opacity={0.8} />;
        })}

        {/* Marcador activo: punto rojo con anillo pulsante + etiqueta */}
        {showMarker && p && story && (
          <g opacity={stateOut}>
            <circle cx={p[0]} cy={p[1]} r={(8 + pulse * 40) * mScale} fill="none" stroke="#ff3b3b" strokeWidth={3} opacity={1 - pulse} />
            <circle cx={p[0]} cy={p[1]} r={16 * mIn * mScale} fill="#ff3b3b" opacity={0.35} filter="url(#blurS)" />
            <circle cx={p[0]} cy={p[1]} r={7 * mIn * mScale} fill="#ff2a2a" stroke="#fff" strokeWidth={2.5} />
            <g opacity={mIn} transform={`translate(${p[0]}, ${p[1] - 64 * labelScale})`}>
              <line x1={0} y1={30 * labelScale} x2={0} y2={56 * labelScale} stroke="#fff" strokeWidth={2} />
              <rect x={-lw / 2} y={0} width={lw} height={40 * labelScale} rx={6} fill="rgba(5,15,45,0.85)" stroke="#4fe3ff" strokeWidth={1.5} />
              <text x={0} y={27 * labelScale} textAnchor="middle" fill="#fff" fontSize={22 * labelScale} fontWeight={700} fontFamily={FONT}>{story.city}</text>
            </g>
          </g>
        )}
      </svg>

      {/* Barra superior: EN VIVO + marca */}
      <div style={{position: 'absolute', left: 50, top: 36, display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{background: '#e1112b', color: '#fff', fontWeight: 800, fontSize: 32, padding: '10px 22px', borderRadius: 6, letterSpacing: 2, whiteSpace: 'nowrap'}}>
          <span style={{opacity: frame % 40 < 28 ? 1 : 0.35}}>●</span> EN VIVO
        </div>
        <div style={{color: '#fff', fontWeight: 800, fontSize: 32, letterSpacing: 3, whiteSpace: 'nowrap'}}>{BRAND}</div>
      </div>

      {/* Intro: marca + fecha + gancho, sobre el globo ancho */}
      {frame < INTRO && (
        <div style={{position: 'absolute', left: 50, top: 560, width: 980, opacity: introOp}}>
          <div style={{color: '#fff', fontSize: 96, fontWeight: 900, letterSpacing: 3, lineHeight: 1.05}}>{BRAND}</div>
          <div style={{color: '#7fd8ff', fontSize: 36, marginTop: 16, letterSpacing: 2}}>{SUBTITLE}</div>
          <div style={{background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #e1112b', borderRadius: 12, padding: '24px 28px', marginTop: 36, color: '#fff', fontSize: 40, lineHeight: 1.3}}>{INTRO_HOOK}</div>
        </div>
      )}

      {/* Ayudas visuales de la noticia: titular + clip + datos,
          centrados en la zona segura (como en los cortos) */}
      {story && (
        <>
          <div style={{position: 'absolute', left: 50, top: 500, width: 980, opacity: aidsOp, transform: `translateY(${(1 - aidsIn) * 40}px)`}}>
            <div style={{display: 'inline-block', background: '#e1112b', color: '#fff', fontWeight: 800, fontSize: 24, padding: '8px 22px', borderRadius: 6, letterSpacing: 3}}>{story.tag}</div>
            <div style={{background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #e1112b', borderRadius: 12, padding: '20px 24px', marginTop: 8}}>
              <div style={{color: '#fff', fontSize: 52, fontWeight: 800, lineHeight: 1.15}}>{story.headline}</div>
              <div style={{borderLeft: '6px solid #ffd400', paddingLeft: 12, color: '#7fd8ff', fontSize: 26, marginTop: 12}}>{story.sub}</div>
            </div>
          </div>

          <div style={{position: 'absolute', left: 50, top: 760, width: 980, height: 480, opacity: aidsOp, overflow: 'hidden', border: '3px solid #1ec8e8', borderRadius: 14, background: '#000'}}>
            <Sequence from={aidsStart} durationInFrames={aidsEnd - aidsStart}>
              <OffthreadVideo src={staticFile(clipSrc(story))} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </Sequence>
            <div style={{position: 'absolute', left: 0, bottom: 0, width: '100%', background: 'rgba(4,12,36,0.9)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px'}}>
              <span style={{color: '#7fd8ff', fontSize: 20, fontWeight: 700, letterSpacing: 2}}>{story.clipLabel}</span>
            </div>
          </div>

          <div style={{position: 'absolute', left: 50, top: 1264, width: 980, opacity: aidsOp, background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #e1112b', borderRadius: 12, padding: '14px 24px'}}>
            {story.datos.map((d, i) => (
              <div key={i} style={{display: 'flex', gap: 14, marginTop: i === 0 ? 0 : 12, color: '#fff', fontSize: 36, lineHeight: 1.35}}>
                <span style={{width: 18, height: 18, borderRadius: '50%', background: '#e1112b', marginTop: 15, flexShrink: 0}} />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Outro */}
      <div style={{position: 'absolute', left: 50, top: 700, width: 980, opacity: outroOp}}>
        <div style={{color: '#fff', fontSize: 96, fontWeight: 900, lineHeight: 1.1}}>Gracias por vernos</div>
        <div style={{color: '#7fd8ff', fontSize: 40, marginTop: 18}}>{BRAND} · Hasta la próxima edición</div>
      </div>

      {/* Pie de marca */}
      <div style={{position: 'absolute', left: 0, top: 1650, width: 1080, height: 150, background: 'rgba(4,12,36,0.92)', borderTop: '3px solid #1ec8e8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 40px'}}>
        <span style={{color: '#fff', fontWeight: 800, fontSize: 52, letterSpacing: 2, whiteSpace: 'nowrap'}}>{BRAND}</span>
        <div style={{background: '#e1112b', transform: 'skewX(-12deg)', padding: '10px 22px', borderRadius: 4}}>
          <span style={{display: 'inline-block', transform: 'skewX(12deg)', color: '#fff', fontWeight: 800, fontSize: 26, letterSpacing: 2, whiteSpace: 'nowrap'}}>INFORMACIÓN AL MOMENTO</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
