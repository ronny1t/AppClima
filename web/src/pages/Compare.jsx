import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

function Compare({ registros }) {
  const [ciudadA, setCiudadA] = useState('')
  const [ciudadB, setCiudadB] = useState('')

  const ciudades = useMemo(() => {
    const set = new Set()
    registros.forEach(r => { if (r.ciudad) set.add(r.ciudad) })
    return [...set].sort()
  }, [registros])

  const statsA = useMemo(() => {
    if (!ciudadA) return null
    const datos = registros.filter(r => r.ciudad === ciudadA)
    if (datos.length === 0) return null
    const sum = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
    const min = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? Math.min(...v) : null }
    const max = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? Math.max(...v) : null }
    const ult = datos[datos.length - 1]
    return {
      nombre: ciudadA,
      registros: datos.length,
      tempProm: sum(datos, 'temperatura'),
      tempMin: min(datos, 'temperatura'),
      tempMax: max(datos, 'temperatura'),
      humProm: sum(datos, 'humedad'),
      vientoProm: sum(datos, 'viento'),
      lluviaProm: sum(datos, 'lluvia'),
      ultimo: ult?.temperatura,
      ultimaHum: ult?.humedad,
      ultimaHora: ult?.hora,
    }
  }, [registros, ciudadA])

  const statsB = useMemo(() => {
    if (!ciudadB) return null
    const datos = registros.filter(r => r.ciudad === ciudadB)
    if (datos.length === 0) return null
    const sum = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
    const min = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? Math.min(...v) : null }
    const max = (arr, key) => { const v = arr.map(r => r[key]).filter(x => x != null); return v.length ? Math.max(...v) : null }
    const ult = datos[datos.length - 1]
    return {
      nombre: ciudadB,
      registros: datos.length,
      tempProm: sum(datos, 'temperatura'),
      tempMin: min(datos, 'temperatura'),
      tempMax: max(datos, 'temperatura'),
      humProm: sum(datos, 'humedad'),
      vientoProm: sum(datos, 'viento'),
      lluviaProm: sum(datos, 'lluvia'),
      ultimo: ult?.temperatura,
      ultimaHum: ult?.humedad,
      ultimaHora: ult?.hora,
    }
  }, [registros, ciudadB])

  const graficoBarras = useMemo(() => {
    if (!statsA || !statsB) return []
    return [
      { metric: 'Temp prom (°C)', A: parseFloat(statsA.tempProm?.toFixed(1)), B: parseFloat(statsB.tempProm?.toFixed(1)) },
      { metric: 'Hum prom (%)', A: parseFloat(statsA.humProm?.toFixed(1)), B: parseFloat(statsB.humProm?.toFixed(1)) },
      { metric: 'Viento prom (km/h)', A: parseFloat(statsA.vientoProm?.toFixed(1)), B: parseFloat(statsB.vientoProm?.toFixed(1)) },
      { metric: 'Lluvia prom (mm)', A: parseFloat(statsA.lluviaProm?.toFixed(1)), B: parseFloat(statsB.lluviaProm?.toFixed(1)) },
    ]
  }, [statsA, statsB])

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Comparar Ciudades</h3>
      </div>

      <div className="charts-row">
        <div className="dashboard-card">
          <h3 className="card-title">Ciudad A</h3>
          <select className="form-input" value={ciudadA} onChange={e => setCiudadA(e.target.value)}>
            <option value="">Seleccionar...</option>
            {ciudades.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {statsA && (
            <div style={{ marginTop: 12 }}>
              <div className="trends-grid">
                <div className="trend-item"><span className="trend-label">Registros</span><span className="trend-value">{statsA.registros}</span></div>
                <div className="trend-item"><span className="trend-label">Temp prom</span><span className="trend-value" style={{ color: '#f87171' }}>{statsA.tempProm?.toFixed(1)}°C</span></div>
                <div className="trend-item"><span className="trend-label">Min / Max</span><span className="trend-value" style={{ fontSize: 13 }}>{statsA.tempMin?.toFixed(1)} / {statsA.tempMax?.toFixed(1)} °C</span></div>
                <div className="trend-item"><span className="trend-label">Hum prom</span><span className="trend-value" style={{ color: '#60a5fa' }}>{statsA.humProm?.toFixed(1)}%</span></div>
                <div className="trend-item"><span className="trend-label">Viento prom</span><span className="trend-value">{statsA.vientoProm?.toFixed(1)} km/h</span></div>
                <div className="trend-item"><span className="trend-label">Ultimo registro</span><span className="trend-value" style={{ fontSize: 12 }}>{statsA.ultimaHora || '---'}</span></div>
              </div>
            </div>
          )}
        </div>
        <div className="dashboard-card">
          <h3 className="card-title">Ciudad B</h3>
          <select className="form-input" value={ciudadB} onChange={e => setCiudadB(e.target.value)}>
            <option value="">Seleccionar...</option>
            {ciudades.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          {statsB && (
            <div style={{ marginTop: 12 }}>
              <div className="trends-grid">
                <div className="trend-item"><span className="trend-label">Registros</span><span className="trend-value">{statsB.registros}</span></div>
                <div className="trend-item"><span className="trend-label">Temp prom</span><span className="trend-value" style={{ color: '#f87171' }}>{statsB.tempProm?.toFixed(1)}°C</span></div>
                <div className="trend-item"><span className="trend-label">Min / Max</span><span className="trend-value" style={{ fontSize: 13 }}>{statsB.tempMin?.toFixed(1)} / {statsB.tempMax?.toFixed(1)} °C</span></div>
                <div className="trend-item"><span className="trend-label">Hum prom</span><span className="trend-value" style={{ color: '#60a5fa' }}>{statsB.humProm?.toFixed(1)}%</span></div>
                <div className="trend-item"><span className="trend-label">Viento prom</span><span className="trend-value">{statsB.vientoProm?.toFixed(1)} km/h</span></div>
                <div className="trend-item"><span className="trend-label">Ultimo registro</span><span className="trend-value" style={{ fontSize: 12 }}>{statsB.ultimaHora || '---'}</span></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {graficoBarras.length > 0 && (
        <div className="dashboard-card">
          <h3 className="card-title">Comparacion directa</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={graficoBarras}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="metric" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
              <Legend />
              <Bar dataKey="A" name={statsA?.nombre || 'A'} fill="#60a5fa" radius={[4,4,0,0]} />
              <Bar dataKey="B" name={statsB?.nombre || 'B'} fill="#f87171" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {!ciudadA && !ciudadB && (
        <div className="empty-state">
          <p>Selecciona dos ciudades para comparar sus datos meteorologicos.</p>
        </div>
      )}
    </div>
  )
}

export default Compare