'use strict';

const { ok } = require('../utils/respond');
const { comunas } = require('../config/despacho');

/**
 * GET /api/v1/local (RF17): datos públicos del local. Se leen de variables de entorno para que el dueño
 * los cambie sin tocar el código; si no están definidas se usan los valores de ejemplo.
 */
function info(req, res) {
  return ok(res, {
    nombre: "Brookie's",
    direccion: process.env.LOCAL_DIRECCION || 'Av. Edmundo Eluchans, Concón',
    // el local todavía no abre: el mapa marca la zona (Copec de Av. Edmundo Eluchans). LOCAL_ABIERTO=true quita el aviso
    mapa: {
      consulta: process.env.LOCAL_MAPA || 'Copec, Av. Edmundo Eluchans 3100, Concón, Valparaíso, Chile',
      referencial: process.env.LOCAL_ABIERTO !== 'true',
    },
    telefono: process.env.LOCAL_TELEFONO || '+56 9 1111 1111',
    correo_contacto: process.env.LOCAL_CORREO || 'contacto@brookies.example',
    instagram: process.env.LOCAL_INSTAGRAM || 'brookiescoffee.cl',
    // sin local abierto se vende solo con despacho; COSTO y HORARIO son texto que define el dueño
    despacho: {
      comunas: comunas(),
      costo: process.env.DESPACHO_COSTO || null,
      horario: process.env.DESPACHO_HORARIO || null,
    },
    horarios: [
      { dias: 'Lunes a viernes', horario: process.env.LOCAL_HORARIO_SEMANA || '08:30 a 19:00' },
      { dias: 'Sábado y domingo', horario: process.env.LOCAL_HORARIO_FINDE || '10:00 a 18:00' },
    ],
  });
}

module.exports = { info };
