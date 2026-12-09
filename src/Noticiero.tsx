import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {geoDistance, geoGraticule10, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import land110 from 'world-atlas/land-110m.json';
import {BRAND, INTRO, INTRO_HOOK, INTRO_VOICE, OUTRO, OUTRO_VOICE, STORIES, SUBTITLE, TOTAL, TRAVEL, storiesEnd, storyStart} from './data';

const LAND: any = feature(land110 as any, (land110 as any).objects.land);
const GRAT = geoGraticule10();

// ---------- Cámara (rotación del globo) ----------
const DRIFT = 0.05; // grados por frame mientras se mantiene en una ciudad
type P = {lon: number; lat: number};
const startT = (i: number) => (i === 0 ? 0 : storyStart(i));
const arriveT = (i: number) => (i === 0 ? INTRO + TRAVEL : storyStart(i) + TRAVEL);

const WAYPOINTS: {s: number; a: number; from: P; to: P}[] = [];
(() => {
  let prev: P = {lon: STORIES[0].lon - 140, lat: STORIES[0].lat - 15};
  STORIES.forEach((st, i) => {
    let lon = st.lon;
    while (lon - prev.lon > 180) lon -= 360;
    while (lon - prev.lon < -180) lon += 360;
    const to = {lon, lat: st.lat};
    WAYPOINTS.push({s: startT(i), a: arriveT(i), from: prev, to});
    const holdEnd = i < STORIES.length - 1 ? startT(i + 1) : TOTAL;
    prev = {lon: lon + (holdEnd - arriveT(i)) * DRIFT, lat: st.lat};
  });
})();

const getCamera = (f: number): P => {
  let w = WAYPOINTS[0];
  for (const x of WAYPOINTS) if (f >= x.s) w = x;
  if (f < w.a) {
    const t = Easing.inOut(Easing.cubic)((f - w.s) / (w.a - w.s));
    return {
      lon: w.from.lon + (w.to.lon - w.from.lon) * t,
      lat: w.from.lat + (w.to.lat - w.from.lat) * t,
    };
  }
  return {lon: w.to.lon + (f - w.a) * DRIFT, lat: w.to.lat};
};

// ---------- Lado del globo: alterna por noticia ----------
// Historia par = globo a la derecha (cx 1310), impar = globo a la
// izquierda (cx 610). El cambio se anima durante el TRAVEL de cada
// escena, igual que la rotación de la cámara, para que el video no
// se sienta repetitivo entre noticia y noticia.
const CX_R = 1310;
const CX_L = 610;
const sideCx = (i: number) => (i % 2 === 1 ? CX_L : CX_R);
const cxAt = (f: number): number => {
  if (f < INTRO) return sideCx(0);
  let i = 0;
  for (let k = 0; k < STORIES.length; k++) if (f >= storyStart(k)) i = k;
  const s = storyStart(i);
  if (f < s + TRAVEL) {
    const prev = i === 0 ? sideCx(0) : sideCx(i - 1);
    const t = Easing.inOut(Easing.cubic)((f - s) / TRAVEL);
    return prev + (sideCx(i) - prev) * t;
  }
  return sideCx(i);
};

// ---------- Zoom in/out del globo (como los cortos) ----------
// El globo hace zoom in de cerca a la ciudad al empezar cada noticia,
// se mantiene el zoom durante la noticia y zoom out al terminar,
// antes de pasar a la siguiente ciudad. Radio con el globo completo
// (entre noticias) 420, radio de cerca (durante la noticia) 780.
// El zoom in dura TRAVEL (50 f, igual que la rotación y el cambio de
// lado) y el zoom out 40 f al final de cada noticia. (Regla de
// Francisco, 30 nov 2026: el video largo hace zoom in/out en el mapa
// como la versión corta.)
const R_WIDE = 420;
const R_ZOOM = 780;
const ZOOM_OUT = 40;
const R_BASE = 530; // radio de referencia para escalar el marcador

const radiusAt = (f: number): number => {
  if (f < INTRO) return R_WIDE;
  if (f >= storiesEnd()) return R_WIDE;
  let i = 0;
  for (let k = 0; k < STORIES.length; k++) if (f >= storyStart(k)) i = k;
  const s = storyStart(i);
  const end = s + STORIES[i].dur;
  if (f < s + TRAVEL) {
    // zoom in a la ciudad (junto con la rotación y el cambio de lado)
    const t = Easing.inOut(Easing.cubic)((f - s) / TRAVEL);
    return R_WIDE + (R_ZOOM - R_WIDE) * t;
  }
  if (f >= end - ZOOM_OUT) {
    // zoom out al globo completo antes de la siguiente noticia
    const t = Easing.inOut(Easing.cubic)((f - (end - ZOOM_OUT)) / ZOOM_OUT);
    return R_ZOOM + (R_WIDE - R_ZOOM) * t;
  }
  return R_ZOOM; // zoom mantenido durante la noticia
};

const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export const Noticiero: React.FC<{soloGlobo?: boolean}> = ({soloGlobo = false}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const cam = getCamera(frame);
  const R = radiusAt(frame); // radio del globo con zoom in/out
  const zScale = R / R_BASE; // factor de zoom para el marcador
  const cx = cxAt(frame);
  const cy = 535;

  const projection = useMemo(() => geoOrthographic().clipAngle(90).translate([CX_R, cy]), []);
  projection.translate([cx, cy]);
  projection.scale(R);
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
  const local = frame - segStart;
  const segDur = idx >= 0 ? STORIES[idx].dur : 0;
  const story = idx >= 0 ? STORIES[idx] : null;

  // Lado de la noticia activa (o la que sigue / la última, fuera de
  // ellas): los textos y el panel se espejan cuando el globo va a la
  // izquierda. La barra EN VIVO se desliza con el globo.
  const sideIdx = idx >= 0 ? idx : frame < INTRO ? 0 : STORIES.length - 1;
  const flip = sideIdx % 2 === 1;
  const mx = (x: number, w: number) => (flip ? width - x - w : x);
  const barLeft = 70 + ((CX_R - cx) / (CX_R - CX_L)) * (width - 140 - 600);

  // Entrada/salida de la cinta de titular
  const ltIn = spring({frame: local - (TRAVEL - 10), fps, config: {damping: 200}});
  const ltOut = interpolate(local, [segDur - 18, segDur - 4], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const ltOpacity = inStories ? ltIn * ltOut : 0;

  // Intro / outro
  const introOp = interpolate(frame, [0, 25, INTRO - 25, INTRO], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const outroStart = storiesEnd();
  const outroOp = interpolate(frame, [outroStart, outroStart + 25, TOTAL - 10], [0, 1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const fadeAll = interpolate(frame, [TOTAL - 20, TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Cintillo
  let ticker = STORIES.map((s) => `${s.tag}: ${s.headline}`).join('   •   ') + '   •   ';
  while (ticker.length < 900) ticker += ticker;
  const tickerX = width - frame * 3;

  const pulse = (frame % 45) / 45;

  return (
    <AbsoluteFill style={{background: '#01030a', fontFamily: FONT, opacity: soloGlobo ? 1 : fadeAll}}>
      {/* Locución: cada segmento en su Sequence, en el frame en el que
          empieza su escena. Un <Audio> suelto suena desde el frame 0 y
          se solapa con los demás; startFrom solo recorta el archivo,
          no retrasa la reproducción. */}
      {!soloGlobo && (
        <>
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
        </>
      )}
      {/* Fondo: resplandores */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 70% -10%, #0b2a6b 0%, #030a1e 45%, #01030a 100%)'}} />
      <div style={{position: 'absolute', left: -250 + Math.sin(frame / 80) * 50, top: 430 + Math.cos(frame / 95) * 30, width: 950, height: 950, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,170,200,0.55) 0%, rgba(30,170,200,0) 65%)'}} />
      <div style={{position: 'absolute', left: 1450 + Math.cos(frame / 110) * 40, top: 560, width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(210,40,80,0.5) 0%, rgba(210,40,80,0) 65%)'}} />

      {/* Globo */}
      <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}>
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

        <circle cx={cx} cy={cy} r={R + 8} fill="none" stroke="#3d8bff" strokeWidth={22} opacity={0.55} filter="url(#blur)" />
        <circle cx={cx} cy={cy} r={R} fill="url(#ocean)" />
        <path d={gratD} fill="none" stroke="rgba(130,175,255,0.28)" strokeWidth={1} />
        <path d={landD} fill="rgba(120,150,215,0.85)" stroke="rgba(215,230,255,0.8)" strokeWidth={1.2} />
        <circle cx={cx} cy={cy} r={R} fill="url(#shade)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="url(#rim)" strokeWidth={3} />

        {/* Ciudades */}
        {STORIES.map((s, i) => {
          if (!visible(s.lon, s.lat)) return null;
          const p = projection([s.lon, s.lat]);
          if (!p) return null;
          const active = i === idx && local > TRAVEL - 5;
          if (active) return null;
          return <circle key={i} cx={p[0]} cy={p[1]} r={4} fill="#ff6b6b" stroke="#fff" strokeWidth={1} opacity={0.8} />;
        })}

        {/* Marcador activo */}
        {story && local > TRAVEL - 5 && visible(story.lon, story.lat) && (() => {
          const p = projection([story.lon, story.lat]);
          if (!p) return null;
          const m = spring({frame: local - (TRAVEL - 5), fps, config: {damping: 12}});
          const lw = story.city.length * 17 + 44;
          return (
            <g>
              <circle cx={p[0]} cy={p[1]} r={(8 + pulse * 40) * zScale} fill="none" stroke="#ff3b3b" strokeWidth={3} opacity={1 - pulse} />
              <circle cx={p[0]} cy={p[1]} r={16 * m * zScale} fill="#ff3b3b" opacity={0.35} filter="url(#blurS)" />
              <circle cx={p[0]} cy={p[1]} r={7 * m * zScale} fill="#ff2a2a" stroke="#fff" strokeWidth={2.5} />
              <g opacity={soloGlobo ? 0 : m} transform={`translate(${p[0]}, ${p[1] - 64 * zScale}) scale(${zScale})`}>
                <line x1={0} y1={30} x2={0} y2={56} stroke="#fff" strokeWidth={2} />
                <rect x={-lw / 2} y={0} width={lw} height={40} rx={6} fill="rgba(5,15,45,0.85)" stroke="#4fe3ff" strokeWidth={1.5} />
                <text x={0} y={27} textAnchor="middle" fill="#fff" fontSize={22} fontWeight={700} fontFamily={FONT}>{story.city}</text>
              </g>
            </g>
          );
        })()}
      </svg>

      {!soloGlobo && (<>
      {/* Logo + EN VIVO (se desliza al lado contrario del globo) */}
      <div style={{position: 'absolute', left: barLeft, top: 55, width: 600, display: 'flex', alignItems: 'center', gap: 18}}>
        <div style={{background: '#e1112b', color: '#fff', fontWeight: 800, fontSize: 24, padding: '8px 18px', borderRadius: 6, letterSpacing: 2, whiteSpace: 'nowrap', flexShrink: 0}}>
          <span style={{opacity: frame % 40 < 28 ? 1 : 0.35}}>●</span> EN VIVO
        </div>
        <div style={{color: '#fff', fontWeight: 800, fontSize: 30, letterSpacing: 4, whiteSpace: 'nowrap'}}>{BRAND}</div>
      </div>

      {/* Cinta de titular: en escenas horizontales va arriba del clip;
          en escenas verticales va a la derecha del panel grande,
          con los datos de la noticia debajo. */}
      {story && (
        <div style={{position: 'absolute', left: mx(story.vertical ? 590 : 70, story.vertical ? 380 : 900), top: story.vertical ? 120 : 190, width: story.vertical ? 380 : 900, opacity: ltOpacity, transform: `translateX(${(1 - ltIn) * (flip ? 120 : -120)}px)`}}>
          <div style={{display: 'inline-block', background: 'linear-gradient(90deg,#1ec8e8,#6a5bff)', color: '#001', fontWeight: 800, fontSize: 24, padding: '6px 20px', letterSpacing: 3}}>{story.tag}</div>
          <div style={{background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #e1112b', padding: '20px 24px'}}>
            <div style={{color: '#fff', fontSize: story.vertical ? 44 : 50, fontWeight: 800, lineHeight: 1.15}}>{story.headline}</div>
            <div style={{color: '#7fd8ff', fontSize: story.vertical ? 24 : 28, marginTop: 10}}>{story.sub}</div>
          </div>
          {story.vertical && (
            <div style={{background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #1ec8e8', padding: '18px 24px', marginTop: 24}}>
              {story.datos.map((d, i) => (
                <div key={i} style={{display: 'flex', gap: 12, marginTop: i === 0 ? 0 : 12, color: '#fff', fontSize: 24, lineHeight: 1.35}}>
                  <span style={{color: '#e1112b'}}>●</span>
                  <span>{d}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clip de apoyo: panel horizontal (900x506) o vertical GRANDE
          (489x870, desde la altura del EN VIVO hasta el cintillo).
          El video vertical se guarda en vertical (720x1280).
          Cada clip dura exactamente lo mismo que su escena (dur en
          data.ts): si el clip fuera más corto, el último cuadro se
          quedaría congelado hasta que cambiara la escena. */}
      {story && (
        <div style={{position: 'absolute', left: mx(70, story.vertical ? 489 : 900), top: story.vertical ? 120 : 440, width: story.vertical ? 489 : 900, height: story.vertical ? 870 : 506, opacity: ltOpacity, overflow: 'hidden', border: '3px solid #1ec8e8', borderRadius: 10, background: '#000'}}>
          <Sequence from={segStart} durationInFrames={segDur}>
            <OffthreadVideo
              src={staticFile(story.clip)}
              style={{width: '100%', height: '100%', objectFit: 'cover'}}
            />
          </Sequence>
          <div style={{position: 'absolute', left: 0, bottom: 0, width: '100%', background: 'rgba(4,12,36,0.85)', color: '#7fd8ff', fontSize: story.vertical ? 18 : 20, fontWeight: 700, letterSpacing: 2, padding: '8px 12px'}}>{story.clipLabel}</div>
        </div>
      )}

      {/* Imagen de relleno en la intro: vertical grande, a la izquierda */}
      {frame < INTRO && (
        <Img src={staticFile('img/intro-vertical.jpg')} style={{position: 'absolute', left: 70, top: 120, width: 489, height: 870, objectFit: 'cover', opacity: introOp * 0.9, border: '3px solid #1ec8e8', borderRadius: 10}} />
      )}

      {/* Intro: marca y gancho a la derecha de la imagen vertical */}
      <div style={{position: 'absolute', left: 590, top: 280, width: 380, opacity: introOp, transform: `translateY(${(1 - introOp) * 30}px)`}}>
        <div style={{color: '#fff', fontSize: 64, fontWeight: 900, letterSpacing: 3, lineHeight: 1.05}}>{BRAND}</div>
        <div style={{color: '#7fd8ff', fontSize: 30, marginTop: 14, letterSpacing: 2}}>{SUBTITLE}</div>
        <div style={{background: 'rgba(4,12,36,0.88)', borderLeft: '8px solid #e1112b', padding: '20px 24px', marginTop: 32, color: '#fff', fontSize: 28, lineHeight: 1.3}}>{INTRO_HOOK}</div>
      </div>

      {/* Outro (del lado contrario al globo de la última noticia) */}
      <div style={{position: 'absolute', left: (STORIES.length - 1) % 2 === 1 ? 950 : 70, top: 410, opacity: outroOp}}>
        <div style={{color: '#fff', fontSize: 90, fontWeight: 900}}>Gracias por vernos</div>
        <div style={{color: '#7fd8ff', fontSize: 38, marginTop: 14}}>{BRAND} · Hasta la próxima edición</div>
      </div>

      {/* Cintillo inferior */}
      <div style={{position: 'absolute', left: 0, bottom: 0, width, height: 66, background: '#07163d', borderTop: '3px solid #1ec8e8', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: tickerX, top: 0, height: 66, lineHeight: '66px', whiteSpace: 'nowrap', color: '#fff', fontSize: 28, fontWeight: 600}}>{ticker}</div>
        <div style={{position: 'absolute', left: 0, top: 0, height: 66, lineHeight: '66px', background: '#e1112b', color: '#fff', fontWeight: 800, fontSize: 28, padding: '0 28px', letterSpacing: 2}}>ÚLTIMA HORA</div>
      </div>
      </>)}
    </AbsoluteFill>
  );
};
