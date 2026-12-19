'use strict';

/**
 * Restaura un respaldo hecho con scripts/respaldo.js. REEMPLAZA las colecciones de la base destino.
 * Uso:  npm run restaurar -- <carpeta del respaldo> <base destino>
 * Ejemplo para revisar un respaldo sin tocar producción:  npm run restaurar -- respaldo brookies_restaurada
 * Para restaurar sobre producción hay que escribir el nombre de la base otra vez cuando lo pide.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { BSON } = require('mongodb');

const [carpeta, destino] = process.argv.slice(2);
if (!carpeta || !destino) {
  console.error('Uso: npm run restaurar -- <carpeta del respaldo> <base destino>');
  process.exit(1);
}
process.env.MONGODB_DB = destino;
const { connect, close, col, ensureIndexes } = require('../src/config/mongo');

const preguntar = (t) => new Promise((ok) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(t, (r) => { rl.close(); ok(r.trim()); });
});

async function main() {
  const archivos = fs.readdirSync(carpeta).filter((f) => f.endsWith('.json'));
  if (!archivos.length) throw new Error(`No hay archivos .json en ${carpeta}`);
  const r = await preguntar(`Se van a REEMPLAZAR ${archivos.length} colecciones de la base "${destino}". Escribe el nombre de la base para confirmar: `);
  if (r !== destino) throw new Error('Cancelado.');
  await connect();
  for (const f of archivos) {
    const nombre = path.basename(f, '.json');
    const docs = BSON.EJSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8'), { relaxed: false });
    await col(nombre).drop().catch(() => {});
    if (docs.length) await col(nombre).insertMany(docs);
    console.log(nombre.padEnd(12), docs.length, 'documentos');
  }
  await ensureIndexes();
  console.log(`Base "${destino}" restaurada.`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(close);
