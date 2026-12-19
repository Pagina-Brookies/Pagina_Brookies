'use strict';

// Pruebas de la caja y el despacho en la reserva (no necesitan base de datos).
const test = require('node:test');
const assert = require('node:assert');
const { validateCart } = require('../src/utils/validators');

const items = (n) => [{ producto_id: 1, cantidad: n }];

test('sin caja ni despacho la reserva sigue funcionando como antes', () => {
  const r = validateCart({ items: items(2) });
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.data.caja, null);
  assert.strictEqual(r.data.despacho, null);
});

test('la caja acepta 4 ó 6 y puede ir incompleta', () => {
  assert.deepStrictEqual(validateCart({ items: items(3), caja: 4 }).errors, []);
  assert.deepStrictEqual(validateCart({ items: items(1), caja: 6 }).errors, []);
  assert.strictEqual(validateCart({ items: items(2), caja: 5 }).errors[0].field, 'caja');
  assert.strictEqual(validateCart({ items: items(2), caja: '6' }).errors[0].field, 'caja');
});

test('no caben más galletas que el tamaño de la caja', () => {
  const r = validateCart({ items: [{ producto_id: 1, cantidad: 3 }, { producto_id: 2, cantidad: 2 }], caja: 4 });
  assert.strictEqual(r.errors[0].field, 'items');
});

test('despacho: comuna de la lista (sin importar tildes) y dirección', () => {
  const ok = validateCart({ items: items(1), despacho: { comuna: 'vina del mar', direccion: '  1 Norte 1234  ' } });
  assert.deepStrictEqual(ok.errors, []);
  assert.deepStrictEqual(ok.data.despacho, { comuna: 'Viña del Mar', direccion: '1 Norte 1234', referencia: null });
  const mal = validateCart({ items: items(1), despacho: { comuna: 'Santiago', direccion: 'x' } });
  assert.deepStrictEqual(mal.errors.map((e) => e.field).sort(), ['despacho.comuna', 'despacho.direccion']);
});
