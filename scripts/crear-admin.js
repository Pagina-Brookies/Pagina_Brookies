'use strict';

/**
 * Crea una cuenta de administrador real, sin dejar la contraseña escrita en ningún archivo.
 * Uso:  npm run admin:crear                     (base de MONGODB_DB)
 *       npm run admin:crear -- --db brookies    (otra base, por ejemplo la de producción)
 * Pide nombre, correo, cargo y contraseña por consola (la contraseña no se muestra mientras se escribe).
 * Al final ofrece desactivar las cuentas de demostración (correos @...brookies.example) que haya en esa base.
 */
require('dotenv').config();
const readline = require('readline');
const bcrypt = require('bcryptjs');
const { connect, close, col, nextId } = require('../src/config/mongo');
const { parseEmail, parsePassword } = require('../src/utils/validators');

const i = process.argv.indexOf('--db');
if (i > -1 && process.argv[i + 1]) process.env.MONGODB_DB = process.argv[i + 1];

function preguntar(texto, { oculto = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let silenciar = false;
    rl._writeToOutput = (s) => { if (!silenciar) rl.output.write(s); };
    rl.question(texto, (r) => {
      rl.close();
      if (oculto) process.stdout.write('\n');
      resolve(oculto ? r : r.trim());
    });
    silenciar = oculto; // el texto de la pregunta ya se escribió; desde aquí no se muestra lo que se teclea
  });
}

async function main() {
  const db = await connect();
  console.log(`Base de datos: "${db.databaseName}"\n`);

  const nombre = await preguntar('Nombre: ');
  if (nombre.length < 2 || nombre.length > 100) throw new Error('El nombre debe tener entre 2 y 100 caracteres.');

  const correo = parseEmail(await preguntar('Correo: '));
  if (!correo) throw new Error('Correo inválido.');
  if (await col('usuarios').findOne({ correo })) throw new Error(`Ya existe una cuenta con el correo ${correo}.`);

  const cargo = (await preguntar('Cargo (Enter = Dueño): ')) || 'Dueño';

  const contrasena = parsePassword(await preguntar('Contraseña (mínimo 8 caracteres, con al menos un número): ', { oculto: true }));
  if (!contrasena) throw new Error('La contraseña debe tener entre 8 y 72 caracteres e incluir al menos un número.');
  if ((await preguntar('Repite la contraseña: ', { oculto: true })) !== contrasena) throw new Error('Las contraseñas no coinciden.');

  const ahora = new Date();
  await col('usuarios').insertOne({
    _id: await nextId('usuarios'),
    rol: 'administrador',
    nombre,
    correo,
    contrasena_hash: await bcrypt.hash(contrasena, 10), // mismo costo que el registro normal (auth.controller.js)
    fecha_registro: ahora.toISOString().slice(0, 10),
    ultimo_acceso: ahora,
    activo: true,
    administrador: { cargo, fecha_asignacion: ahora },
  });
  console.log(`\nAdministrador ${correo} creado.`);

  const demo = { correo: /brookies\.example$/, activo: true };
  const cuantas = await col('usuarios').countDocuments(demo);
  if (cuantas > 0) {
    const r = await preguntar(`Hay ${cuantas} cuenta(s) de demostración activas (contraseña pública demo1234). ¿Desactivarlas? (s/n): `);
    if (r.toLowerCase().startsWith('s')) {
      const { modifiedCount } = await col('usuarios').updateMany(demo, { $set: { activo: false } });
      console.log(`${modifiedCount} cuenta(s) de demostración desactivadas: ya no pueden iniciar sesión.`);
    }
  }
}

main().catch((e) => { console.error(`\nNo se creó el administrador: ${e.message}`); process.exitCode = 1; }).finally(close);
