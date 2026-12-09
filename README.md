# Noticiero InfoNoticias — render en GitHub Actions

Adaptación del flujo del noticiero diario para renderizar los largos en
GitHub Actions en vez de en la máquina local (que se reinicia y mata los
renders). Todo lo demás sigue igual que siempre: investigación, material
verificado, guion y locución con Fish Audio, armado del proyecto del día y
entrega en Drive y en el chat.

## Repo

- `Dedika-Studio/noticiero-remotion` (privado, rama `main`).
- Este repo ES el proyecto Remotion del día: en `main` siempre está el
  proyecto del día en curso (base + `src/data.ts` y `public/` del día).
- No se suben `node_modules/`, `out/` ni `tmp/`. El workflow hace `npm ci`.

## Workflow

`.github/workflows/render.yml` — solo se dispara a mano (`workflow_dispatch`).

- Corre en `ubuntu-latest` con Node 22.
- Hace `npm ci`, `npx remotion browser ensure`.
- Renderiza `Noticiero` (horizontal 1920x1080) y `NoticieroVertical`
  (1080x1920), con concurrencia 1 y `--scale=1.3333333333` para salida
  en 2K: horizontal 2560x1440 y vertical 1440x2560. El diseño sigue en
  1080p y solo se escala la salida, no hay que tocar el código.
- Sube los artefactos `video-largo-horizontal` y `video-largo-vertical`.
- Tarda aprox. 30-45 min por los dos largos (sin riesgo de reinicio).

## Flujo diario (adaptado)

1. Investiga, busca material verificado, escribe guion y genera locución
   (Fish Audio, voz Noticias ALAN) como siempre.
2. Arma el proyecto del día en `~/workspace/remotion-noticiero-YYYY-MM-DD/`
   como siempre (data.ts, clips en public/clips/, -h para el vertical,
   audio en public/audio/, tarjetas con solo titular).
3. Sincroniza el día al repo: copia `src/data.ts` y `public/` del proyecto
   del día a `~/workspace/remotion-gh-noticiero/` (esta copia).
4. Revisa que ningún archivo pese más de 100 MB (GitHub no acepta más).
5. Commit y push a main:
   `git add -A && git commit -m "Noticiero YYYY-MM-DD: data y assets" && git push`
6. Dispara el workflow: `gh workflow run render.yml -f fecha=YYYY-MM-DD`
   (desde `~/workspace/remotion-gh-noticiero/`).
7. Espera: `gh run watch --exit-status` (unos 30-45 min los dos largos).
8. Baja los artefactos:
   `gh run download <id> --name video-largo-horizontal`
   `gh run download <id> --name video-largo-vertical`
9. Verifica con ffprobe (1920x1080 / 1080x1920, 30 fps, h264 + AAC,
   duración 5-6 min) y revisa un fotograma.
10. Sube a Drive como siempre: horizontal a MUSE PUBLISH, vertical a
    MUSE PUBLISH VERTICAL, zip del proyecto a PROYECTOS NOTICIERO.
11. Entrega en el chat con mp4 y enlaces.
12. Cortos: FASE 1 siguen renderizándose en local (son de 20-60 s y
    salen en minutos, casi no les afectan los reinicios). FASE 2 (luego):
    llevarlos también a GitHub Actions.

## Si falla el workflow

- Lee el error: `gh run view --log-failed`.
- Corrige, commit + push y re-dispara una vez.
- Si sigue fallando, render local en tramos como siempre (plan de
  Francisco: 2 partes, o 4 si hace falta, unidas con ffmpeg).

## Minutos de Actions

- Repo privado: 2.000 min gratis al mes. Los dos largos usan aprox.
  60-90 min/día, o sea ~1.800-2.700 min/mes: puede pasar del gratis.
- Si se pasa, opciones: repo público (minutos ilimitados gratis) o pagar
  el excedente (~0,008 USD/min).
