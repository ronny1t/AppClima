import { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert, Keyboard, Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientBackground from '../components/GradientBackground';
import { getWeatherByCity, getHistoricalData } from '../services/weatherApi';
import { calcularUmbrales, guardarUmbrales } from '../services/alertUtils';
import AnimatedButton from '../components/AnimatedButton';

export default function CityStatsScreen() {
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [generando, setGenerando] = useState(false);

  const handleSearch = async () => {
    if (!city.trim()) return;
    Keyboard.dismiss();
    setLoading(true);
    setStats(null);
    try {
      const weather = await getWeatherByCity(city.trim());
      if (!weather || !weather.lat) {
        Alert.alert('Error', 'No se pudo encontrar la ciudad');
        setLoading(false);
        return;
      }
      const hist = await getHistoricalData(weather.lat, weather.lon);
      if (!hist) {
        Alert.alert('Sin datos', 'No hay datos historicos para esta ciudad');
        setLoading(false);
        return;
      }
      setStats({
        ciudad: weather.city,
        totalDias: hist.totalDias,
        temperatura: hist.temperatura,
        lluvia: hist.lluvia,
        viento: hist.viento,
        lat: weather.lat,
        lon: weather.lon,
      });
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerarAlertas = async () => {
    if (!stats) return;
    setGenerando(true);
    try {
      const registrosSimulados = [];
      for (let i = 0; i < 30; i++) {
        const tempBase = (stats.temperatura.min + stats.temperatura.max) / 2;
        const rango = (stats.temperatura.max - stats.temperatura.min) / 2;
        registrosSimulados.push({
          temperature: tempBase + (Math.random() - 0.5) * rango,
          humidity: 50 + (Math.random() - 0.5) * 30,
          windSpeed: (stats.viento.min + stats.viento.max) / 2 + (Math.random() - 0.5) * 5,
          pressure: 1013 + (Math.random() - 0.5) * 20,
          rain: (stats.lluvia.min + stats.lluvia.max) / 2 + Math.random() * 5,
        });
      }
      const umbrales = await calcularUmbrales(registrosSimulados);
      if (!umbrales) {
        Alert.alert('Error', 'No se pudieron calcular los umbrales');
        return;
      }
      await guardarUmbrales(stats.ciudad, umbrales);
      Alert.alert('Umbrales generados', `Alertas dinamicas activas para ${stats.ciudad}`);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setGenerando(false);
    }
  };

  const StatCard = ({ icon, label, avg, min, max, color }) => (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
        <Text style={styles.statLabel}>{label}</Text>
      </View>
      <Text style={[styles.statAvg, { color }]}>{avg?.toFixed(1) ?? '--'}</Text>
      <View style={styles.statRange}>
        <Text style={styles.statMin}>Min: {min?.toFixed(1) ?? '--'}</Text>
        <Text style={styles.statMax}>Max: {max?.toFixed(1) ?? '--'}</Text>
      </View>
    </View>
  );

  return (
    <GradientBackground>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Historial por Ciudad</Text>

        <View style={styles.searchRow}>
          <TextInput
            style={styles.input}
            placeholder="Ej: Riobamba, Quito..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={city}
            onChangeText={setCity}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <AnimatedButton style={styles.searchBtn} onPress={handleSearch}>
            <MaterialCommunityIcons name="chart-bar" size={24} color="#fff" />
          </AnimatedButton>
        </View>

        {loading && <ActivityIndicator size="large" color="#fff" style={{ marginTop: 40 }} />}

        {stats && (
          <>
            <View style={styles.totalRow}>
              <MaterialCommunityIcons name="calendar" size={16} color="#4FC3F7" />
              <Text style={styles.totalText}>{stats.ciudad} — {stats.totalDias.toLocaleString()} dias historicos</Text>
            </View>

            <View style={styles.statsRow}>
              <StatCard icon="thermometer" label="Temperatura °C" avg={stats.temperatura.avg} min={stats.temperatura.min} max={stats.temperatura.max} color="#FF8A65" />
              <StatCard icon="weather-windy" label="Viento km/h" avg={stats.viento.avg} min={stats.viento.min} max={stats.viento.max} color="#81C784" />
            </View>
            <View style={styles.statsRow}>
              <StatCard icon="weather-rainy" label="Lluvia mm" avg={stats.lluvia.avg} min={stats.lluvia.min} max={stats.lluvia.max} color="#4DD0E1" />
              <View style={{ flex: 1 }} />
            </View>

            <AnimatedButton
              style={[styles.alertBtn, generando && { opacity: 0.6 }]}
              onPress={handleGenerarAlertas}
              disabled={generando}
            >
              <MaterialCommunityIcons name="bell-ring" size={20} color="#fff" />
              <Text style={styles.alertBtnText}>
                {generando ? 'Generando...' : 'Generar Alertas Dinamicas'}
              </Text>
            </AnimatedButton>
          </>
        )}

        {!loading && !stats && (
          <View style={styles.hintContainer}>
            <MaterialCommunityIcons name="information" size={40} color="rgba(255,255,255,0.3)" />
            <Text style={styles.hintText}>Busca una ciudad para ver sus estadisticas climaticas historicas desde 2020</Text>
          </View>
        )}
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
    color: '#fff',
  },
  searchBtn: {
    backgroundColor: '#7C4DFF',
    width: 50,
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  totalText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  statsRow: {
    gap: 10,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 14,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    flex: 1,
  },
  statAvg: {
    fontSize: 28,
    fontWeight: '300',
    marginBottom: 4,
  },
  statRange: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statMin: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
  },
  statMax: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
  },
  alertBtn: {
    flexDirection: 'row',
    backgroundColor: '#EF5350',
    borderRadius: 14,
    padding: 14,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginVertical: 16,
  },
  alertBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  hintContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
    paddingHorizontal: 40,
  },
});
