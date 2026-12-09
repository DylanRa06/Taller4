import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, mensajeError } from '../config/api';

export type Producto = {
  id: number;
  nombre: string;
  precio: number;
  categoria: string;
  fotoBase64: string | null;
  createdAt: string;
};
export type DatosProducto = Omit<Producto, 'id' | 'createdAt'>;
type EstadoProductos = {
  productos: Producto[];
  cargando: boolean;
  error: string | null;
  consultarProductos: () => Promise<void>;
  agregarProducto: (datos: DatosProducto) => Promise<void>;
  actualizarProducto: (id: number, datos: DatosProducto) => Promise<void>;
  eliminarProducto: (id: number) => Promise<void>;
};
const Contexto = createContext<EstadoProductos | undefined>(undefined);

export function ProveedorProductos({ children }: { children: ReactNode }) {
  const [productos, establecerProductos] = useState<Producto[]>([]);
  const [cargando, establecerCargando] = useState(true);
  const [error, establecerError] = useState<string | null>(null);
  const version = useRef(0);

  const consultarProductos = useCallback(async () => {
    const consulta = ++version.current;
    establecerCargando(true);
    establecerError(null);
    try {
      const respuesta = await api.get<Producto[]>('/productos');
      if (consulta === version.current) establecerProductos(respuesta.data);
    } catch (problema) {
      if (consulta === version.current) establecerError(mensajeError(problema));
    } finally {
      establecerCargando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    const consulta = ++version.current;
    void api.get<Producto[]>('/productos').then((respuesta) => {
      if (activo && consulta === version.current) establecerProductos(respuesta.data);
    }).catch((problema: unknown) => {
      if (activo && consulta === version.current) establecerError(mensajeError(problema));
    }).finally(() => { if (activo) establecerCargando(false); });
    return () => { activo = false; };
  }, []);

  async function agregarProducto(datos: DatosProducto) {
    const respuesta = await api.post<Producto>('/productos', datos);
    ++version.current;
    establecerProductos((anteriores) => [respuesta.data, ...anteriores]);
    establecerError(null);
  }
  async function actualizarProducto(id: number, datos: DatosProducto) {
    const respuesta = await api.put<Producto>(`/productos/${id}`, datos);
    ++version.current;
    establecerProductos((anteriores) => anteriores.map((producto) => producto.id === id ? respuesta.data : producto));
    establecerError(null);
  }
  async function eliminarProducto(id: number) {
    await api.delete(`/productos/${id}`);
    ++version.current;
    establecerProductos((anteriores) => anteriores.filter((producto) => producto.id !== id));
    establecerError(null);
  }
  return <Contexto.Provider value={{ productos, cargando, error, consultarProductos, agregarProducto, actualizarProducto, eliminarProducto }}>
    {children}
  </Contexto.Provider>;
}

export function useProductos() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useProductos debe estar dentro de ProveedorProductos.');
  return contexto;
}
