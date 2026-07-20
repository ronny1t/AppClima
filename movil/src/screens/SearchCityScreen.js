import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator, Keyboard, Linking, Share,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { collection, addDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import WeatherCard from '../components/WeatherCard';
import { getWeatherByCity, getWeatherByCoords } from '../services/weatherApi';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { verificarAlertas } from '../services/alertUtils';
import AnimatedButton from '../components/AnimatedButton';

const GEOCODE_URL = 'https://nominatim.openstreetmap.org/reverse';

export default function SearchCityScreen() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const { user } = useAuth();
  const mounted = useRef(true);

  useEffect(() => {
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    detectarUbicacionActual();
  }, []);

  const reverseGeocode = async (lat, lon) => {
    try {
      const res = await fetch(`${GEOCODE_URL}?lat=${lat}&lon=${lon}&format=json&accept-language=es`);
      if (!res.ok) return null;
      const json = await res.json();
      return json?.address?.city || json?.address?.town || json?.address?.village || json?.address?.municipality || json?.address?.county || json?.name || null;
    } catch {
      return null;
    }
  };

  const detectarUbicacionActual = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted.current) return;
      if (status !== 'granted') {
        setGpsError('Permiso denegado. Escribe una ciudad manualmente.');
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeout: 10000,
      });
      if (!mounted.current) return;
      const cityName = await reverseGeocode(loc.coords.latitude, loc.coords.longitude);
      if (!mounted.current) return;
      if (cityName) setCity(cityName);
      try {
        const data = await getWeatherByCoords(loc.coords.latitude, loc.coords.longitude);
        if (mounted.current) setWeather(data);
      } catch {
        if (mounted.current && cityName) {
          setGpsError('Clima no disponible. Busca manualmente.');
        }
      }
    } catch (e) {
      if (mounted.current) {
        setGpsError('No se pudo obtener ubicación. Escribe una ciudad manualmente.');
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!city.trim()) return;
    Keyboard.dismiss();
    setSearchLoading(true);
    setWeather(null);
    try {
      const data = await getWeatherByCity(city.trim());
      setWeather(data);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSave = async () => {
    if (!weather) return;
    if (!db) {
      Alert.alert('Error', 'Firebase no está configurado');
      return;
    }
    if (!user) {
      Alert.alert('Error', 'Debes iniciar sesión para guardar');
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'records'), {
        userId: user.uid,
        city: weather.city,
        temperature: weather.temp,
        feelsLike: weather.feelsLike ?? null,
        humidity: weather.humidity,
        windSpeed: weather.windSpeed,
        rain: weather.rain ?? 0,
        pressure: weather.pressure ?? null,
        uvIndex: weather.uvIndex ?? null,
        rainProbability: weather.rainProbability ?? null,
        airQuality: weather.airQuality ?? null,
        condition: weather.condition,
        description: weather.description,
        latitude: weather.lat ?? null,
        longitude: weather.lon ?? null,
        photoURL: '',
        timestamp: serverTimestamp(),
      });
      await setDoc(doc(db, 'dispositivos', user.uid + '_movil'), {
        dispositivoId: user.uid + '_movil',
        nombre: 'App movil',
        tipo: 'movil',
        ciudad: weather.city,
        usuario: user.email || user.uid,
        ultimaConexion: serverTimestamp(),
      });
      verificarAlertas({ userId: user.uid, city: weather.city, temperature: weather.temp, humidity: weather.humidity, windSpeed: weather.windSpeed, pressure: weather.pressure, rain: weather.rain });
      Alert.alert('Guardado', 'Registro guardado correctamente');
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el registro');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GradientBackground temp={weather?.temp} condition={weather?.condition}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Buscar Ciudad</Text>

        <View style={styles.searchRow}>
          <TextInput
            style={styles.input}
            placeholder="Ej: Riobamba, Quito, Guayaquil..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={city}
            onChangeText={setCity}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <MaterialCommunityIcons name="magnify" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {gpsError && !weather && (
          <Text style={styles.gpsHint}>{gpsError}</Text>
        )}

        {loading && <ActivityIndicator size="large" color="#fff" style={{ marginTop: 40 }} />}
        {searchLoading && <ActivityIndicator size="large" color="#fff" style={{ marginTop: 40 }} />}

        {weather && (
          <View style={styles.resultContainer}>
            <WeatherCard weather={weather} />
            <View style={styles.actionRow}>
              {weather.lat && (
                <TouchableOpacity style={styles.mapBtn} onPress={() => Linking.openURL(`https://www.google.com/maps?q=${weather.lat},${weather.lon}`).catch(() => {})}>
                  <MaterialCommunityIcons name="map" size={18} color="#fff" />
                  <Text style={styles.actionText}>Mapa</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.shareBtn} onPress={() => Share.share({ message: `🌤 Clima en ${weather.city}: ${weather.temp}°C, ${weather.description}` }).catch(() => {})}>
                <MaterialCommunityIcons name="share-variant" size={18} color="#fff" />
                <Text style={styles.actionText}>Compartir</Text>
              </TouchableOpacity>
            </View>
            <AnimatedButton
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
            >
              <MaterialCommunityIcons name="content-save" size={22} color="#fff" />
              <Text style={styles.saveText}>{saving ? 'Guardando...' : 'Guardar Registro'}</Text>
            </AnimatedButton>
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 20,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    color: '#fff',
  },
  searchBtn: {
    backgroundColor: '#4FC3F7',
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsHint: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  resultContainer: {
    flex: 1,
    marginTop: 10,
  },
  saveBtn: {
    flexDirection: 'row',
    backgroundColor: '#66BB6A',
    borderRadius: 14,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    marginHorizontal: 20,
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 16,
    marginHorizontal: 20,
  },
  mapBtn: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 6,
  },
  shareBtn: {
    flexDirection: 'row',
    backgroundColor: '#7C4DFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
