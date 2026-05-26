import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, Image, StyleSheet, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function HistoryScreen() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!db || !user) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, 'records'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setRecords(list);
      setLoading(false);
    }, () => {
      setLoading(false);
    });
    return unsub;
  }, [user]);

  const formatDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      {item.photoURL ? (
        <Image source={{ uri: item.photoURL }} style={styles.photo} />
      ) : (
        <View style={styles.photoPlaceholder}>
          <MaterialCommunityIcons name="image-off" size={32} color="rgba(255,255,255,0.4)" />
        </View>
      )}
      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons name="map-marker" size={16} color="#4FC3F7" />
          <Text style={styles.city}>{item.city}</Text>
        </View>
        <View style={styles.cardStats}>
          <View style={styles.stat}>
            <MaterialCommunityIcons name="thermometer" size={14} color="#FF8A65" />
            <Text style={styles.statText}>{item.temperature}°C</Text>
          </View>
          <View style={styles.stat}>
            <MaterialCommunityIcons name="water-percent" size={14} color="#4FC3F7" />
            <Text style={styles.statText}>{item.humidity}%</Text>
          </View>
          <View style={styles.stat}>
            <MaterialCommunityIcons name="weather-windy" size={14} color="#81C784" />
            <Text style={styles.statText}>{item.windSpeed} m/s</Text>
          </View>
        </View>
        <Text style={styles.date}>{formatDate(item.timestamp)}</Text>
      </View>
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
        <Text style={styles.title}>Historial</Text>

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
            contentContainerStyle={{ paddingBottom: 30 }}
            showsVerticalScrollIndicator={false}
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 20,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    marginTop: 16,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    marginBottom: 14,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  photoPlaceholder: {
    width: '100%',
    height: 100,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  city: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  cardStats: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 8,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    fontWeight: '500',
  },
  date: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
  },
});
