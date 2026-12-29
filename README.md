# Web de la boda de Elena y Alejandro

**https://alejandroorzaez-wedding.github.io/**

Sábado, 19 de junio de 2027 · Casa de Burgos, Madrid.

## Dos versiones

- **Actual:** la dirección principal, `/`. Es la que abren los enlaces de los invitados.
- **Nueva:** `/nueva/`, el rediseño de diciembre de 2026. Está completa en su carpeta y usa la misma hoja y los mismos códigos:
  `https://alejandroorzaez-wedding.github.io/nueva/?c=CODIGO`

## Cómo funciona

- Cada invitación tiene su propio enlace: `https://alejandroorzaez-wedding.github.io/?c=CODIGO`
- Cada grupo de amigos tiene un enlace compartido: `https://alejandroorzaez-wedding.github.io/?g=CODIGO`
- Los enlaces se crean solos en la hoja de Google «Boda · Invitados y confirmaciones» (pestaña «Invitados»).
  Allí llegan también las confirmaciones y las canciones.
- La web se publica sola con GitHub Pages cada vez que cambia algo en este repositorio.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | La web: textos, secciones y diseño |
| `img/` | Logo, monograma e iconos; `plan.svg` son los seis dibujos del plan, sacados de la invitación |
| `fuentes/` | Letra manuscrita de la web y su licencia |
| `cancion.mp3` | Música de fondo |
| `savethedate.mp4`, `savethedate.webm`, `poster.jpg` | Vídeo del save the date |
| `img/casa-de-burgos.mp4`, `img/casa-de-burgos.webp` | La acuarela de la invitación pintándose (10 s, sin sonido) y la imagen terminada, en «El lugar» |
| `compartir.jpg` | Imagen que sale al mandar el enlace por WhatsApp |
| `boda.ics` | El evento para añadir al calendario |
| `nueva/` | La web nueva entera: `index.html` (textos), `estilo.css`, `web.js`, `porton.js` (la acuarela de la portada), `confirmar.js` e `img/` |
| `apps-script/Codigo.gs` | Copia del script de la hoja de Google (el que funciona es el de la hoja) |
