import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import GradientBackground from '../components/GradientBackground';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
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
        photoURL: '',
        tipo: 'manual',
        timestamp: serverTimestamp(),
      });
      Alert.alert('Guardado', 'Datos guardados correctamente');
      setForm({
        city: '', temperature: '', feelsLike: '', humidity: '',
        windSpeed: '', rain: '', pressure: '', uvIndex: '',
        rainProbability: '', condition: '', description: '',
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
          <Text style={styles.title}>Ingreso De Datos</Text>
          <Text style={styles.subtitle}>Ingresa los datos del clima </Text>

          <Campo label="Ciudad *" icon="map-marker" value={form.city} onChangeText={v => update('city', v)} placeholder="Ej: Riobamba" />
          <Campo label="Temperatura °C *" icon="thermometer" value={form.temperature} onChangeText={v => update('temperature', v)} placeholder="Ej: 20" keyboardType="numeric" />
          <Campo label="Sensacion Termica °C" icon="thermometer-lines" value={form.feelsLike} onChangeText={v => update('feelsLike', v)} placeholder="Ej: 18" keyboardType="numeric" />
          <Campo label="Humedad %" icon="water-percent" value={form.humidity} onChangeText={v => update('humidity', v)} placeholder="Ej: 75" keyboardType="numeric" />
          <Campo label="Viento km/h" icon="weather-windy" value={form.windSpeed} onChangeText={v => update('windSpeed', v)} placeholder="Ej: 10" keyboardType="numeric" />
          <Campo label="Lluvia mm" icon="weather-rainy" value={form.rain} onChangeText={v => update('rain', v)} placeholder="Ej: 0.5" keyboardType="numeric" />
          <Campo label="Presion hPa" icon="gauge" value={form.pressure} onChangeText={v => update('pressure', v)} placeholder="Ej: 1013" keyboardType="numeric" />
          <Campo label="Indice UV" icon="weather-sunny" value={form.uvIndex} onChangeText={v => update('uvIndex', v)} placeholder="Ej: 5" keyboardType="numeric" />
          <Campo label="Prob. Lluvia %" icon="weather-pouring" value={form.rainProbability} onChangeText={v => update('rainProbability', v)} placeholder="Ej: 30" keyboardType="numeric" />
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

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator color="#eee8e8" />
              : <MaterialCommunityIcons name="content-save" size={22} color="#fff" />
            }
            <Text style={styles.saveText}>{saving ? 'Guardando...' : 'Guardar Datos'}</Text>
          </TouchableOpacity>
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
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 24,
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
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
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
    backgroundColor: '#0c39db',
    borderRadius: 14,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  saveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  
});