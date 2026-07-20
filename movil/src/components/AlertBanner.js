import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function AlertBanner() {
  const [alerta, setAlerta] = useState(null);
  const [visible, setVisible] = useState(false);
  const { user } = useAuth();
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const ultimaId = useRef(null);

  useEffect(() => {
    if (!db || !user) return;
    const q = query(
      collection(db, 'alertas'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const data = change.doc.data();
          const id = change.doc.id;
          if (ultimaId.current === id || data.leido) return;
          ultimaId.current = id;
          setAlerta({ id, ...data });
          setVisible(true);
          Animated.sequence([
            Animated.spring(slideAnim, { toValue: 0, damping: 12, stiffness: 120, useNativeDriver: true }),
            Animated.delay(50000),
            Animated.timing(slideAnim, { toValue: -100, duration: 500, useNativeDriver: true }),
          ]).start(() => setVisible(false));
        }
      });
    });
    return unsub;
  }, [user]);

  if (!visible || !alerta) return null;

  return (
    <Animated.View style={[styles.banner, { transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.bannerContent}>
        <MaterialCommunityIcons
          name={alerta.tipo === 'alto' ? 'alert-circle' : 'alert'}
          size={22}
          color={alerta.tipo === 'alto' ? '#EF5350' : '#FFA726'}
        />
        <View style={styles.bannerText}>
          <Text style={styles.bannerTitle}>{alerta.city || 'Alerta'}</Text>
          <Text style={styles.bannerBody} numberOfLines={2}>{alerta.mensaje}</Text>
        </View>
        <TouchableOpacity onPress={() => setVisible(false)}>
          <MaterialCommunityIcons name="close" size={18} color="rgba(255,255,255,0.6)" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    backgroundColor: 'rgba(15,32,39,0.95)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  bannerBody: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
});
