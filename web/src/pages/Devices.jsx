import { useState, useEffect } from 'react'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../firebase'

function Devices({ registros }) {
  const [dispositivos, setDispositivos] = useState([])
  const [ahora, setAhora] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const q = query(collection(db, 'dispositivos'), orderBy('ultimaConexion', 'desc'))
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setDispositivos(data)
    })
    return () => unsub()
  }, [])

  const ciudades = [...new Set(registros.map(r => r.ciudad).filter(Boolean))]

  const isOnline = (d) => {
    if (!d.ultimaConexion) return false
    const ts = d.ultimaConexion.toMillis?.() || d.ultimaConexion
    return (ahora - ts) < 60000
  }

  const formatTime = (d) => {
    if (!d.ultimaConexion) return 'Desconocido'
    const ts = d.ultimaConexion.toMillis?.() || d.ultimaConexion
    return new Date(ts).toLocaleTimeString('es-EC')
  }

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Dispositivos Conectados ({dispositivos.length})</h3>
      </div>

      {dispositivos.length === 0 && (
        <div className="empty-state">
          <p>No se encontraron dispositivos conectados. Los dispositivos apareceran automaticamente cuando la app movil envie datos.</p>
        </div>
      )}

      <div className="devices-grid">
        {dispositivos.map(d => {
          const online = isOnline(d)
          return (
            <div key={d.id} className="device-card">
              <div className="device-header">
                <div className={`device-status ${online ? 'online' : 'offline'}`} />
                <div className="device-info">
                  <h4>{d.nombre || d.dispositivoId || 'Dispositivo'}</h4>
                  <p className="device-id">ID: {d.id?.slice(0, 12)}...</p>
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
                  <span className="detail-label">Ultima conexion</span>
                  <span className="detail-value">{formatTime(d)}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Usuario</span>
                  <span className="detail-value">{d.usuario || d.email || '---'}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Ubicacion</span>
                  <span className="detail-value">{d.ubicacion || d.ciudad || '---'}</span>
                </div>
              </div>
            </div>
          )
        })}

        {ciudades.map(ciudad => {
          const registrosCiudad = registros.filter(r => r.ciudad === ciudad)
          const ultimoRegistro = registrosCiudad[registrosCiudad.length - 1]
          return (
            <div key={ciudad} className="device-card">
              <div className="device-header">
                <div className="device-status online" />
                <div className="device-info">
                  <h4>App movil - {ciudad}</h4>
                  <p className="device-id">Registros: {registrosCiudad.length}</p>
                </div>
              </div>
              <div className="device-details">
                <div className="device-detail">
                  <span className="detail-label">Ultimo dato</span>
                  <span className="detail-value">{ultimoRegistro?.hora || '---'}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Ciudad</span>
                  <span className="detail-value">{ciudad}</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Temperatura</span>
                  <span className="detail-value">{ultimoRegistro?.temperatura ?? '--'}°C</span>
                </div>
                <div className="device-detail">
                  <span className="detail-label">Humedad</span>
                  <span className="detail-value">{ultimoRegistro?.humedad ?? '--'}%</span>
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
