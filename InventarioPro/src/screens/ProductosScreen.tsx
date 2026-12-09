import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { mensajeError } from '../config/api';
import { useProductos, type Producto } from '../context/ProductoContext';
import type { RutasPestanas } from '../tipos';
import { estilos } from './estilos';

type Propiedades = BottomTabScreenProps<RutasPestanas, 'Productos'>;
export default function ListaProductos({ navigation: navegacion }: Propiedades) {
  const { productos, cargando, error, consultarProductos, eliminarProducto } = useProductos();
  const [eliminando, establecerEliminando] = useState<number | null>(null);

  function confirmarEliminar(producto: Producto) {
    Alert.alert('Eliminar producto', `¿Deseas eliminar «${producto.nombre}»?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        establecerEliminando(producto.id);
        try { await eliminarProducto(producto.id); }
        catch (problema) { Alert.alert('No se pudo eliminar', mensajeError(problema)); }
        finally { establecerEliminando(null); }
      } },
    ]);
  }
  return (
    <SafeAreaView style={estilos.pantalla} edges={['left', 'right']}>
      <FlatList
        data={productos}
        keyExtractor={(producto) => String(producto.id)}
        contentContainerStyle={estilos.contenido}
        refreshing={cargando}
        onRefresh={() => void consultarProductos()}
        ListHeaderComponent={<View style={{ gap: 12 }}>
          <Text style={estilos.encabezado}>Mi inventario</Text>
          <Text style={estilos.descripcion}>{productos.length} productos registrados</Text>
          <Pressable accessibilityRole="button" style={estilos.boton}
            onPress={() => navegacion.navigate('NuevoProducto', { id: undefined })}>
            <Ionicons name="add-circle-outline" size={24} color="#ffffff" />
            <Text style={estilos.textoBoton}>Agregar producto</Text>
          </Pressable>
          {error && <View style={estilos.tarjeta}>
            <Text style={estilos.error}>{error}</Text>
            <Pressable accessibilityRole="button" style={estilos.boton} onPress={() => void consultarProductos()}>
              <Text style={estilos.textoBoton}>Reintentar</Text>
            </Pressable>
          </View>}
        </View>}
        ListEmptyComponent={<View style={estilos.centro}>
          {cargando ? <ActivityIndicator size="large" color="#1762c4" /> : !error && <>
            <Ionicons name="cube-outline" size={55} color="#1762c4" />
            <Text style={estilos.nombre}>Tu inventario está vacío</Text>
            <Text style={estilos.descripcion}>Agrega tu primer producto con una fotografía.</Text>
          </>}
        </View>}
        renderItem={({ item: producto }) => <View style={estilos.tarjeta}>
          <View style={estilos.fila}>
            {producto.fotoBase64 ? <Image accessibilityLabel={`Foto de ${producto.nombre}`}
              source={{ uri: `data:image/jpeg;base64,${producto.fotoBase64}` }} style={estilos.imagen} /> :
              <View style={estilos.sinImagen}><Text style={estilos.textoSinImagen}>Sin Imagen</Text></View>}
            <View style={estilos.datos}>
              <Text style={estilos.nombre}>{producto.nombre}</Text>
              <Text style={estilos.categoria}>{producto.categoria}</Text>
              <Text style={estilos.precio}>${producto.precio.toFixed(2)}</Text>
            </View>
          </View>
          <View style={estilos.acciones}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${producto.nombre}`} style={estilos.accion}
              onPress={() => navegacion.navigate('NuevoProducto', { id: producto.id })}>
              <Ionicons name="pencil-outline" size={20} color="#174c96" /><Text style={estilos.textoAccion}>Editar</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Eliminar ${producto.nombre}`}
              disabled={eliminando !== null} style={[estilos.accion, estilos.eliminar, eliminando !== null && estilos.desactivado]}
              onPress={() => confirmarEliminar(producto)}>
              {eliminando === producto.id ? <ActivityIndicator color="#a51b2a" /> : <Ionicons name="trash-outline" size={20} color="#a51b2a" />}
              <Text style={estilos.textoEliminar}>Eliminar</Text>
            </Pressable>
          </View>
        </View>}
      />
    </SafeAreaView>
  );
}
