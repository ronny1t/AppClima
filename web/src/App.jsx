import { useEffect, useState } from 'react'
import { auth, db, obtenerRolUsuario, crearUsuarioRol } from './firebase'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { ThemeProvider } from './context/ThemeContext'
import Login from './Login'
import Register from './Register'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import DashboardPage from './pages/Dashboard'
import AnalysisPage from './pages/Analysis'
import HistoryPage from './pages/History'
import AlertsPage from './pages/Alerts'
import DevicesPage from './pages/Devices'
import MapPage from './pages/Map'
import PredictionsPage from './pages/Predictions'
import AdminPage from './pages/AdminPanel'
import ProfilePage from './pages/Profile'
import ClusteringPage from './pages/Clustering'
import ComparePage from './pages/Compare'
import TutorialModal from './components/TutorialModal'
import './Dashboard.css'

const pageTitles = {
  dashboard: 'Dashboard',
  analysis: 'Analisis',
  clustering: 'Clustering',
  compare: 'Comparar',
  history: 'Historial',
  alerts: 'Alertas',
  devices: 'Dispositivos',
  map: 'Mapa',
  predictions: 'Predicciones',
  admin: 'Admin',
  profile: 'Perfil',
}

function App() {
  const [screen, setScreen] = useState('login')
  const [page, setPage] = useState('dashboard')
  const [registros, setRegistros] = useState([])
  const [loading, setLoading] = useState(true)
  const [rol, setRol] = useState('usuario')
  const [mostrarTutorial, setMostrarTutorial] = useState(false)

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async user => {
      setLoading(false)
      if (user) {
        let r = await obtenerRolUsuario(user.uid)
        if (!r) {
          await crearUsuarioRol(user.uid, user.email)
          r = await obtenerRolUsuario(user.uid)
        }
        setRol(r || 'usuario')
        setScreen('dashboard')
        const visto = localStorage.getItem('tutorial_visto')
        if (!visto) setMostrarTutorial(true)
      } else {
        setRol('usuario')
        setScreen('login')
      }
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    if (screen !== 'dashboard') return
    const q = query(collection(db, 'records'), orderBy('timestamp', 'asc'))
    const unsub = onSnapshot(q, (snapshot) => {
      const datos = snapshot.docs.map(doc => {
        const data = doc.data()

        let horaFormateada = ''
        let timestampMs = null
        if (data.timestamp) {
          if (data.timestamp.toDate) {
            const date = data.timestamp.toDate()
            timestampMs = date.getTime()
            horaFormateada = date.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          } else {
            timestampMs = data.timestamp
            horaFormateada = new Date(data.timestamp).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          }
        }

        return {
          id: doc.id,
          ...data,
          ciudad: data.city || data.ciudad || '',
          temperatura: data.temperature ?? data.temperatura,
          humedad: data.humidity ?? data.humedad,
          viento: data.windSpeed ?? data.viento,
          lluvia: data.rain ?? data.lluvia,
          sensacion_termica: data.feelsLike,
          presion_atmosferica: data.pressure,
          radiacion_uv: data.uvIndex,
          calidad_aire: data.airQuality,
          probabilidad_lluvia: data.rainProbability,
          condicion_climatica: data.condition,
          descripcion: data.description,
          hora: horaFormateada,
          timestampMs,
          latitud: data.lat ?? data.latitude ?? null,
          longitud: data.lon ?? data.longitude ?? null,
        }
      })
      setRegistros(datos)
    })
    return () => unsub()
  }, [screen])

  if (loading) return <div className="loading-screen">Cargando...</div>

  if (screen === 'login') return <Login onLogin={() => setScreen('dashboard')} onGoToRegister={() => setScreen('register')} />
  if (screen === 'register') return <Register onGoToLogin={() => setScreen('login')} />

  const ultimo = registros.length > 0 ? registros[registros.length - 1] : null

  const pages = rol === 'admin'
    ? ['dashboard', 'analysis', 'clustering', 'compare', 'history', 'alerts', 'devices', 'map', 'predictions', 'admin', 'profile']
    : ['dashboard', 'analysis', 'clustering', 'compare', 'history', 'alerts', 'devices', 'map', 'predictions', 'profile']

  return (
    <ThemeProvider>
    <div className="app-layout">
      <Sidebar currentPage={page} onNavigate={setPage} pages={pages} rol={rol} />
      <div className="main-area">
        <Header pageTitle={pageTitles[page]} ultimo={ultimo} rol={rol} />
        <div className="content-area">
          {page === 'dashboard' && <DashboardPage registros={registros} />}
          {page === 'analysis' && <AnalysisPage registros={registros} />}
          {page === 'history' && <HistoryPage registros={registros} />}
          {page === 'alerts' && <AlertsPage registros={registros} />}
          {page === 'devices' && <DevicesPage registros={registros} />}
          {page === 'map' && <MapPage registros={registros} />}
          {page === 'predictions' && <PredictionsPage registros={registros} />}
          {page === 'clustering' && <ClusteringPage registros={registros} />}
          {page === 'compare' && <ComparePage registros={registros} />}
          {page === 'admin' && <AdminPage registros={registros} />}
          {page === 'profile' && <ProfilePage />}
        </div>
      </div>
      {mostrarTutorial && <TutorialModal onClose={() => { setMostrarTutorial(false); localStorage.setItem('tutorial_visto', '1') }} />}
    </div>
    </ThemeProvider>
  )
}

export default App