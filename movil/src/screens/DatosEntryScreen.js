import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, addDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { verificarAlertas } from '../services/alertUtils';
import AnimatedButton from '../components/AnimatedButton';
import { Picker } from '@react-native-picker/picker';

export default function DatosEntryScreen() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    city: '',
    temperature: '',
    feelsLike: '',
    humidity: '',
    windSpeed: '',
    rain: '',
    pressure: '',
    uvIndex: '',
    rainProbability: '',
    condition: '',
    description: '',
    lat: '',
    lon: '',
  });

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    if (!form.city.trim()) {
      Alert.alert('Error', 'La ciudad es obligatoria');
      return;
    }
    if (!form.temperature.trim()) {
      Alert.alert('Error', 'La temperatura es obligatoria');
      return;
    }
    if (!user) {
      Alert.alert('Error', 'Debes iniciar sesion');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'records'), {
        userId: user.uid,
        city: form.city.trim(),
        temperature: parseFloat(form.temperature) || null,
        feelsLike: parseFloat(form.feelsLike) || null,
        humidity: parseInt(form.humidity) || null,
        windSpeed: parseFloat(form.windSpeed) || null,
        rain: parseFloat(form.rain) || 0,
        pressure: parseFloat(form.pressure) || null,
        uvIndex: parseFloat(form.uvIndex) || null,
        rainProbability: parseFloat(form.rainProbability) || null,
        condition: form.condition.trim() || null,
        description: form.description.trim() || null,
        lat: parseFloat(form.lat) || null,
        lon: parseFloat(form.lon) || null,
        tipo: 'manual',
        timestamp: serverTimestamp(),
      });
      await setDoc(doc(db, 'dispositivos', user.uid + '_movil'), {
        dispositivoId: user.uid + '_movil',
        nombre: 'App movil',
        tipo: 'movil',
        ciudad: form.city.trim(),
        usuario: user.email || user.uid,
        ultimaConexion: serverTimestamp(),
      });
      verificarAlertas({ userId: user.uid, city: form.city.trim(), temperature: parseFloat(form.temperature) || null, humidity: parseInt(form.humidity) || null, windSpeed: parseFloat(form.windSpeed) || null, pressure: parseFloat(form.pressure) || null, rain: parseFloat(form.rain) || null });
      Alert.alert('Guardado', 'Datos guardados correctamente');
      setForm({
        city: '', temperature: '', feelsLike: '', humidity: '',
        windSpeed: '', rain: '', pressure: '', uvIndex: '',
        rainProbability: '', condition: '', description: '',
        lat: '', lon: '',
      });
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GradientBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.headerSection}>
            <MaterialCommunityIcons name="pencil-plus" size={32} color="#4FC3F7" />
            <Text style={styles.title}>Ingreso De Datos</Text>
            <Text style={styles.subtitle}>Ingresa los datos del clima manualmente</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.formSectionTitle}>Ubicacion</Text>
            <Campo label="Ciudad *" icon="map-marker" value={form.city} onChangeText={v => update('city', v)} placeholder="Ej: Riobamba" />

            <Text style={styles.formSectionTitle}>Temperatura</Text>
            <Campo label="Temperatura °C *" icon="thermometer" value={form.temperature} onChangeText={v => update('temperature', v)} placeholder="Ej: 20" keyboardType="numeric" />
            <Campo label="Sensacion Termica °C" icon="thermometer-lines" value={form.feelsLike} onChangeText={v => update('feelsLike', v)} placeholder="Ej: 18" keyboardType="numeric" />

            <Text style={styles.formSectionTitle}>Humedad y Viento</Text>
            <Campo label="Humedad %" icon="water-percent" value={form.humidity} onChangeText={v => update('humidity', v)} placeholder="Ej: 75" keyboardType="numeric" />
            <Campo label="Viento km/h" icon="weather-windy" value={form.windSpeed} onChangeText={v => update('windSpeed', v)} placeholder="Ej: 10" keyboardType="numeric" />

            <Text style={styles.formSectionTitle}>Precipitacion y Presion</Text>
            <Campo label="Lluvia mm" icon="weather-rainy" value={form.rain} onChangeText={v => update('rain', v)} placeholder="Ej: 0.5" keyboardType="numeric" />
            <Campo label="Presion hPa" icon="gauge" value={form.pressure} onChangeText={v => update('pressure', v)} placeholder="Ej: 1013" keyboardType="numeric" />
            <Campo label="Indice UV" icon="weather-sunny" value={form.uvIndex} onChangeText={v => update('uvIndex', v)} placeholder="Ej: 5" keyboardType="numeric" />
            <Campo label="Prob. Lluvia %" icon="weather-pouring" value={form.rainProbability} onChangeText={v => update('rainProbability', v)} placeholder="Ej: 30" keyboardType="numeric" />

            <Text style={styles.formSectionTitle}>Estado del Cielo</Text>
            <View style={styles.campo}>
              <Text style={styles.campoLabel}>Condicion</Text>
              <View style={[styles.campoRow, { paddingVertical: 4 }]}>
                <MaterialCommunityIcons name="weather-cloudy" size={20} color="rgba(255,255,255,0.5)" style={styles.campoIcon} />
                <Picker
                  selectedValue={form.condition}
                  onValueChange={v => update('condition', v)}
                  style={{ flex: 1, color: '#fff' }}
                  dropdownIconColor="#fff"
                >
                  <Picker.Item label="Selecciona una condicion" value="" />
                  <Picker.Item label="Despejado" value="Clear" />
                  <Picker.Item label="Nublado" value="Clouds" />
                  <Picker.Item label="Lluvia" value="Rain" />
                  <Picker.Item label="Llovizna" value="Drizzle" />
                  <Picker.Item label="Tormenta" value="Thunderstorm" />
                  <Picker.Item label="Nieve" value="Snow" />
                  <Picker.Item label="Neblina" value="Mist" />
                  <Picker.Item label="Niebla" value="Fog" />
                  <Picker.Item label="Bruma" value="Haze" />
                  <Picker.Item label="Polvo" value="Dust" />
                  <Picker.Item label="Humo" value="Smoke" />
                  <Picker.Item label="Arena" value="Sand" />
                  <Picker.Item label="Ceniza" value="Ash" />
                  <Picker.Item label="Chubasco" value="Squall" />
                  <Picker.Item label="Tornado" value="Tornado" />
                </Picker>
              </View>
            </View>
            <Campo label="Descripcion" icon="text" value={form.description} onChangeText={v => update('description', v)} placeholder="Ej: cielo despejado" />

            <Text style={styles.formSectionTitle}>Coordenadas (opcional)</Text>
            <Campo label="Latitud" icon="crosshairs-gps" value={form.lat} onChangeText={v => update('lat', v)} placeholder="Ej: -0.22985" keyboardType="numeric" />
            <Campo label="Longitud" icon="crosshairs-gps" value={form.lon} onChangeText={v => update('lon', v)} placeholder="Ej: -78.52495" keyboardType="numeric" />
          </View>

          <AnimatedButton
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#eee8e8" />
              : <MaterialCommunityIcons name="content-save" size={22} color="#fff" />
            }
            <Text style={styles.saveText}>{saving ? 'Guardando...' : 'Guardar Datos'}</Text>
          </AnimatedButton>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

function Campo({ label, icon, value, onChangeText, placeholder, keyboardType }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.campoLabel}>{label}</Text>
      <View style={styles.campoRow}>
        <MaterialCommunityIcons name={icon} size={20} color="rgba(255,255,255,0.5)" style={styles.campoIcon} />
        <TextInput
          style={styles.campoInput}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="rgba(9, 9, 9, 0.3)"
          keyboardType={keyboardType || 'default'}
          autoCapitalize="none"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginTop: 8,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 4,
  },
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  formSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 16,
    marginBottom: 10,
  },
  campo: {
    marginBottom: 14,
  },
  campoLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    marginBottom: 6,
    fontWeight: '500',
  },
  campoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  campoIcon: {
    marginRight: 10,
  },
  campoInput: {
    flex: 1,
    padding: 14,
    fontSize: 15,
    color: '#fff',
  },
  saveBtn: {
    flexDirection: 'row',
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    padding: 18,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  saveText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});