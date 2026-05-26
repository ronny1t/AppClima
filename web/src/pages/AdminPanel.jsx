import { useState, useEffect } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, collection, onSnapshot, query, orderBy, deleteDoc, updateDoc } from 'firebase/firestore'
import { useMemo } from 'react'

function AdminPanel({ registros }) {
  const [usuarios, setUsuarios] = useState([])
  const [dispositivos, setDispositivos] = useState([])
  const [ahora, setAhora] = useState(() => Date.now())
  const [rolAdmin, setRolAdmin] = useState(false)
  const [verificando, setVerificando] = useState(true)

  useEffect(() => {
    const checkRole = async () => {
      const user = auth.currentUser
      if (!user) { setVerificando(false); return }
      const ref = doc(db, 'users', user.uid)
      const snap = await getDoc(ref)
      setRolAdmin(snap.exists() && snap.data().rol === 'admin')
      setVerificando(false)
    }
    const unsub = auth.onAuthStateChanged(() => checkRole())
    return () => unsub()
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'users'), orderBy('creado', 'desc')), snap => {
      setUsuarios(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'dispositivos'), orderBy('ultimaConexion', 'desc')), snap => {
      setDispositivos(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
    return () => unsub()
  }, [])

  const handleDesactivarUsuario = async (uid, activo) => {
    await updateDoc(doc(db, 'users', uid), { activo: !activo })
  }

  const handleEliminarDispositivo = async (id) => {
    await deleteDoc(doc(db, 'dispositivos', id))
  }

  const totalDispositivosOnline = dispositivos.filter(d => {
    if (!d.ultimaConexion) return false
    const ts = d.ultimaConexion.toMillis?.() || d.ultimaConexion
    return (ahora - ts) < 60000
  }).length

  const actividadReciente = useMemo(() => {
    const items = []
    registros.slice(-10).forEach(r => {
      items.push({
        tipo: 'registro',
        texto: `Nuevo dato desde ${r.ciudad || 'desconocido'}`,
        hora: r.hora,
      })
    })
    dispositivos.forEach(d => {
      if (d.ultimaConexion) {
        const ts = d.ultimaConexion.toMillis?.() || d.ultimaConexion
        if ((ahora - ts) < 120000) {
          items.push({
            tipo: 'dispositivo',
            texto: `${d.nombre || 'Dispositivo'} conectado`,
            hora: new Date(ts).toLocaleTimeString('es-EC'),
          })
        }
      }
    })
    return items.sort((a, b) => (b.hora || '').localeCompare(a.hora || '')).slice(0, 10)
  }, [registros, dispositivos, ahora])

  if (verificando) return <div className="page-content"><div className="empty-state"><p>Verificando permisos...</p></div></div>
  if (!rolAdmin) return <div className="page-content"><div className="empty-state"><p>Acceso denegado. Se requieren permisos de administrador.</p></div></div>

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Panel de Administracion</h3>
        <span className="admin-badge">Admin</span>
      </div>

      <div className="stats-dia" style={{ marginBottom: 20 }}>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Total usuarios</span>
          <span className="stats-dia-valor">{usuarios.length}</span>
        </div>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Dispositivos</span>
          <span className="stats-dia-valor">{dispositivos.length}</span>
        </div>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Registros totales</span>
          <span className="stats-dia-valor">{registros.length}</span>
        </div>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Dispositivos online</span>
          <span className="stats-dia-valor">{totalDispositivosOnline}</span>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-section">
          <h4>Usuarios ({usuarios.length})</h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map(u => (
                  <tr key={u.id}>
                    <td>{u.email || u.id}</td>
                    <td><span className={`role-badge ${u.rol}`}>{u.rol || 'usuario'}</span></td>
                    <td>{u.activo !== false ? 'Activo' : 'Inactivo'}</td>
                    <td>{u.creado ? new Date(u.creado).toLocaleDateString('es-EC') : '---'}</td>
                    <td>
                      <button className="btn-small btn-warning" onClick={() => handleDesactivarUsuario(u.id, u.activo)}>
                        {u.activo !== false ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-section">
          <h4>Dispositivos ({dispositivos.length})</h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Ciudad</th>
                  <th>Estado</th>
                  <th>Ultima conexion</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {dispositivos.map(d => {
                  const online = d.ultimaConexion
                    ? (ahora - (d.ultimaConexion.toMillis?.() || d.ultimaConexion)) < 60000
                    : false
                  return (
                    <tr key={d.id}>
                      <td>{d.nombre || d.dispositivoId || '---'}</td>
                      <td>{d.ciudad || d.ubicacion || '---'}</td>
                      <td><span className={online ? 'text-green' : 'text-muted'}>{online ? 'Online' : 'Offline'}</span></td>
                      <td>{d.ultimaConexion ? new Date(d.ultimaConexion.toMillis?.() || d.ultimaConexion).toLocaleTimeString('es-EC') : '---'}</td>
                      <td><button className="btn-small btn-danger" onClick={() => handleEliminarDispositivo(d.id)}>Eliminar</button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="admin-section" style={{ marginTop: 20 }}>
        <h4>Actividad Reciente</h4>
        <div className="activity-list">
          {actividadReciente.map((item, i) => (
            <div key={i} className={`activity-item activity-${item.tipo}`}>
              <span className="activity-dot" />
              <span className="activity-text">{item.texto}</span>
              <span className="activity-time">{item.hora}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AdminPanel
