// Punto de entrada: node server.js
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`\n  Se requiere Node.js 22.13 o superior (tienes ${process.versions.node}).`);
  console.error('  Descarga la versión LTS en https://nodejs.org\n');
  process.exit(1);
}

// node:sqlite emite un aviso "experimental" que no afecta el funcionamiento.
process.removeAllListeners('warning');
process.on('warning', (w) => {
  if (w.name === 'ExperimentalWarning' && /SQLite/i.test(w.message)) return;
  console.warn(w);
});

const { config } = await import('./src/config.js');
const { createApp } = await import('./src/app.js');

const { server, db } = createApp();

server.listen(config.port, config.host, () => {
  console.log('');
  console.log('  Autolavado · Punto de venta');
  console.log(`  Abre en tu navegador: http://localhost:${config.port}`);
  console.log(`  Base de datos: ${config.dbFile}`);
  console.log('  Presiona Ctrl+C para detener.\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  El puerto ${config.port} ya está en uso. Usa otro, por ejemplo: set PORT=3001 && npm start\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

const shutdown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
