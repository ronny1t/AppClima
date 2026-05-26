import { auth } from '../firebase'
import { signOut } from 'firebase/auth'

const sections = [
  { id: 'dashboard', label: 'Dashboard', icon: '◉' },
  { id: 'analysis', label: 'Analisis', icon: '◈' },
  { id: 'history', label: 'Historial', icon: '☰' },
  { id: 'alerts', label: 'Alertas', icon: '⚡' },
  { id: 'devices', label: 'Dispositivos', icon: '⌂' },
  { id: 'map', label: 'Mapa', icon: '🗺' },
  { id: 'predictions', label: 'Predicciones', icon: '🔮' },
  { id: 'admin', label: 'Admin', icon: '⚙' },
  { id: 'profile', label: 'Perfil', icon: '◎' },
]

function Sidebar({ currentPage, onNavigate, pages }) {
  const visibles = sections.filter(s => pages.includes(s.id))

  return (
    <div className="sidebar">
      <div className="sidebar-brand" onClick={() => onNavigate('dashboard')}>
        <div className="sidebar-logo">⛅</div>
        <div className="sidebar-brand-text">
          <h3>Estacion</h3>
          <p>Meteorologica</p>
        </div>
      </div>
      <nav className="sidebar-nav">
        {visibles.map(s => (
          <button
            key={s.id}
            className={`sidebar-item ${currentPage === s.id ? 'active' : ''}`}
            onClick={() => onNavigate(s.id)}
          >
            <span className="sidebar-item-icon">{s.icon}</span>
            <span>{s.label}</span>
            {s.id === 'admin' && <span className="sidebar-badge">Admin</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="sidebar-item" onClick={() => signOut(auth)}>
          <span className="sidebar-item-icon">←</span>
          <span>Cerrar sesion</span>
        </button>
      </div>
    </div>
  )
}

export default Sidebar
