import { useState } from 'react'
import { auth, crearUsuarioRol } from './firebase'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import './Register.css'

function Register({ onGoToLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async () => {
    setError('')

    if (!email || !password || !confirmPassword) {
      setError('Completa todos los campos')
      return
    }

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden')
      return
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    try {
      setLoading(true)
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await crearUsuarioRol(cred.user.uid, email)
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Este correo ya esta registrado')
      } else if (err.code === 'auth/invalid-email') {
        setError('Correo invalido')
      } else {
        setError('Error al crear la cuenta')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Crear Cuenta</h1>
        <p className="auth-subtitle">Registrate para acceder al dashboard</p>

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
          placeholder="Minimo 6 caracteres"
        />

        <p className="auth-label">Confirmar Contraseña</p>
        <input
          type="password"
          className="auth-input"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Repite tu contraseña"
        />

        {error && <p className="auth-error">{error}</p>}

        <button
          className="auth-button"
          onClick={handleRegister}
          disabled={loading}
        >
          {loading ? 'Creando cuenta...' : 'Registrarse'}
        </button>

        <div className="auth-link">
          ¿Ya tienes cuenta? <a onClick={onGoToLogin}>Inicia sesión</a>
        </div>
      </div>
    </div>
  )
}

export default Register
