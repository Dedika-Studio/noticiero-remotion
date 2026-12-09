import React from 'react';
import {Composition} from 'remotion';
import {Noticiero} from './Noticiero';
import {NoticieroVertical} from './NoticieroVertical';
import {FPS, TOTAL} from './data';

export const RemotionRoot: React.FC = () => (
  <>
    {/* Solo el globo, sin textos */}
    <Composition
      id="Globo"
      component={Noticiero}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{soloGlobo: true}}
    />
    {/* Versión completa con textos de noticiero */}
    <Composition
      id="Noticiero"
      component={Noticiero}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{soloGlobo: false}}
    />
    {/* Mismo noticiero largo en vertical (1080x1920) para
        Facebook y TikTok: mismas noticias y locución, diseño
        de los cortos InfoNoticias. Va a MUSE REELS. */}
    <Composition
      id="NoticieroVertical"
      component={NoticieroVertical}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
