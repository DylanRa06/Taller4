import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mensajeError } from '../config/api';
import { useProductos } from '../context/ProductoContext';
import type { RutasPestanas } from '../tipos';
import { estilos } from './estilos';

type Propiedades = BottomTabScreenProps<RutasPestanas, 'NuevoProducto'>;
export default function FormularioProducto({ navigation: navegacion, route: ruta }: Propiedades) {
  const { productos, agregarProducto, actualizarProducto } = useProductos();
  const identificador = ruta.params?.id;
  const productoEditar = productos.find((producto) => producto.id === identificador);
  const [nombre, establecerNombre] = useState('');
  const [precioTexto, establecerPrecioTexto] = useState('');
  const [categoria, establecerCategoria] = useState('');
  const [fotoBase64, establecerFoto] = useState<string | null>(null);
  const [guardando, establecerGuardando] = useState(false);
  const [abriendoCamara, establecerAbriendoCamara] = useState(false);
  const operacionActiva = useRef(false);

  useFocusEffect(useCallback(() => {
    establecerNombre(productoEditar?.nombre ?? '');
    establecerPrecioTexto(productoEditar ? String(productoEditar.precio) : '');
    establecerCategoria(productoEditar?.categoria ?? '');
    establecerFoto(productoEditar?.fotoBase64 ?? null);
  }, [productoEditar]));

  async function tomarFoto() {
    if (operacionActiva.current) return;
    operacionActiva.current = true;
    establecerAbriendoCamara(true);
    try {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) {
        Alert.alert('Permiso de cámara', 'Permite el acceso a la cámara para fotografiar el producto.', [
          { text: 'Cancelar', style: 'cancel' },
          ...(!permiso.canAskAgain ? [{ text: 'Abrir ajustes', onPress: () => { void Linking.openSettings(); } }] : []),
        ]);
        return;
      }
      const resultado = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], base64: true, quality: 0.3 });
      if (resultado.canceled) return;
      const imagen = resultado.assets[0]?.base64;
      if (!imagen) {
        Alert.alert('Foto no disponible', 'No se pudieron obtener los datos de la fotografía. Inténtalo de nuevo.');
        return;
      }
      if (imagen.length > 8_000_000) {
        Alert.alert('Foto demasiado grande', 'Vuelve a tomar la fotografía con menor resolución.');
        return;
      }
      establecerFoto(imagen);
    } catch {
      Alert.alert('No se pudo abrir la cámara', 'Comprueba el permiso de cámara y vuelve a intentarlo desde tu celular.');
    } finally {
      operacionActiva.current = false;
      establecerAbriendoCamara(false);
    }
  }

  async function guardarProducto() {
    if (operacionActiva.current) return;
    if (!nombre.trim() || !precioTexto.trim() || !categoria.trim()) {
      Alert.alert('Campos incompletos', 'Completa nombre, precio y categoría.');
      return;
    }
    const normalizado = precioTexto.trim().replace(',', '.');
    const precio = parseFloat(normalizado);
    if (!/^\d+(\.\d+)?$/.test(normalizado) || !Number.isFinite(precio) || precio < 0) {
      Alert.alert('Precio inválido', 'Escribe un precio mayor o igual que cero, por ejemplo 12.50.');
      return;
    }
    if (identificador !== undefined && !productoEditar) {
      Alert.alert('Producto no encontrado', 'El producto ya no está disponible. Regresa al inventario.');
      return;
    }
    operacionActiva.current = true;
    establecerGuardando(true);
    try {
      const datos = { nombre: nombre.trim(), precio, categoria: categoria.trim(), fotoBase64 };
      if (identificador !== undefined) await actualizarProducto(identificador, datos);
      else await agregarProducto(datos);
      establecerNombre('');
      establecerPrecioTexto('');
      establecerCategoria('');
      establecerFoto(null);
      navegacion.setParams({ id: undefined });
      navegacion.navigate('Productos');
    } catch (problema) {
      Alert.alert('No se pudo guardar', mensajeError(problema));
    } finally {
      operacionActiva.current = false;
      establecerGuardando(false);
    }
  }
  const ocupado = guardando || abriendoCamara;
  return (
    <SafeAreaView style={estilos.pantalla} edges={['left', 'right']}>
      <KeyboardAvoidingView style={estilos.flexible} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={estilos.formulario} keyboardShouldPersistTaps="handled">
          <Text style={estilos.encabezado}>{identificador !== undefined ? 'Editar producto' : 'Nuevo producto'}</Text>
          <Text style={estilos.descripcion}>Registra los datos y toma una foto del producto.</Text>
          <Text style={estilos.etiqueta}>Nombre</Text>
          <TextInput accessibilityLabel="Nombre del producto" style={estilos.entrada} value={nombre}
            onChangeText={establecerNombre} editable={!ocupado} placeholder="Ej.: Mochila negra" />
          <Text style={estilos.etiqueta}>Precio ($)</Text>
          <TextInput accessibilityLabel="Precio del producto" style={estilos.entrada} value={precioTexto}
            onChangeText={establecerPrecioTexto} editable={!ocupado} keyboardType="decimal-pad" placeholder="Ej.: 25.50" />
          <Text style={estilos.etiqueta}>Categoría</Text>
          <TextInput accessibilityLabel="Categoría del producto" style={estilos.entrada} value={categoria}
            onChangeText={establecerCategoria} editable={!ocupado} placeholder="Ej.: Mochilas" />
          <Pressable accessibilityRole="button" disabled={ocupado} style={[estilos.boton, ocupado && estilos.desactivado]}
            onPress={() => void tomarFoto()}>
            <Ionicons name="camera-outline" size={26} color="#ffffff" />
            <Text style={estilos.textoBoton}>{abriendoCamara ? 'Abriendo cámara…' : fotoBase64 ? 'Volver a tomar foto' : 'Tomar foto'}</Text>
          </Pressable>
          {fotoBase64 && <>
            <Image accessibilityLabel="Previsualización de la foto del producto" style={estilos.vistaPrevia}
              source={{ uri: `data:image/jpeg;base64,${fotoBase64}` }} />
            <Pressable accessibilityRole="button" disabled={ocupado} style={estilos.accion} onPress={() => establecerFoto(null)}>
              <Text style={estilos.textoAccion}>Quitar foto</Text>
            </Pressable>
          </>}
          <Pressable accessibilityRole="button" disabled={ocupado} onPress={() => void guardarProducto()}
            style={[estilos.boton, estilos.guardar, ocupado && estilos.desactivado]}>
            {guardando ? <ActivityIndicator color="#ffffff" /> : <Ionicons name="checkmark-circle-outline" size={24} color="#ffffff" />}
            <Text style={estilos.textoBoton}>{guardando ? 'Guardando…' : identificador !== undefined ? 'Guardar cambios' : 'Guardar Producto'}</Text>
          </Pressable>
          {identificador !== undefined && <Pressable accessibilityRole="button" disabled={ocupado}
            style={[estilos.boton, estilos.secundario]} onPress={() => {
              navegacion.setParams({ id: undefined });
              navegacion.navigate('Productos');
            }}><Text style={estilos.textoBoton}>Cancelar edición</Text></Pressable>}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
