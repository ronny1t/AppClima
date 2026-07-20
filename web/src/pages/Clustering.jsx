import { useState, useMemo } from 'react'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import { kMeansClustering, obtenerHistorialOpenMeteo, geocodeCityNominatim } from '../utils/meteo'

const CLUSTER_COLORS = ['#60a5fa', '#34d399', '#f87171', '#facc15', '#a78bfa', '#f472b6']

function Clustering({ registros }) {
  const [k, setK] = useState(3)
  const [ciudad, setCiudad] = useState('')
  const [historial, setHistorial] = useState([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [fuente, setFuente] = useState('ambos')

  const handleCargarHistorial = async () => {
    if (!ciudad.trim()) return
    setCargando(true)
    setError('')
    try {
      const coords = await geocodeCityNominatim(ciudad)
      if (!coords) { setError('Ciudad no encontrada'); setCargando(false); return }
      const data = await obtenerHistorialOpenMeteo(coords.lat, coords.lon)
      if (data.length === 0) { setError('No se pudieron obtener datos historicos'); setCargando(false); return }
      const conCiudad = data.map(r => ({ ...r, ciudad: ciudad.trim() }))
      setHistorial(conCiudad)
    } catch {
      setError('Error al cargar datos historicos')
    }
    setCargando(false)
  }

  const datosAgrupados = useMemo(() => {
    let datos = []
    if (fuente === 'tiempo_real' || fuente === 'ambos') datos = [...registros]
    if (fuente === 'historico' || fuente === 'ambos') datos = [...datos, ...historial]
    return datos
  }, [registros, historial, fuente])

  const resultado = useMemo(() => {
    if (datosAgrupados.length < k) return null
    return kMeansClustering(datosAgrupados, k)
  }, [datosAgrupados, k])

  const scatterData = useMemo(() => {
    if (!resultado) return []
    const grupos = {}
    resultado.clusters.forEach(r => {
      const id = r.clusterId
      if (!grupos[id]) grupos[id] = []
      grupos[id].push({
        temperatura: r.temperatura,
        humedad: r.humedad,
        viento: r.viento,
        ciudad: r.ciudad,
        hora: r.hora,
      })
    })
    return Object.entries(grupos).map(([id, datos]) => ({
      id: `Cluster ${parseInt(id) + 1}`,
      data: datos,
      color: CLUSTER_COLORS[parseInt(id) % CLUSTER_COLORS.length],
    }))
  }, [resultado])

  const resumenClusters = useMemo(() => {
    if (!resultado) return []
    const grupos = {}
    resultado.clusters.forEach(r => {
      const id = r.clusterId
      if (!grupos[id]) grupos[id] = { temps: [], hums: [], winds: [], count: 0 }
      grupos[id].temps.push(r.temperatura)
      grupos[id].hums.push(r.humedad)
      grupos[id].winds.push(r.viento)
      grupos[id].count++
    })
    return Object.entries(grupos).map(([id, g]) => ({
      id: parseInt(id),
      nombre: resultado.etiquetas[parseInt(id)] || `Cluster ${parseInt(id) + 1}`,
      cantidad: g.count,
      tempProm: (g.temps.reduce((a, b) => a + b, 0) / g.count).toFixed(1),
      humProm: (g.hums.reduce((a, b) => a + b, 0) / g.count).toFixed(1),
      windProm: (g.winds.reduce((a, b) => a + b, 0) / g.count).toFixed(1),
    }))
  }, [resultado])

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Clustering de Tipos de Clima (K-means)</h3>
      </div>

      <div className="clustering-controls">
        <div className="form-group" style={{ maxWidth: 200 }}>
          <label>Numero de clusters (k)</label>
          <select className="form-input" value={k} onChange={e => setK(parseInt(e.target.value))}>
            {[2, 3, 4, 5, 6].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        {resultado && (
          <div className="clustering-info">
            <span>{resultado.clusters.length} registros agrupados en {k} clusters</span>
            <span>Centroides: {resultado.centroides.map(c =>
              `(${c.map(v => v.toFixed(2)).join(', ')})`
            ).join(' ')}</span>
          </div>
        )}
      </div>

      <div className="dashboard-card" style={{ marginBottom: 20 }}>
        <h3 className="card-title">Incluir datos historicos (Open-Meteo)</h3>
        <div className="form-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
            <label>Ciudad</label>
            <input className="form-input" value={ciudad} onChange={e => setCiudad(e.target.value)}
              placeholder="Ej: Quito" onKeyDown={e => e.key === 'Enter' && handleCargarHistorial()} />
          </div>
          <button className="btn-primary" onClick={handleCargarHistorial} disabled={cargando} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {cargando ? <><div className="spinner" /> Cargando...</> : 'Cargar Histórico'}
          </button>
        </div>
        {error && <p style={{ color: '#f87171', marginTop: 8 }}>{error}</p>}
        {historial.length > 0 && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
            <span style={{ color: '#34d399', fontSize: 13 }}>{historial.length} registros historicos cargados</span>
            <div className="form-group" style={{ margin: 0 }}>
              <select className="form-input" value={fuente} onChange={e => setFuente(e.target.value)}
                style={{ fontSize: 12, padding: '4px 8px' }}>
                <option value="ambos">Tiempo real + Histórico</option>
                <option value="tiempo_real">Solo tiempo real</option>
                <option value="historico">Solo histórico</option>
              </select>
            </div>
            <button className="btn-secondary" style={{ fontSize: 12, padding: '4px 12px' }}
              onClick={() => { setHistorial([]); setCiudad(''); setError('') }}>
              Limpiar
            </button>
          </div>
        )}
      </div>

      {resultado && scatterData.length > 0 ? (
        <>
          <div className="charts-row">
            <div className="dashboard-card">
              <h3 className="card-title">Temperatura vs Humedad (por cluster)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="temperatura" name="Temperatura" unit="°C" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="humedad" name="Humedad" unit="%" stroke="#64748b" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
                  <Legend />
                  {scatterData.map(g => (
                    <Scatter key={g.id} name={g.id} data={g.data} fill={g.color} />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dashboard-card">
            <h3 className="card-title">Resumen por Cluster</h3>
            <div className="table-wrapper">
              <table className="meteo-table">
                <thead>
                  <tr>
                    <th>Cluster</th>
                    <th>Etiqueta</th>
                    <th>Registros</th>
                    <th>Temp. prom (°C)</th>
                    <th>Hum. prom (%)</th>
                    <th>Viento prom (km/h)</th>
                  </tr>
                </thead>
                <tbody>
                  {resumenClusters.map(c => (
                    <tr key={c.id} style={{ borderLeft: `3px solid ${CLUSTER_COLORS[c.id % CLUSTER_COLORS.length]}` }}>
                      <td>{c.id + 1}</td>
                      <td><strong>{c.nombre}</strong></td>
                      <td>{c.cantidad}</td>
                      <td>{c.tempProm}</td>
                      <td>{c.humProm}</td>
                      <td>{c.windProm}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">
          <p>Se necesitan al menos {k} registros con temperatura, humedad y viento para generar clusters.</p>
        </div>
      )}
    </div>
  )
}

export default Clustering
