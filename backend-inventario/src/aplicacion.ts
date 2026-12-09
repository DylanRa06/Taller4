import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import type { PrismaClient } from '../generated/prisma/client.js';
import { ErrorSolicitud, validarIdentificador, validarProducto, type DatosProducto } from './validacion.js';

export function crearAplicacion(baseDatos: PrismaClient) {
  const aplicacion = express();
  aplicacion.disable('x-powered-by');
  aplicacion.use(cors());
  aplicacion.use(express.json({ limit: '10mb' }));

  aplicacion.get('/', (_solicitud, respuesta) => {
    respuesta.json({ mensaje: 'InventarioPro: servidor activo', productos: '/productos' });
  });
  aplicacion.get('/productos', async (_solicitud, respuesta) => {
    const productos = await baseDatos.producto.findMany({ orderBy: { id: 'desc' } });
    respuesta.json(productos);
  });
  aplicacion.post('/productos', async (solicitud, respuesta) => {
    const datos = validarProducto(solicitud.body, false) as DatosProducto;
    const producto = await baseDatos.producto.create({ data: datos });
    respuesta.status(201).json(producto);
  });
  aplicacion.put('/productos/:id', async (solicitud, respuesta) => {
    const id = validarIdentificador(solicitud.params.id);
    const datos = validarProducto(solicitud.body, true);
    const producto = await baseDatos.producto.update({ where: { id }, data: datos });
    respuesta.json(producto);
  });
  aplicacion.delete('/productos/:id', async (solicitud, respuesta) => {
    const id = validarIdentificador(solicitud.params.id);
    await baseDatos.producto.delete({ where: { id } });
    respuesta.status(204).send();
  });
  aplicacion.use((_solicitud, respuesta) => respuesta.status(404).json({ mensaje: 'Ruta no encontrada.' }));

  const manejarErrores: ErrorRequestHandler = (error: unknown, _solicitud, respuesta, _siguiente) => {
    if (error instanceof ErrorSolicitud) {
      respuesta.status(error.estado).json({ mensaje: error.message });
      return;
    }
    const detalle = error as { code?: string; type?: string };
    if (detalle.code === 'P2025') respuesta.status(404).json({ mensaje: 'Producto no encontrado.' });
    else if (detalle.type === 'entity.too.large') respuesta.status(413).json({ mensaje: 'La imagen supera el límite de 10 MB.' });
    else if (detalle.type === 'entity.parse.failed') respuesta.status(400).json({ mensaje: 'El JSON enviado no es válido.' });
    else {
      console.error('Error del servidor:', error instanceof Error ? error.name : 'desconocido');
      respuesta.status(500).json({ mensaje: 'No se pudo completar la operación. Comprueba la conexión a PostgreSQL y las migraciones.' });
    }
  };
  aplicacion.use(manejarErrores);
  return aplicacion;
}
