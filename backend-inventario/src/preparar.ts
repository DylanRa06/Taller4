import 'dotenv/config';
import pg from 'pg';

const direccion = process.env.DATABASE_URL;
if (!direccion) throw new Error('Copia .env.example a .env y configura DATABASE_URL.');
const url = new URL(direccion);
const nombre = decodeURIComponent(url.pathname.slice(1));
if (!nombre) throw new Error('DATABASE_URL debe incluir el nombre de la base de datos.');
url.pathname = '/postgres';
url.searchParams.delete('schema');
const conexion = new pg.Client({ connectionString: url.toString() });
try {
  await conexion.connect();
  const existente = await conexion.query('SELECT 1 FROM pg_database WHERE datname = $1', [nombre]);
  if (existente.rowCount === 0) {
    // Los identificadores SQL no admiten parámetros; escapamos las comillas dobles.
    await conexion.query(`CREATE DATABASE "${nombre.replaceAll('"', '""')}"`);
    console.log('Base de datos creada.');
  } else console.log('La base de datos ya existe. Se conservarán sus datos.');
} catch {
  console.error('No se pudo preparar la base de datos. Revisa usuario, contraseña y puerto en .env; PostgreSQL debe estar encendido y el usuario debe poder crear la base.');
  process.exitCode = 1;
} finally { await conexion.end(); }
