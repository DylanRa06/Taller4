import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProveedorProductos } from './src/context/ProductoContext';
import ListaProductos from './src/screens/ProductosScreen';
import FormularioProducto from './src/screens/NuevoProductoScreen';
import type { RutasPestanas } from './src/tipos';

const Pestanas = createBottomTabNavigator<RutasPestanas>();

export default function Aplicacion() {
  return <SafeAreaProvider>
    <ProveedorProductos>
      <NavigationContainer>
        <StatusBar style="dark" />
        <Pestanas.Navigator screenOptions={({ route: ruta }) => ({
          headerTitle: 'InventarioPro · Dylan Ramón', headerTitleAlign: 'center',
          headerTintColor: '#142b48', tabBarActiveTintColor: '#1762c4', tabBarInactiveTintColor: '#526277',
          tabBarIcon: ({ color, size: tamano, focused: seleccionada }) => <Ionicons
            name={ruta.name === 'Productos' ? seleccionada ? 'cube' : 'cube-outline' : seleccionada ? 'add-circle' : 'add-circle-outline'}
            color={color} size={tamano} />,
        })}>
          <Pestanas.Screen name="Productos" component={ListaProductos} options={{ title: 'Productos' }} />
          <Pestanas.Screen name="NuevoProducto" component={FormularioProducto} options={{ title: 'Agregar producto' }}
            listeners={({ navigation: navegacion }) => ({ tabPress: () => navegacion.setParams({ id: undefined }) })} />
        </Pestanas.Navigator>
      </NavigationContainer>
    </ProveedorProductos>
  </SafeAreaProvider>;
}
