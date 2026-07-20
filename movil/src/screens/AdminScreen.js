import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, getDocs, doc, updateDoc, onSnapshot } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function AdminScreen() {
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [dispositivos, setDispositivos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('usuarios');

  useEffect(() => {
    if (!db) return;
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setUsuarios(list);
      setLoading(false);
    });
    const unsubDevices = onSnapshot(collection(db, 'dispositivos'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDispositivos(list);
    });
    return () => { unsubUsers(); unsubDevices(); };
  }, []);

  const toggleActivo = async (uid, activo) => {
    try {
      await updateDoc(doc(db, 'users', uid), { activo: !activo });
    } catch {
      Alert.alert('Error', 'No se pudo actualizar');
    }
  };

  const isOnline = (ultima) => {
    if (!ultima?.toDate) return false;
    return Date.now() - ultima.toDate().getTime() < 60000;
  };

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={styles.container}>
        <Text style={styles.title}>Admin</Text>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, tab === 'usuarios' && styles.tabActive]}
            onPress={() => setTab('usuarios')}
          >
            <Text style={[styles.tabText, tab === 'usuarios' && styles.tabTextActive]}>
              Usuarios ({usuarios.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'dispositivos' && styles.tabActive]}
            onPress={() => setTab('dispositivos')}
          >
            <Text style={[styles.tabText, tab === 'dispositivos' && styles.tabTextActive]}>
              Dispositivos ({dispositivos.length})
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'usuarios' && (
          <FlatList
            data={usuarios}
            keyExtractor={u => u.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <MaterialCommunityIcons
                    name={item.rol === 'admin' ? 'shield-account' : 'account'}
                    size={32}
                    color={item.rol === 'admin' ? '#FFD700' : '#4FC3F7'}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.cardTitle}>{item.email || '---'}</Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.badge, item.rol === 'admin' && styles.badgeAdmin]}>
                        <Text style={styles.badgeText}>{item.rol}</Text>
                      </View>
                      <View style={[styles.badge, item.activo ? styles.badgeOnline : styles.badgeOffline]}>
                        <Text style={styles.badgeText}>{item.activo ? 'activo' : 'inactivo'}</Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => toggleActivo(item.id, item.activo)}>
                    <MaterialCommunityIcons
                      name={item.activo ? 'toggle-switch' : 'toggle-switch-off-outline'}
                      size={32}
                      color={item.activo ? '#66BB6A' : '#888'}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          />
        )}

        {tab === 'dispositivos' && (
          <FlatList
            data={dispositivos}
            keyExtractor={d => d.id}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <MaterialCommunityIcons
                    name={isOnline(item.ultimaConexion) ? 'lan-connect' : 'lan-disconnect'}
                    size={24}
                    color={isOnline(item.ultimaConexion) ? '#66BB6A' : '#EF5350'}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.cardTitle}>{item.nombre || item.dispositivoId}</Text>
                    <Text style={styles.cardSub}>{item.ciudad || '---'} · {item.usuario || '---'}</Text>
                  </View>
                  <View style={[styles.badge, isOnline(item.ultimaConexion) ? styles.badgeOnline : styles.badgeOffline]}>
                    <Text style={styles.badgeText}>{isOnline(item.ultimaConexion) ? 'En línea' : 'Offline'}</Text>
                  </View>
                </View>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 16 },
  tabRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 4, marginBottom: 16 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  tabText: { color: 'rgba(255,255,255,0.6)', fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  card: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#fff' },
  cardSub: { fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.15)' },
  badgeAdmin: { backgroundColor: 'rgba(255,215,0,0.2)' },
  badgeOnline: { backgroundColor: 'rgba(102,187,106,0.2)' },
  badgeOffline: { backgroundColor: 'rgba(239,83,80,0.2)' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
});
