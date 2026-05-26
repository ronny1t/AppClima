import { initializeApp } from 'firebase/app'
import { getFirestore, doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore'
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth'

const firebaseConfig = {
  apiKey: "AIzaSyDp-luePiPHEn3M5I-U9AJba9wPtIF5KPY",
  authDomain: "proyecto-clima-c3d3b.firebaseapp.com",
  projectId: "proyecto-clima-c3d3b",
  storageBucket: "proyecto-clima-c3d3b.firebasestorage.app",
  messagingSenderId: "559910244100",
  appId: "1:559910244100:web:e0ac37f42e57946d674a51"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)

setPersistence(auth, browserLocalPersistence)

export async function crearUsuarioRol(uid, email) {
  const snap = await getDocs(collection(db, 'users'))
  const esAdmin = snap.size === 0
  await setDoc(doc(db, 'users', uid), {
    email,
    rol: esAdmin ? 'admin' : 'usuario',
    activo: true,
    creado: Date.now(),
  })
  return esAdmin ? 'admin' : 'usuario'
}

export async function obtenerRolUsuario(uid) {
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    if (snap.exists()) return snap.data().rol || 'usuario'
    return null
  } catch {
    return null
  }
}
