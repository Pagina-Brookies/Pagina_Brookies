'use strict';

/**
 * Respaldo de la base: guarda cada colección en respaldo/<coleccion>.json (Extended JSON, conserva fechas,
 * enteros y binarios tal cual). Lo usa el workflow diario de GitHub Actions (.github/workflows/respaldo.yml),
 * que además lo comprime y lo cifra antes de guardarlo. También sirve a mano: npm run respaldo
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { BSON } = require('mongodb');
const { connect, close, getDb } = require('../src/config/mongo');

async function main() {
  await connect();
  const dir = path.join(__dirname, '..', 'respaldo');
  fs.mkdirSync(dir, { recursive: true });
  const colecciones = await getDb().listCollections({}, { nameOnly: true }).toArray();
  for (const { name } of colecciones) {
    const out = fs.createWriteStream(path.join(dir, `${name}.json`));
    let n = 0;
    out.write('[\n');
    for await (const doc of getDb().collection(name).find()) {
      out.write(`${n ? ',\n' : ''}${BSON.EJSON.stringify(doc, { relaxed: false })}`);
      n += 1;
    }
    out.write('\n]\n');
    await new Promise((ok) => out.end(ok));
    console.log(name.padEnd(12), n, 'documentos');
  }
  console.log(`Respaldo de "${getDb().databaseName}" guardado en ${dir}`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(close);
