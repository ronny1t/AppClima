import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

import SplashScreen from '../screens/SplashScreen';
import AuthScreen from '../screens/AuthScreen';
import HomeScreen from '../screens/HomeScreen';
import SearchCityScreen from '../screens/SearchCityScreen';
import HistoryScreen from '../screens/HistoryScreen';
import DatosEntryScreen from '../screens/DatosEntryScreen';
import CityStatsScreen from '../screens/CityStatsScreen';
import AdminScreen from '../screens/AdminScreen';
import AlertBanner from '../components/AlertBanner';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const baseIconos = {
  Home: ['home', 'home-outline'],
  Datos: ['pencil', 'pencil-outline'],
  Search: ['search', 'search-outline'],
  Stats: ['bar-chart', 'bar-chart-outline'],
  History: ['time', 'time-outline'],
  Admin: ['shield', 'shield-outline'],
};

function MainTabs() {
  const { rol } = useAuth();
  const esAdmin = rol === 'admin';

  return (
    <View style={{ flex: 1 }}>
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const [on, off] = baseIconos[route.name] || ['help', 'help-outline'];
          return <Ionicons name={focused ? on : off} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#4FC3F7',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.4)',
        tabBarStyle: {
          backgroundColor: 'rgba(15,32,39,0.85)',
          borderTopColor: 'rgba(255,255,255,0.08)',
          borderTopWidth: 1,
          paddingBottom: 6,
          paddingTop: 6,
          height: 62,
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 12,
          borderRadius: 20,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        },
        tabBarLabelStyle: { fontSize: 9, fontWeight: '600' },
      })}
    >        
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Inicio' }} />
      <Tab.Screen name="Datos" component={DatosEntryScreen} options={{ tabBarLabel: 'Ingresar' }} />
      <Tab.Screen name="Stats" component={CityStatsScreen} options={{ tabBarLabel: 'Ciudades' }} />
      <Tab.Screen name="Search" component={SearchCityScreen} options={{ tabBarLabel: 'Buscar' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarLabel: 'Historial' }} />
      {esAdmin && <Tab.Screen name="Admin" component={AdminScreen} options={{ tabBarLabel: 'Admin' }} />}
    </Tab.Navigator>
      <AlertBanner />
    </View>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <RootNavigator />
    </NavigationContainer>
  );
}
