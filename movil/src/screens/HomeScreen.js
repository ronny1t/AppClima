import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Linking, ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { signOut } from 'firebase/auth';
import { collection, addDoc, doc, setDoc, serverTimestamp, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import WeatherCard from '../components/WeatherCard';
import { getWeatherByCoords } from '../services/weatherApi';
import { auth, db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { convertTemp, tempLabel } from '../utils/unitUtils';
import { verificarAlertas } from '../services/alertUtils';

export default function HomeScreen({ navigation }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recentRecords, setRecentRecords] = useState([]);
  const { user } = useAuth();
  const { toggleTheme, colors, theme, units, changeUnits } = useSettings();
  const ultimoGuardado = useRef(0);

  useEffect(() => {
    if (!db || !user) return;
    const q = query(
      collection(db, 'records'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(7)
    );
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setRecentRecords(list.reverse());
    });
    return unsub;
  }, [user]);

  const guardarEnFirestore = async (data, lat, lon) => {
    if (!db || !user) return;
    const ahora = Date.now();
    if (ahora - ultimoGuardado.current < 30000) return;
    ultimoGuardado.current = ahora;
    try {
      await addDoc(collection(db, 'records'), {
        userId: user.uid,
        city: data.city,
        temperature: data.temp,
        feelsLike: data.feelsLike ?? null,
        humidity: data.humidity,
        windSpeed: data.windSpeed,
        rain: data.rain ?? 0,
        pressure: data.pressure ?? null,
        uvIndex: data.uvIndex ?? null,
        rainProbability: data.rainProbability ?? null,
        condition: data.condition,
        description: data.description,
        latitude: lat,
        longitude: lon,
        tipo: 'tiempo_real',
        timestamp: serverTimestamp(),
      });
      await setDoc(doc(db, 'dispositivos', user.uid + '_movil'), {
        dispositivoId: user.uid + '_movil',
        nombre: 'App movil',
        tipo: 'movil',
        ciudad: data.city,
        usuario: user.email || user.uid,
        ultimaConexion: serverTimestamp(),
      });
      verificarAlertas({ userId: user.uid, city: data.city, temperature: data.temp, humidity: data.humidity, windSpeed: data.windSpeed, pressure: data.pressure, rain: data.rain });
    } catch (e) {
      console.warn('Error al guardar en Firestore:', e.message);
    }
  };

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
      const lat = loc.coords.latitude;
      const lon = loc.coords.longitude;
      const data = await getWeatherByCoords(lat, lon);
      setWeather(data);
      guardarEnFirestore(data, lat, lon);
    } catch (e) {
      setError(e.message || 'Error al obtener ubicación o clima');
    } finally {
      setLoading(false);
    }
  };

  const openMap = () => {
    if (!weather) return;
    const url = `https://www.google.com/maps?q=${weather.lat},${weather.lon}`;
    Linking.openURL(url).catch(() => {});
  };

  useEffect(() => {
    fetchLocationWeather();
  }, []);

  const maxTemp = Math.max(...recentRecords.map(r => r.temperature ?? 0), 1);
  const chartData = recentRecords.map(r => ({
    label: r.city?.slice(0, 3) || '---',
    temp: r.temperature ?? 0,
    humidity: r.humidity ?? 0,
    time: r.timestamp?.toDate ? r.timestamp.toDate() : new Date(),
  }));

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
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>Mi Clima</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{weather?.description}</Text>
          </View>
          <View style={styles.topActions}>
            <TouchableOpacity onPress={toggleTheme} style={styles.topBtn}>
              <MaterialCommunityIcons name={theme === 'dark' ? 'weather-sunny' : 'weather-night'} size={22} color="#fff" />
            </TouchableOpacity>
            {weather?.lat && (
              <TouchableOpacity onPress={openMap} style={styles.topBtn}>
                <MaterialCommunityIcons name="map-marker-radius" size={22} color="#4FC3F7" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={fetchLocationWeather} style={styles.topBtn}>
              <MaterialCommunityIcons name="refresh" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => signOut(auth)} style={styles.topBtn}>
              <MaterialCommunityIcons name="logout" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.weatherContainer}>
          <WeatherCard weather={weather} />
        </View>

        {chartData.length > 1 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              <MaterialCommunityIcons name="chart-bar" size={16} color="#4FC3F7" /> Tendencia (últimos {chartData.length})
            </Text>
            <View style={styles.chartRow}>
              {chartData.map((d, i) => {
                const barH = maxTemp > 0 ? (d.temp / maxTemp) * 100 : 0;
                return (
                  <View key={i} style={styles.barCol}>
                    <Text style={[styles.barTemp, { color: colors.textSecondary }]}>{d.temp}°</Text>
                    <View style={[styles.bar, { height: Math.max(barH, 4) }]} />
                    <Text style={[styles.barLabel, { color: colors.textMuted }]}>{d.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.unitsRow}>
          <Text style={styles.unitsLabel}>Unidades: </Text>
          <TouchableOpacity
            style={[styles.unitBtn, units === 'metric' && styles.unitBtnActive]}
            onPress={() => changeUnits('metric')}
          >
            <Text style={[styles.unitText, units === 'metric' && styles.unitTextActive]}>°C / km/h</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.unitBtn, units === 'imperial' && styles.unitBtnActive]}
            onPress={() => changeUnits('imperial')}
          >
            <Text style={[styles.unitText, units === 'imperial' && styles.unitTextActive]}>°F / mph</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'capitalize',
    marginTop: 2,
  },
  topActions: {
    flexDirection: 'row',
    gap: 12,
  },
  topBtn: {
    padding: 4,
  },
  weatherContainer: {
    justifyContent: 'center',
  },
  chartCard: {
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 20,
    padding: 16,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 16,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 120,
  },
  barCol: {
    alignItems: 'center',
    flex: 1,
  },
  barTemp: {
    fontSize: 9,
    marginBottom: 4,
  },
  bar: {
    width: 14,
    backgroundColor: '#4FC3F7',
    borderRadius: 7,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 8,
    marginTop: 4,
  },
  unitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 8,
  },
  unitsLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
  },
  unitBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  unitBtnActive: {
    backgroundColor: '#4FC3F7',
  },
  unitText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontWeight: '600',
  },
  unitTextActive: {
    color: '#fff',
  },
});
