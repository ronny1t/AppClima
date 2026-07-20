import { auth } from '../firebase'
import { signOut } from 'firebase/auth'

const sections = [
  { id: 'dashboard',   label: 'Dashboard',     icon: '\u2302' },
  { id: 'analysis',    label: 'Analisis',      icon: '\u25C8' },
  { id: 'clustering',  label: 'Clustering',    icon: '\u25C6' },
  { id: 'compare',     label: 'Comparar',      icon: '\u21C4' },
  { id: 'history',     label: 'Historial',     icon: '\u2630' },
  { id: 'alerts',      label: 'Alertas',       icon: '\u26A1' },
  { id: 'devices',     label: 'Dispositivos',  icon: '\u2301' },
  { id: 'map',         label: 'Mapa',          icon: '\u2299' },
  { id: 'predictions', label: 'Predicciones',  icon: '\u25CE' },
  { id: 'admin',       label: 'Admin',         icon: '\u2699' },
  { id: 'profile',     label: 'Perfil',        icon: '\u25CB' },
]

function Sidebar({ currentPage, onNavigate, pages }) {
  const visibles = sections.filter(s => pages.includes(s.id))

  return (
    <div className="sidebar">
      <div className="sidebar-brand" onClick={() => onNavigate('dashboard')}>
        <div className="sidebar-logo">{'\u26C5'}</div>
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
          <span className="sidebar-item-icon">{'\u2190'}</span>
          <span>Cerrar sesion</span>
        </button>
      </div>
    </div>
  )
}

export default Sidebar
