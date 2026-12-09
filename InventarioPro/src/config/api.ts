import { create, isAxiosError } from 'axios';

// En .env usa la IPv4 de tu PC, nunca localhost si abres la app en el celular.
export const DIRECCION_API = process.env.EXPO_PUBLIC_API_URL?.trim() || 'http://192.168.100.19:3000';
export const api = create({
  baseURL: DIRECCION_API.replace(/\/$/, ''),
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

export function mensajeError(error: unknown): string {
  if (isAxiosError<{ mensaje?: string }>(error)) {
    if (error.response?.data?.mensaje) return error.response.data.mensaje;
    if (!error.response) return 'No se pudo conectar al servidor. Comprueba que esté encendido, la dirección IP y que el celular y la PC usen la misma red Wi-Fi.';
  }
  return 'No se pudo completar la operación. Inténtalo nuevamente.';
}
