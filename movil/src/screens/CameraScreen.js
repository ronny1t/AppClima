import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import GradientBackground from '../components/GradientBackground';
import WeatherCard from '../components/WeatherCard';
import { getWeatherByCoords } from '../services/weatherApi';
import { db, storage } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function CameraScreen({ route }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  const fetchWeather = async () => {
    setLoadingWeather(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      const data = await getWeatherByCoords(loc.coords.latitude, loc.coords.longitude);
      setWeather(data);
    } catch (e) {
      console.warn('Weather fetch failed:', e.message);
    } finally {
      setLoadingWeather(false);
    }
  };

  useEffect(() => {
    fetchWeather();
  }, []);

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    const pic = await cameraRef.current.takePictureAsync({ quality: 0.7 });
    setPhoto(pic);
  };

  const retake = () => {
    setPhoto(null);
  };

  const handleSave = async () => {
    if (!photo || !weather) return;
    if (!db || !storage) {
      Alert.alert('Error', 'Firebase no está configurado');
      return;
    }
    if (!user) {
      Alert.alert('Error', 'Debes iniciar sesión');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(photo.uri);
      const blob = await response.blob();
      const filename = `skies/${user.uid}_${Date.now()}.jpg`;
      const storageRef = ref(storage, filename);
      await uploadBytes(storageRef, blob);
      const photoURL = await getDownloadURL(storageRef);

      await addDoc(collection(db, 'records'), {
        userId: user.uid,
        city: weather.city,
        temperature: weather.temp,
        humidity: weather.humidity,
        windSpeed: weather.windSpeed,
        condition: weather.condition,
        description: weather.description,
        photoURL,
        timestamp: serverTimestamp(),
      });

      Alert.alert('Guardado', 'Foto y clima guardados correctamente');
      setPhoto(null);
      fetchWeather();
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  if (!permission) return <View style={styles.center}><ActivityIndicator size="large" color="#fff" /></View>;
  if (!permission.granted) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <MaterialCommunityIcons name="camera-off" size={60} color="#fff" />
          <Text style={styles.permissionText}>Permiso de cámara requerido</Text>
          <TouchableOpacity style={styles.permitBtn} onPress={requestPermission}>
            <Text style={styles.permitText}>Conceder Permiso</Text>
          </TouchableOpacity>
        </View>
      </GradientBackground>
    );
  }

  if (photo) {
    return (
      <GradientBackground temp={weather?.temp} condition={weather?.condition}>
        <View style={styles.container}>
          <Text style={styles.title}>Vista Previa</Text>
          <Image source={{ uri: photo.uri }} style={styles.preview} />

          {loadingWeather ? (
            <ActivityIndicator size="large" color="#fff" style={{ marginVertical: 20 }} />
          ) : weather ? (
            <WeatherCard weather={weather} />
          ) : (
            <Text style={styles.noWeather}>No se pudo obtener el clima</Text>
          )}

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.retakeBtn} onPress={retake}>
              <MaterialCommunityIcons name="refresh" size={22} color="#fff" />
              <Text style={styles.btnText}>Repetir</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving || !weather}
            >
              <MaterialCommunityIcons name="check" size={22} color="#fff" />
              <Text style={styles.btnText}>{saving ? 'Guardando...' : 'Guardar'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </GradientBackground>
    );
  }

  return (
    <View style={styles.cameraContainer}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        <View style={styles.cameraOverlay}>
          <Text style={styles.cameraHint}>Toma una foto del cielo</Text>
          <TouchableOpacity style={styles.captureBtn} onPress={takePhoto}>
            <View style={styles.captureInner} />
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f2027',
    paddingHorizontal: 24,
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  permitBtn: {
    marginTop: 20,
    backgroundColor: '#4FC3F7',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permitText: {
    color: '#fff',
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 50,
  },
  cameraHint: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 30,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  captureBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 5,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  preview: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: 16,
  },
  noWeather: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
    marginBottom: 30,
  },
  retakeBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#66BB6A',
    borderRadius: 14,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
