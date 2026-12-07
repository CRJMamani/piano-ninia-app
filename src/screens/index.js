import conectar from './conectar.js';
import inicio from './inicio.js';
import busca from './busca.js';
import canciones from './canciones.js';
import caen from './caen.js';
import tocar from './tocar.js';
import suma from './suma.js';
import premio from './premio.js';
import descanso from './descanso.js';
import mapa from './mapa.js';
import padres from './padres.js';
import dedos from './dedos.js';
import desconectado from './desconectado.js';
import prueba from './prueba.js';

export const screens = { conectar, inicio, busca, canciones, caen, tocar, suma, premio, descanso, mapa, padres, dedos, desconectado, prueba };

// Pantallas donde ella practica (cuentan tiempo y reaccionan a la desconexión del piano).
export const ACTIVITIES = new Set(['busca', 'caen', 'tocar', 'suma', 'dedos']);
