import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { crearAplicacion } from '../src/aplicacion.js';
import { conectarBaseDatos } from '../src/conexion.js';

// Usar exclusivamente una base de datos de pruebas. No modifica tablas ajenas.
test('CRUD HTTP completo con PostgreSQL real, foto grande y persistencia', { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const direccion = process.env.TEST_DATABASE_URL!;
  const baseDatos = conectarBaseDatos(direccion);
  const servidor = crearAplicacion(baseDatos).listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const puerto = (servidor.address() as { port: number }).port;
  const url = `http://127.0.0.1:${puerto}/productos`;
  let id: number | undefined;
  try {
    const foto = Buffer.alloc(200000, 7).toString('base64');
    let respuesta = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: 'Prueba automatizada', precio: 25.5, categoria: 'Pruebas', fotoBase64: foto, id: -99, createdAt: 'falso' }) });
    assert.equal(respuesta.status, 201);
    const creado = await respuesta.json();
    id = creado.id;
    assert(id! > 0);
    assert.equal(creado.fotoBase64, foto);
    assert(Number.isFinite(Date.parse(creado.createdAt)));
    respuesta = await fetch(url);
    assert.equal(respuesta.status, 200);
    assert((await respuesta.json()).some((producto: { id: number }) => producto.id === id));

    respuesta = await fetch(`${url}/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ precio: 30, fotoBase64: null }) });
    assert.equal(respuesta.status, 200);
    const editado = await respuesta.json();
    assert.equal(editado.precio, 30);
    assert.equal(editado.fotoBase64, null);
    assert.equal(editado.nombre, creado.nombre);
    assert.equal(editado.createdAt, creado.createdAt);
    // Un segundo cliente confirma que la información está en PostgreSQL.
    const segundaConexion = conectarBaseDatos(direccion);
    try { assert.equal((await segundaConexion.producto.findUniqueOrThrow({ where: { id } })).precio, 30); }
    finally { await segundaConexion.$disconnect(); }

    assert.equal((await fetch(`${url}/abc`, { method: 'DELETE' })).status, 400);
    respuesta = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: '', precio: -1, categoria: 'Pruebas' }) });
    assert.equal(respuesta.status, 400);
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).status, 400);
    assert.equal((await fetch(`${url}/${id}`, { method: 'DELETE' })).status, 204);
    assert.equal((await fetch(`${url}/${id}`, { method: 'DELETE' })).status, 404);
    assert.equal((await baseDatos.producto.findUnique({ where: { id } })), null);
    id = undefined;
  } finally {
    if (id !== undefined) await baseDatos.producto.deleteMany({ where: { id } });
    await new Promise<void>((resolver, rechazar) => servidor.close((error) => error ? rechazar(error) : resolver()));
    await baseDatos.$disconnect();
  }
});
