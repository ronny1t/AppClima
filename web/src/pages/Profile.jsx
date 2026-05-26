import { useState } from 'react'
import { auth } from '../firebase'
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'

function Profile() {
  const user = auth.currentUser
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const handleChangePassword = async () => {
    setError(''); setMsg('')
    if (!currentPassword || !newPassword) {
      setError('Completa todos los campos')
      return
    }
    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres')
      return
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword)
      await reauthenticateWithCredential(user, credential)
      await updatePassword(user, newPassword)
      setMsg('Contraseña actualizada correctamente')
      setCurrentPassword(''); setNewPassword('')
    } catch (err) {
      if (err.code === 'auth/wrong-password') setError('La contraseña actual es incorrecta')
      else setError('Error al cambiar la contraseña')
    }
  }

  return (
    <div className="page-content">
      <div className="profile-section">
        <div className="profile-header-card">
          <div className="profile-avatar-large">
            {user?.email?.charAt(0).toUpperCase() || '?'}
          </div>
          <div className="profile-info">
            <h2>{user?.email || 'Usuario'}</h2>
            <p className="profile-email">{user?.email}</p>
            <p className="profile-joined">
              Miembro desde: {user?.metadata?.creationTime
                ? new Date(user.metadata.creationTime).toLocaleDateString('es-EC')
                : '---'}
            </p>
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3>Cambiar Contraseña</h3>
        <div className="form-grid profile-form">
          <div className="form-group">
            <label>Contraseña actual</label>
            <input className="form-input" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <div className="form-group">
            <label>Nueva contraseña</label>
            <input className="form-input" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimo 6 caracteres" />
          </div>
        </div>
        {error && <p className="form-error">{error}</p>}
        {msg && <p className="form-success">{msg}</p>}
        <button className="btn-primary" onClick={handleChangePassword}>Actualizar Contraseña</button>
      </div>

      <div className="profile-card">
        <h3>Preferencias</h3>
        <div className="pref-item">
          <div>
            <p className="pref-title">Modo oscuro</p>
            <p className="pref-desc">El modo oscuro esta siempre activo</p>
          </div>
          <span className="pref-badge">Activado</span>
        </div>
        <div className="pref-item">
          <div>
            <p className="pref-title">Notificaciones en tiempo real</p>
            <p className="pref-desc">Los datos se actualizan automaticamente desde Firebase</p>
          </div>
          <span className="pref-badge">Activado</span>
        </div>
      </div>
    </div>
  )
}

export default Profile
