'use strict';

/**
 * Carga las 9 galletas de la carta, con su foto, para ver la página con los productos reales.
 * Las RECETAS SON PROVISORIAS: cada galleta nueva copia la receta de otra galleta que ya esté en el menú,
 * hasta que tengamos las reales (se cambian después en Administración > Menú y recetas).
 *
 * Uso:  npm run galletas:cargar        (base de MONGODB_DB; por seguridad no corre sobre producción)
 *
 * Se puede repetir: si una galleta ya existe (mismo nombre), actualiza precio, descripción y foto, y no toca su receta.
 * Las otras galletas del menú (las de demostración) quedan ocultas con disponible = false; no se borran.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { connect, close, col, nextId, LOOSE } = require('../src/config/mongo');
const Producto = require('../src/models/producto.model');

const PRODUCCION = process.env.MONGODB_DB_PRODUCCION || 'brookies';
const PRECIO = 2000;
const FOTOS = path.join(__dirname, '..', 'docs', 'fotos-galletas');

// [nombre, foto, descripción]. Las descripciones son un borrador: el dueño las revisa en el panel.
const GALLETAS = [
  ['Nut York', 'nut-york.webp', 'Chocolate con leche y avellanas tostadas.'],
  ['Pistacho', 'pistacho.webp', 'Masa de cacao con crema de pistacho y pistachos.'],
  ['Lemon Pie', 'lemon-pie.webp', 'Crema de limón y merengue.'],
  ['Biscoff', 'biscoff.webp', 'Crema de Biscoff y una galleta Biscoff entera.'],
  ['Manjar Nuez', 'manjar-nuez.webp', 'Manjar con nueces.'],
  ['M&Manhattan', 'm-manhattan.webp', 'Centro de chocolate con M&M’s de colores.'],
  ['Kit Kat', 'kit-kat.webp', 'Masa con chips, centro de chocolate y un Kit Kat entero.'],
  ['Almond Avenue', 'almond-avenue.webp', 'Chocolate y almendras laminadas.'],
  ['Snickers', 'snickers.webp', 'Masa de cacao, chocolate y un Snickers.'],
];
const NOMBRES = GALLETAS.map(([n]) => n);

async function main() {
  const destino = process.env.MONGODB_DB || 'brookies';
  if (destino === PRODUCCION) {
    throw new Error(`Las recetas son provisorias: este script no se ejecuta sobre la base de producción "${PRODUCCION}". Usa MONGODB_DB=brookies_dev.`);
  }
  const db = await connect();

  // receta de referencia: la de cualquier galleta que no sea de las nuevas y tenga insumos
  const base = await col('productos').findOne({ categoria: 'Galleta', nombre: { $nin: NOMBRES }, 'receta.0': { $exists: true } });
  if (!base) throw new Error('No hay ninguna galleta con receta para copiar. Corre primero npm run db:seed.');
  console.log(`Base "${db.databaseName}". Receta provisoria copiada de: ${base.nombre}\n`);

  for (const [nombre, foto, descripcion] of GALLETAS) {
    const datos = fs.readFileSync(path.join(FOTOS, foto));
    let p = await col('productos').findOne({ nombre }, { collation: LOOSE });
    if (p) {
      await col('productos').updateOne({ _id: p._id }, { $set: { precio: PRECIO, descripcion, disponible: true } });
      console.log(`actualizada  ${nombre}`);
    } else {
      p = { _id: await nextId('productos') };
      await col('productos').insertOne({
        _id: p._id, nombre, descripcion, precio: PRECIO, categoria: 'Galleta', tipo_preparacion: 'no_aplica', disponible: true,
        apto_para: [], receta: base.receta.map((r) => ({ ...r })),
      });
      console.log(`nueva        ${nombre}`);
    }
    await Producto.recomputeApto(p._id);
    await Producto.setImage(p._id, 'image/webp', datos);
  }

  const { modifiedCount } = await col('productos').updateMany(
    { categoria: 'Galleta', nombre: { $nin: NOMBRES }, disponible: true },
    { $set: { disponible: false } },
    { collation: LOOSE }
  );
  console.log(`\n${modifiedCount} galleta(s) de demostración ocultas. Abre http://localhost:3000 para ver la carta.`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(close);
