import { useState } from 'react'
import { auth } from './firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'
import './Login.css'

function Login({ onLogin, onGoToRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setError('')

    if (!email || !password) {
      setError('Completa todos los campos')
      return
    }

    try {
      setLoading(true)
      await signInWithEmailAndPassword(auth, email, password)
      onLogin()
    } catch (err) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        setError('Correo o contraseña incorrectos')
      } else if (err.code === 'auth/invalid-email') {
        setError('Correo invalido')
      } else {
        setError('Error al iniciar sesion')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Estacion Meteorologica</h1>
        <p className="auth-subtitle">Ingresa tus credenciales</p>

        <p className="auth-label">Correo</p>
        <input
          type="email"
          className="auth-input"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="correo@ejemplo.com"
        />

        <p className="auth-label">Contraseña</p>
        <input
          type="password"
          className="auth-input"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
        />

        {error && <p className="auth-error">{error}</p>}

        <button
          className="auth-button"
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Ingresando...' : 'Ingresar'}
        </button>

        <div className="auth-link">
          ¿No tienes cuenta? <a onClick={onGoToRegister}>Registrate</a>
        </div>
      </div>
    </div>
  )
}

export default Login
