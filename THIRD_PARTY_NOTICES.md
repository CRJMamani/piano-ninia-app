# Avisos de terceros

## Keylight — scizerss (GPL-3.0 o posterior)

Piano Niña contiene código adaptado de **Keylight**, https://github.com/scizerss/keylight-piano,
Copyright (C) 2026 scizerss, publicado bajo la Licencia Pública General de GNU, versión 3 o posterior.
Por eso Piano Niña se distribuye bajo GPL-3.0 o posterior (ver `LICENSE`).

Archivos adaptados (en `src/keylight/`), modificados para funcionar en una página web instalable (PWA) con un
piano Casio por MIDI: `player.js`, `scoring.js`, `scheduler.js` (la salida de audio se sustituyó por MIDI),
`songloader.js` (sin MusicXML comprimido), `smf.js`, `musicxml.js`, `fingering.js`, `views.js` (la vista 3D
en canvas; paleta y textos en español) y `theme.js`. `adapt.js` y `output.js` son nuevos.

"Keylight" y su logo pertenecen al proyecto original; esta aplicación no es oficial ni está respaldada por él.
Esta versión está **basada en Keylight**.

## Canciones

Las melodías de `src/songs.js` son de dominio público (arreglos propios en do mayor).
