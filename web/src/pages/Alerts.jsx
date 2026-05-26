import { useState, useEffect } from 'react'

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
  const [mostrarForm, setMostrarForm] = useState(false)
  const [nuevaAlerta, setNuevaAlerta] = useState({
    variable: 'temperatura',
    condicion: 'mayor',
    valor: '',
    titulo: '',
  })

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
          a.id === alerta.id ? { ...a, ultimoDisparo: Date.now(), ultimoValor: valorActual, ultimaHora: ultimo.hora } : a
        ))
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

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Alertas Configuradas ({alertas.length})</h3>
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
