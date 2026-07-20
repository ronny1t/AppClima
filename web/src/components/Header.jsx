import { useState, useRef, useEffect } from 'react'
import { auth } from '../firebase'
import { useTheme } from '../context/ThemeContext'

function Header({ pageTitle, ultimo, rol }) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const ref = useRef(null)
  const user = auth.currentUser
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setDropdownOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const inicial = user?.email?.charAt(0).toUpperCase() || '?'

  return (
    <div className="header">
      <div className="header-left">
        <h2 className="header-title">{pageTitle}</h2>
      </div>
      <div className="header-right">
        <div className="live-indicator">
          <span className="live-dot" />
          <span className="live-text">En vivo</span>
          {ultimo?.hora && <span className="live-hora">Ultimo dato: {ultimo.hora}</span>}
        </div>
        <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}>
          {theme === 'dark' ? '\u2600\uFE0F' : '\uD83C\uDF19'}
        </button>
        <div className="profile-dropdown" ref={ref}>
          <button className="profile-avatar" onClick={() => setDropdownOpen(!dropdownOpen)}>
            {inicial}
          </button>
          {dropdownOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">
                <span className="dropdown-inicial">{inicial}</span>
                <div>
                  <p className="dropdown-email">{user?.email}</p>
                  <p className="dropdown-rol">{rol === 'admin' ? 'Administrador' : 'Usuario'}</p>
                </div>
              </div>
              <div className="dropdown-divider" />
              <button className="dropdown-item" onClick={() => { setDropdownOpen(false); document.querySelector('[data-page="profile"]')?.click() }}>
                Perfil
              </button>
              <button className="dropdown-item" onClick={() => { setDropdownOpen(false); document.querySelector('[data-page="alerts"]')?.click() }}>
                Alertas
              </button>
              <div className="dropdown-divider" />
              <button className="dropdown-item dropdown-danger" onClick={() => auth.signOut()}>
                Cerrar sesion
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Header
