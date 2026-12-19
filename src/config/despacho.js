'use strict';

/**
 * Configuración del despacho. Las comunas vienen de DESPACHO_COMUNAS (separadas por coma) para que el dueño
 * las cambie en Render sin tocar el código. COSTO y HORARIO son texto libre que solo se muestra.
 */
const comunas = () => (process.env.DESPACHO_COMUNAS || 'Viña del Mar,Reñaca').split(',').map((c) => c.trim()).filter(Boolean);

/** Tamaños de caja que se venden. Una caja puede ir incompleta: se cobran solo las galletas que lleva. */
const TAMANOS_CAJA = [4, 6];

module.exports = { comunas, TAMANOS_CAJA };
