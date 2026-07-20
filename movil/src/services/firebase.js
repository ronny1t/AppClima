import { initializeApp, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { FIREBASE_CONFIG } from '../utils/constants';

let app;
let auth;
let db;

try {
  app = initializeApp(FIREBASE_CONFIG);
} catch (e) {
  if (e.code === 'app/duplicate-app') {
    app = getApp();
  } else {
    console.warn('Firebase init failed', e);
  }
}

try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage),
  });
} catch (e) {
  if (e.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    console.warn('Firebase auth init failed', e);
  }
}

try {
  db = getFirestore(app);
} catch (e) {
  console.warn('Firebase firestore init failed', e);
}

export { auth, db };
export default app;
