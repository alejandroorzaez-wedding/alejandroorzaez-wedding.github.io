# Web de la boda de Elena y Alejandro

**https://alejandroorzaez-wedding.github.io/**

Sábado, 19 de junio de 2027 · Casa de Burgos, Madrid.

## Versiones

- **La buena:** la dirección principal, `/`. Es el diseño de acuarela, y es la que abren los enlaces de los invitados.
- **La anterior:** `/anterior/`, guardada por si acaso. No hace falta mantenerla.
- `/nueva/` solo redirige a la principal, conservando el código del enlace.

## Cómo funciona

- Cada invitación tiene su propio enlace: `https://alejandroorzaez-wedding.github.io/?c=CODIGO`
- Cada grupo de amigos tiene un enlace compartido: `https://alejandroorzaez-wedding.github.io/?g=CODIGO`
- Los enlaces se crean solos en la hoja de Google «Boda · Invitados y confirmaciones» (pestaña «Invitados»).
  Allí llegan también las confirmaciones y las canciones.
- La web se publica sola con GitHub Pages cada vez que cambia algo en este repositorio.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | Los textos y las secciones de la web |
| `estilo.css` | El diseño |
| `web.js` | Portada, huellas, canción, calendario y música |
| `porton.js` | La acuarela de la portada, que se pinta y se abre |
| `confirmar.js` | La confirmación de asistencia, conectada a la hoja |
| `img/` | Acuarelas, huellas, soles, fotos, discos y el fondo del mapa (`mapa.webp`; sus calles y letras están en `index.html`) |
| `fuentes/` | Letra manuscrita de la web y su licencia |
| `cancion.mp3` | Música de fondo |
| `savethedate.mp4`, `img/poster.jpg` | Vídeo del save the date (solo el espejo, en bucle) |
| `compartir.jpg` | Imagen que sale al mandar el enlace por WhatsApp |
| `boda.ics` | El evento para añadir al calendario |
| `anterior/` | La web anterior, entera |
| `apps-script/Codigo.gs` | Copia del script de la hoja de Google (el que funciona es el de la hoja) |
