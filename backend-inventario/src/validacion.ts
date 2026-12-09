export type DatosProducto = {
  nombre: string;
  precio: number;
  categoria: string;
  fotoBase64?: string | null;
};

export class ErrorSolicitud extends Error {
  constructor(mensaje: string, public estado = 400) { super(mensaje); }
}

export function validarIdentificador(valor: string): number {
  const identificador = Number(valor);
  if (!/^\d+$/.test(valor) || !Number.isSafeInteger(identificador) || identificador < 1 || identificador > 2147483647) {
    throw new ErrorSolicitud('El identificador debe ser un entero positivo válido.');
  }
  return identificador;
}

export function validarProducto(cuerpo: unknown, parcial: boolean): Partial<DatosProducto> {
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    throw new ErrorSolicitud('Envía un objeto JSON con los datos del producto.');
  }
  const entrada = cuerpo as Record<string, unknown>;
  const datos: Partial<DatosProducto> = {};
  // Seleccionamos los campos permitidos: el cliente no establece id ni createdAt.
  for (const campo of ['nombre', 'categoria'] as const) {
    if (!parcial || campo in entrada) {
      if (typeof entrada[campo] !== 'string' || !entrada[campo].trim()) {
        throw new ErrorSolicitud(`El campo ${campo} es obligatorio.`);
      }
      datos[campo] = entrada[campo].trim();
    }
  }
  if (!parcial || 'precio' in entrada) {
    if (typeof entrada.precio !== 'number' || !Number.isFinite(entrada.precio) || entrada.precio < 0) {
      throw new ErrorSolicitud('El precio debe ser un número mayor o igual que cero.');
    }
    datos.precio = entrada.precio;
  }
  if ('fotoBase64' in entrada) {
    const foto = entrada.fotoBase64;
    if (foto === null || foto === '') datos.fotoBase64 = null;
    else if (typeof foto === 'string' && foto.length <= 8_000_000 && foto.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(foto)) {
      datos.fotoBase64 = foto;
    } else throw new ErrorSolicitud('La foto debe ser Base64 válido y ocupar menos de 8 MB de texto.');
  }
  if (parcial && Object.keys(datos).length === 0) throw new ErrorSolicitud('No hay campos válidos para actualizar.');
  return datos;
}
