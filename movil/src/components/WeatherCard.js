import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AnimatedWeatherIcon from './AnimatedWeatherIcon';
import { useSettings } from '../context/SettingsContext';
import { convertTemp, convertWind, tempLabel, windLabel } from '../utils/unitUtils';

export default function WeatherCard({ weather }) {
  const { units, colors } = useSettings();
  if (!weather) return null;

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <AnimatedWeatherIcon condition={weather.condition} size={80} />
        <Text style={[styles.temp, { color: colors.text }]}>{convertTemp(weather.temp, units)}{tempLabel(units)}</Text>
      </View>
      <Text style={[styles.city, { color: colors.text }]}>{weather.city}</Text>
      <Text style={[styles.desc, { color: colors.textSecondary }]}>{weather.description}</Text>

      <View style={styles.row}>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="water-percent" size={28} color="#4FC3F7" />
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Humedad</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{weather.humidity}%</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="weather-windy" size={28} color="#81C784" />
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Viento</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{convertWind(weather.windSpeed, units)}{windLabel(units)}</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="thermometer" size={28} color="#FF8A65" />
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Sensación</Text>
          <Text style={[styles.statValue, { color: colors.text }]}>{convertTemp(weather.feelsLike, units)}{tempLabel(units)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  temp: {
    fontSize: 64,
    fontWeight: '300',
    color: '#fff',
  },
  city: {
    fontSize: 28,
    fontWeight: '600',
    color: '#fff',
    marginTop: 8,
  },
  desc: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'capitalize',
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 10,
  },
  stat: {
    alignItems: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
