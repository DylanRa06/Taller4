import 'dotenv/config';
import { crearAplicacion } from './aplicacion.js';
import { conectarBaseDatos } from './conexion.js';

const direccion = process.env.DATABASE_URL;
if (!direccion) {
  console.error('Falta DATABASE_URL. Copia .env.example a .env y configura tu conexión PostgreSQL.');
  process.exit(1);
}
const puerto = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) throw new Error('PORT no es válido.');
const baseDatos = conectarBaseDatos(direccion);
try {
  await baseDatos.$connect();
  await baseDatos.producto.count();
} catch {
  console.error('No se pudo abrir PostgreSQL o falta la tabla Producto. Revisa .env y ejecuta npm run migrate.');
  await baseDatos.$disconnect();
  process.exit(1);
}
const servidor = crearAplicacion(baseDatos).listen(puerto, '0.0.0.0', () => {
  console.log(`InventarioPro activo en el puerto ${puerto}. Prueba GET http://localhost:${puerto}/productos`);
});
servidor.on('error', async () => {
  console.error('No se pudo iniciar el servidor. Comprueba que el puerto esté disponible.');
  await baseDatos.$disconnect();
  process.exit(1);
});
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(senal, () => servidor.close(async () => {
    await baseDatos.$disconnect();
    process.exit(0);
  }));
}
