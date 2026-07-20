import { useState, useEffect } from 'react'
import { db } from '../firebase'
import { collection, getDocs } from 'firebase/firestore'

function Devices({ registros }) {
  const [ahora, setAhora] = useState(() => Date.now())
  const [usuarios, setUsuarios] = useState([])

  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    getDocs(collection(db, 'users')).then(snap => {
      setUsuarios(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    }).catch(() => {})
  }, [])

  const registrosUsuario = (uid) => registros.filter(r => r.userId === uid)
  const ultimoRegistro = (uid) => {
    const items = registrosUsuario(uid)
    return items.length > 0 ? items[items.length - 1] : null
  }
  const isOnline = (uid) => {
    const ultimo = ultimoRegistro(uid)
    if (!ultimo?.timestampMs) return false
    return (ahora - ultimo.timestampMs) < 60000
  }

  const uids = [...new Set(registros.map(r => r.userId).filter(Boolean))]

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Dispositivos Conectados ({uids.length})</h3>
      </div>

      <div className="devices-grid">
        {uids.length === 0 && (
          <div className="empty-state">
            <p>No hay registros de dispositivos. Guarda datos desde la app movil.</p>
          </div>
        )}

        {uids.map(uid => {
          const ultimo = ultimoRegistro(uid)
          const online = isOnline(uid)
          const usuario = usuarios.find(u => u.id === uid)
          const email = usuario?.email || uid.slice(0, 12) + '...'
          const ciudad = ultimo?.ciudad || 'Desconocido'

          return (
            <div key={uid} className="device-card">
              <div className="device-header">
                <div className={`device-status ${online ? 'online' : 'offline'}`} />
                <div className="device-info">
                  <h4>App movil - {ciudad}</h4>
                  <p className="device-id">Usuario: {email}</p>
                </div>
              </div>
              <div className="device-details">
                <div className="device-detail">
                  <span className="detail-label">Estado</span>
                  <span className={`detail-value ${online ? 'text-green' : 'text-muted'}`}>
                    {online ? 'En linea' : 'Desconectado'}
                  </span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Ultimo dato</span>
                  <span className="detail-value">{ultimo?.hora || '---'}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Ciudad</span>
                  <span className="detail-value">{ciudad}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Temperatura</span>
                  <span className="detail-value">{ultimo?.temperatura ?? '--'}°C</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Humedad</span>
                  <span className="detail-value">{ultimo?.humedad ?? '--'}%</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Registros</span>
                  <span className="detail-value">{registrosUsuario(uid).length}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Devices
