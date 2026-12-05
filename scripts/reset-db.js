// Elimina la base de datos y las fotografías cargadas para empezar desde cero.
// Uso: npm run reset -- --yes
import fs from 'node:fs';
import { config } from '../src/config.js';

if (!process.argv.includes('--yes')) {
  console.log('\n  Esto borrará TODAS las ventas, empleados nuevos y fotografías cargadas.');
  console.log('  Para confirmar ejecuta: npm run reset -- --yes\n');
  process.exit(0);
}

for (const suffix of ['', '-wal', '-shm']) fs.rmSync(config.dbFile + suffix, { force: true });
fs.rmSync(config.uploadsDir, { recursive: true, force: true });
console.log('\n  Base de datos reiniciada. Al iniciar el servidor se crearán los usuarios y paquetes base.\n');
