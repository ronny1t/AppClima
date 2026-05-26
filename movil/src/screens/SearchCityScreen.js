import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Keyboard,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import WeatherCard from '../components/WeatherCard';
import { getWeatherByCity } from '../services/weatherApi';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function SearchCityScreen() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  const handleSearch = async () => {
    if (!city.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    setWeather(null);
    try {
      const data = await getWeatherByCity(city.trim());
      setWeather(data);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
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
        airQuality: weather.airQuality ?? null,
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
        condition: weather.condition,
        description: weather.description,
        photoURL: '',
        timestamp: serverTimestamp(),
      });
      Alert.alert('Guardado', 'Registro guardado correctamente');
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el registro');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GradientBackground temp={weather?.temp} condition={weather?.condition}>
      <View style={styles.container}>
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

        {loading && <ActivityIndicator size="large" color="#fff" style={{ marginTop: 40 }} />}

        {weather && (
          <View style={styles.resultContainer}>
            <WeatherCard weather={weather} />
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
            >
              <MaterialCommunityIcons name="content-save" size={22} color="#fff" />
              <Text style={styles.saveText}>{saving ? 'Guardando...' : 'Guardar Registro'}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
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
});