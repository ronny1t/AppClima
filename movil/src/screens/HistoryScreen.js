import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity,
  Alert, RefreshControl, Share,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { convertTemp, convertWind, convertRain, tempLabel, windLabel, rainLabel } from '../utils/unitUtils';

const condColors = {
  Clear: '#FFD93D', Clouds: '#B0C4DE', Rain: '#4FC3F7', Drizzle: '#81D4FA',
  Thunderstorm: '#7E57C2', Snow: '#E0E0E0', Mist: '#90A4AE', Fog: '#78909C',
  Haze: '#B0BEC5', Dust: '#A1887F', Smoke: '#8D6E63', Sand: '#BCAAA4',
  Ash: '#757575', Squall: '#546E7A', Tornado: '#37474F',
};

export default function HistoryScreen() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const { user } = useAuth();
  const { units, colors, theme } = useSettings();

  useEffect(() => {
    if (!db || !user) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'records'),
      where('userId', '==', user.uid)
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      list.sort((a, b) => {
        const ta = a.timestamp?.toDate?.()?.getTime() ?? 0;
        const tb = b.timestamp?.toDate?.()?.getTime() ?? 0;
        return tb - ta;
      });
      setRecords(list);
      setLoading(false);
    }, (err) => {
      console.error('Error al cargar historial:', err);
      setLoading(false);
    });
    return unsub;
  }, [user]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Eliminar registro',
      `¿Eliminar registro de ${item.city || '---'} del ${formatDate(item.timestamp)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'records', item.id));
            } catch (e) {
              Alert.alert('Error', 'No se pudo eliminar el registro');
            }
          },
        },
      ]
    );
  };

  const handleShare = async (item) => {
    try {
      const t = item.temperature != null ? `${convertTemp(item.temperature, units)}${tempLabel(units)}` : '--';
      const h = item.humidity != null ? `${item.humidity}%` : '--';
      const w = item.windSpeed != null ? `${convertWind(item.windSpeed, units)}${windLabel(units)}` : '--';
      const r = item.rain != null ? `${convertRain(item.rain, units)}${rainLabel(units)}` : '--';
      const msg = `🌤 Clima en ${item.city || '---'}\nTemperatura: ${t}\nHumedad: ${h}\nViento: ${w}\nLluvia: ${r}\n${formatDate(item.timestamp)}`;
      await Share.share({ message: msg });
    } catch (e) {
      // user cancelled
    }
  };

  const exportCSV = async () => {
    if (records.length === 0) {
      Alert.alert('Sin datos', 'No hay registros para exportar');
      return;
    }
    const header = 'Ciudad,Temperatura,Humedad,Viento,Lluvia,Presion,UV,ProbLluvia,Condicion,Fecha';
    const rows = records.map(r => {
      const f = r.timestamp?.toDate ? r.timestamp.toDate() : new Date();
      return [
        r.city || '',
        r.temperature ?? '',
        r.humidity ?? '',
        r.windSpeed ?? '',
        r.rain ?? '',
        r.pressure ?? '',
        r.uvIndex ?? '',
        r.rainProbability ?? '',
        r.condition || '',
        f.toISOString(),
      ].join(',');
    });
    const csv = header + '\n' + rows.join('\n');
    try {
      await Share.share({ message: csv, title: 'datos_clima.csv' });
    } catch (e) {
      // user cancelled
    }
  };

  const formatDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  const getCondIcon = (cond) => {
    const map = {
      Clear: 'weather-sunny', Clouds: 'weather-cloudy', Rain: 'weather-rainy',
      Drizzle: 'weather-rainy', Thunderstorm: 'weather-lightning-rainy', Snow: 'weather-snowy',
      Mist: 'weather-fog', Fog: 'weather-fog', Haze: 'weather-hazy',
      Dust: 'weather-dust', Smoke: 'weather-smoke', Sand: 'weather-dust',
      Ash: 'weather-cloudy', Squall: 'weather-windy', Tornado: 'weather-tornado',
    };
    return map[cond] || 'weather-cloudy';
  };

  const renderItem = ({ item }) => {
    const isExpanded = expandedId === item.id;
    const condColor = condColors[item.condition] || '#94a3b8';

    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card }]}
        activeOpacity={0.8}
        onPress={() => setExpandedId(isExpanded ? null : item.id)}
        onLongPress={() => handleDelete(item)}
      >
        <View style={styles.cardTop}>
          <View style={styles.cardLeft}>
            <MaterialCommunityIcons name={getCondIcon(item.condition)} size={36} color={condColor} />
          </View>
          <View style={styles.cardCenter}>
            <View style={styles.cityRow}>
              <MaterialCommunityIcons name="map-marker" size={16} color="#4FC3F7" />
              <Text style={[styles.city, { color: colors.text }]}>{item.city || '---'}</Text>
            </View>
            <Text style={[styles.desc, { color: colors.textSecondary }]}>{item.description || item.condition || '---'}</Text>
            <Text style={[styles.date, { color: colors.textMuted }]}>{formatDate(item.timestamp)}</Text>
          </View>
          <View style={styles.cardRight}>
            <Text style={[styles.tempMain, { color: colors.text }]}>{convertTemp(item.temperature, units)}{tempLabel(units)}</Text>
            <MaterialCommunityIcons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color="rgba(255,255,255,0.5)" />
          </View>
        </View>

        {isExpanded && (
          <View style={[styles.cardExpand, { borderTopColor: colors.border }]}>
            <View style={styles.statsRow}>
              <Stat icon="thermometer" label="Temp" value={`${convertTemp(item.temperature, units)}${tempLabel(units)}`} color="#FF8A65" />
              <Stat icon="thermometer-lines" label="Sensacion" value={`${convertTemp(item.feelsLike, units)}${tempLabel(units)}`} color="#FFB74D" />
              <Stat icon="water-percent" label="Humedad" value={`${item.humidity ?? '--'}%`} color="#4FC3F7" />
              <Stat icon="weather-windy" label="Viento" value={`${convertWind(item.windSpeed, units)}${windLabel(units)}`} color="#81C784" />
            </View>
            <View style={styles.statsRow}>
              <Stat icon="weather-rainy" label="Lluvia" value={`${convertRain(item.rain, units)}${rainLabel(units)}`} color="#4DD0E1" />
              <Stat icon="gauge" label="Presion" value={item.pressure ? `${item.pressure} hPa` : '--'} color="#CE93D8" />
              <Stat icon="weather-sunny" label="UV" value={item.uvIndex ?? '--'} color="#FFD54F" />
              <Stat icon="weather-pouring" label="Prob lluvia" value={item.rainProbability != null ? `${item.rainProbability}%` : '--'} color="#80DEEA" />
            </View>
            {item.tipo && (
              <Text style={styles.tipoText}>Tipo: {item.tipo === 'tiempo_real' ? 'Tiempo real' : item.tipo === 'manual' ? 'Manual' : item.tipo}</Text>
            )}
            <TouchableOpacity style={styles.shareBtn} onPress={() => handleShare(item)}>
              <MaterialCommunityIcons name="share-variant" size={16} color="#4FC3F7" />
              <Text style={styles.shareText}>Compartir</Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const Stat = ({ icon, label, value, color }) => (
    <View style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={18} color={color} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
    </View>
  );

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </GradientBackground>
    );
  }

  if (!user) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <MaterialCommunityIcons name="account-lock" size={60} color="#fff" />
          <Text style={styles.emptyText}>Inicia sesión para ver tu historial</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.text }]}>Historial ({records.length})</Text>
          {records.length > 0 && (
            <TouchableOpacity style={styles.exportBtn} onPress={exportCSV}>
              <MaterialCommunityIcons name="file-delimited" size={18} color="#4FC3F7" />
              <Text style={styles.exportText}>CSV</Text>
            </TouchableOpacity>
          )}
        </View>

        {records.length === 0 ? (
          <View style={styles.center}>
            <MaterialCommunityIcons name="history" size={60} color="rgba(255,255,255,0.4)" />
            <Text style={styles.emptyText}>Aún no hay registros</Text>
          </View>
        ) : (
          <FlatList
            data={records}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#4FC3F7"
                colors={['#4FC3F7']}
              />
            }
          />
        )}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(79,195,247,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  exportText: {
    color: '#4FC3F7',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    marginTop: 16,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 18,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  cardLeft: {
    marginRight: 12,
  },
  cardCenter: {
    flex: 1,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  city: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  desc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'capitalize',
    marginBottom: 2,
  },
  date: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
  },
  cardRight: {
    alignItems: 'center',
    marginLeft: 8,
  },
  tempMain: {
    fontSize: 28,
    fontWeight: '300',
    color: '#fff',
  },
  cardExpand: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingTop: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  tipoText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 4,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 8,
    backgroundColor: 'rgba(79,195,247,0.1)',
    borderRadius: 10,
  },
  shareText: {
    color: '#4FC3F7',
    fontSize: 13,
    fontWeight: '600',
  },
});
