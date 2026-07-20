import { useState, useEffect, useRef } from 'react'
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { playAlertSound } from '../utils/sound'

const STORAGE_KEY = 'meteo_alertas'

function cargarAlertas() {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

function Alerts({ registros }) {
  const [alertas, setAlertas] = useState(cargarAlertas)
  const [alertasDinamicas, setAlertasDinamicas] = useState([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [nuevaAlerta, setNuevaAlerta] = useState({
    variable: 'temperatura',
    condicion: 'mayor',
    valor: '',
    titulo: '',
  })

  const ultimoSonido = useRef(null)

  useEffect(() => {
    const q = query(collection(db, 'alertas'), orderBy('timestamp', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      if (list.length > 0 && list[0].id !== ultimoSonido.current) {
        ultimoSonido.current = list[0].id
        playAlertSound()
      }
      setAlertasDinamicas(list)
    })
    return unsub
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(alertas))
  }, [alertas])

  useEffect(() => {
    alertas.forEach(alerta => {
      if (!alerta.activa) return
      const ultimo = registros[registros.length - 1]
      if (!ultimo) return
      const valorActual = ultimo[alerta.variable]
      if (valorActual === undefined) return
      let disparado = false
      const umbral = parseFloat(alerta.valor)
      if (alerta.condicion === 'mayor' && valorActual > umbral) disparado = true
      if (alerta.condicion === 'menor' && valorActual < umbral) disparado = true
      if (alerta.condicion === 'igual' && valorActual === umbral) disparado = true
      if (disparado && !alerta.ultimoDisparo) {
        setAlertas(prev => prev.map(a =>
          a.id === alerta.id ? { ...a, ultimoDisparo: Date.now(), ultimoValor: valorActual, ultimaHora: ultimo.hora, enviadoFirestore: true } : a
        ))
        addDoc(collection(db, 'alertas'), {
          city: alerta.titulo || 'Alerta Manual',
          mensaje: `Se disparo alerta manual: ${alerta.variable} ${alerta.condicion} ${alerta.valor} (actual: ${valorActual})`,
          tipo: alerta.condicion === 'mayor' ? 'alto' : 'bajo',
          timestamp: serverTimestamp(),
          userId: 'manual',
          leido: false,
        }).catch(() => {})
      }
    })
  }, [registros, alertas])

  const agregarAlerta = () => {
    if (!nuevaAlerta.valor) return
    setAlertas(prev => [...prev, {
      id: Date.now(),
      ...nuevaAlerta,
      activa: true,
      ultimoDisparo: null,
      ultimoValor: null,
      ultimaHora: null,
      creada: new Date().toLocaleDateString('es-EC'),
    }])
    setNuevaAlerta({ variable: 'temperatura', condicion: 'mayor', valor: '', titulo: '' })
    setMostrarForm(false)
  }

  const toggleAlerta = (id) => {
    setAlertas(prev => prev.map(a => a.id === id ? { ...a, activa: !a.activa } : a))
  }

  const eliminarAlerta = (id) => {
    setAlertas(prev => prev.filter(a => a.id !== id))
  }

  const variables = [
    { id: 'temperatura', label: 'Temperatura', unit: '°C' },
    { id: 'humedad', label: 'Humedad', unit: '%' },
    { id: 'viento', label: 'Viento', unit: 'km/h' },
    { id: 'lluvia', label: 'Lluvia', unit: 'mm' },
    { id: 'sensacion_termica', label: 'Sensacion Termica', unit: '°C' },
    { id: 'presion_atmosferica', label: 'Presion Atmosferica', unit: 'hPa' },
    { id: 'radiacion_uv', label: 'Radiacion UV', unit: '' },
    { id: 'calidad_aire', label: 'Calidad del Aire', unit: '' },
    { id: 'probabilidad_lluvia', label: 'Prob. Lluvia', unit: '%' },
  ]

  const varActual = variables.find(v => v.id === nuevaAlerta.variable)

  const formatDate = (ts) => {
    if (!ts) return '---'
    const d = ts.toDate ? ts.toDate() : new Date(ts)
    return d.toLocaleString('es-EC')
  }

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Alertas ({alertas.length + alertasDinamicas.length})</h3>
        <button className="btn-primary" onClick={() => setMostrarForm(true)}>+ Nueva Alerta</button>
      </div>

      {mostrarForm && (
        <div className="alerta-form">
          <div className="form-grid">
            <div className="form-group">
              <label>Titulo</label>
              <input className="form-input" value={nuevaAlerta.titulo} onChange={e => setNuevaAlerta(prev => ({ ...prev, titulo: e.target.value }))} placeholder="Ej: Temperatura alta" />
            </div>
            <div className="form-group">
              <label>Variable</label>
              <select className="form-input" value={nuevaAlerta.variable} onChange={e => setNuevaAlerta(prev => ({ ...prev, variable: e.target.value }))}>
                {variables.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Condicion</label>
              <select className="form-input" value={nuevaAlerta.condicion} onChange={e => setNuevaAlerta(prev => ({ ...prev, condicion: e.target.value }))}>
                <option value="mayor">Mayor que</option>
                <option value="menor">Menor que</option>
                <option value="igual">Igual a</option>
              </select>
            </div>
            <div className="form-group">
              <label>Valor {varActual?.unit}</label>
              <input className="form-input" type="number" value={nuevaAlerta.valor} onChange={e => setNuevaAlerta(prev => ({ ...prev, valor: e.target.value }))} placeholder="0" />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn-secondary" onClick={() => setMostrarForm(false)}>Cancelar</button>
            <button className="btn-primary" onClick={agregarAlerta}>Guardar Alerta</button>
          </div>
        </div>
      )}

      {alertasDinamicas.length > 0 && (
        <>
          <h4 style={{ color: '#94a3b8', margin: '20 0 12 0', fontWeight: 600 }}>Alertas Dinamicas (desde app movil)</h4>
          <div className="alertas-grid" style={{ marginBottom: 24 }}>
            {alertasDinamicas.slice(0, 20).map(a => (
              <div key={a.id} className="alerta-card alerta-disparada">
                <div className="alerta-header">
                  <div className="alerta-info">
                    <h4>{a.city || 'Alerta'}</h4>
                    <p className="alerta-desc">{a.mensaje}</p>
                  </div>
                  <span className={`alerta-tipo ${a.tipo === 'alto' ? 'text-danger' : 'text-warning'}`}>
                    {a.tipo === 'alto' ? 'ALTA' : 'BAJA'}
                  </span>
                </div>
                <div className="alerta-footer">
                  <span>{formatDate(a.timestamp)}</span>
                  <span style={{ color: a.leido ? '#22c55e' : '#facc15', fontSize: 12 }}>
                    {a.leido ? 'Leido' : 'Nuevo'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <h4 style={{ color: '#94a3b8', margin: '0 0 12 0', fontWeight: 600 }}>Alertas Manuales</h4>

      {alertas.length === 0 ? (
        <div className="empty-state">
          <p>No hay alertas configuradas. Crea una para recibir notificaciones cuando una variable supere ciertos valores.</p>
        </div>
      ) : (
        <div className="alertas-grid">
          {[...alertas].reverse().map(alerta => {
            const v = variables.find(x => x.id === alerta.variable)
            const condTexto = alerta.condicion === 'mayor' ? '>' : alerta.condicion === 'menor' ? '<' : '='
            return (
              <div key={alerta.id} className={`alerta-card ${!alerta.activa ? 'alerta-inactiva' : ''} ${alerta.ultimoDisparo ? 'alerta-disparada' : ''}`}>
                <div className="alerta-header">
                  <div className="alerta-info">
                    <h4>{alerta.titulo || `${v?.label || alerta.variable} ${condTexto} ${alerta.valor}`}</h4>
                    <p className="alerta-desc">{v?.label} {condTexto} {alerta.valor}{v?.unit}</p>
                  </div>
                  <div className="alerta-actions">
                    <button className={`alerta-toggle ${alerta.activa ? 'on' : 'off'}`} onClick={() => toggleAlerta(alerta.id)}>
                      {alerta.activa ? 'Activa' : 'Inactiva'}
                    </button>
                    <button className="alerta-delete" onClick={() => eliminarAlerta(alerta.id)}>✕</button>
                  </div>
                </div>
                {alerta.ultimoDisparo && (
                  <div className="alerta-event">
                    Se disparo en {alerta.ultimaHora} con valor {alerta.ultimoValor}
                  </div>
                )}
                <div className="alerta-footer">
                  <span>Creada: {alerta.creada}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Alerts
