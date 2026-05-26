import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { signOut } from 'firebase/auth';
import GradientBackground from '../components/GradientBackground';
import WeatherCard from '../components/WeatherCard';
import { getWeatherByCoords } from '../services/weatherApi';
import { auth } from '../services/firebase';

export default function HomeScreen({ navigation }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLocationWeather = async () => {
    setLoading(true);
    setError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Permiso de ubicación denegado');
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const data = await getWeatherByCoords(loc.coords.latitude, loc.coords.longitude);
      setWeather(data);
    } catch (e) {
      setError(e.message || 'Error al obtener ubicación o clima');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocationWeather();
  }, []);

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Obteniendo tu ubicación...</Text>
        </View>
      </GradientBackground>
    );
  }

  if (error) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <MaterialCommunityIcons name="alert-circle-outline" size={60} color="#fff" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchLocationWeather}>
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground temp={weather.temp} condition={weather.condition}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Text style={styles.greeting}>Mi Clima</Text>
          <View style={styles.topActions}>
            <TouchableOpacity onPress={fetchLocationWeather} style={styles.topBtn}>
              <MaterialCommunityIcons name="refresh" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => signOut(auth)} style={styles.topBtn}>
              <MaterialCommunityIcons name="logout" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.weatherContainer}>
          <WeatherCard weather={weather} />
        </View>

        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('Camera', { weather })}
        >
          <MaterialCommunityIcons name="camera" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  retryBtn: {
    marginTop: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  topActions: {
    flexDirection: 'row',
    gap: 12,
  },
  topBtn: {
    padding: 4,
  },
  weatherContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 24,
    backgroundColor: '#4FC3F7',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});
