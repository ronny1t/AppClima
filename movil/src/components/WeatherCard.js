import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AnimatedWeatherIcon from './AnimatedWeatherIcon';

export default function WeatherCard({ weather }) {
  if (!weather) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AnimatedWeatherIcon condition={weather.condition} size={80} />
        <Text style={styles.temp}>{weather.temp}°C</Text>
      </View>
      <Text style={styles.city}>{weather.city}</Text>
      <Text style={styles.desc}>{weather.description}</Text>

      <View style={styles.row}>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="water-percent" size={28} color="#4FC3F7" />
          <Text style={styles.statLabel}>Humedad</Text>
          <Text style={styles.statValue}>{weather.humidity}%</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="weather-windy" size={28} color="#81C784" />
          <Text style={styles.statLabel}>Viento</Text>
          <Text style={styles.statValue}>{weather.windSpeed} m/s</Text>
        </View>
        <View style={styles.stat}>
          <MaterialCommunityIcons name="thermometer" size={28} color="#FF8A65" />
          <Text style={styles.statLabel}>Sensación</Text>
          <Text style={styles.statValue}>{weather.feelsLike}°C</Text>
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
