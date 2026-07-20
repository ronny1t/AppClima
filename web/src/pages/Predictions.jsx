import { useState, useMemo, useRef } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { kMeansClustering, knnClassify, generateTrendForecast, obtenerHistorialOpenMeteo, geocodeCityNominatim } from '../utils/meteo'
import { generateNeuralForecast, trainSimpleNeuralNetwork, predictWithNeuralNetwork } from '../utils/neuralNetwork'

const NOMBRES_CLUSTER = ['Frio-seco', 'Frio-humedo', 'Calido-seco', 'Calido-humedo', 'Tormentoso', 'Ventoso']
const TENDENCIA_ICON = { subiendo: '\u2191', bajando: '\u2193', estable: '\u2192' }
const TENDENCIA_COLOR = { subiendo: '#f87171', bajando: '#60a5fa', estable: '#94a3b8' }

function Predictions({ registros }) {
  const [periodos, setPeriodos] = useState(6)
  const [knnK, setKnnK] = useState(5)

  const [mostrarConfig, setMostrarConfig] = useState(false)
  const [umbrales, setUmbrales] = useState({
    temp: 32, viento: 40, uv: 8, humMin: 30,
    calidadAire: 100, presion: 1000, probLluvia: 70,
  })

  const [simular, setSimular] = useState({ temp: '', hum: '', wind: '' })
  const [whatifCluster, setWhatifCluster] = useState(null)
  const [mostrarReporte, setMostrarReporte] = useState(false)
  const reportRef = useRef(null)

  const [ciudadHist, setCiudadHist] = useState('')
  const [historial, setHistorial] = useState([])
  const [cargandoHist, setCargandoHist] = useState(false)
  const [errorHist, setErrorHist] = useState('')
  const [fuenteEntrenamiento, setFuenteEntrenamiento] = useState('ambos')

  const ultimo = registros.length > 0 ? registros[registros.length - 1] : null
  const ultimos30 = registros.slice(-30)

  const handleCargarHistorial = async () => {
    if (!ciudadHist.trim()) return
    setCargandoHist(true)
    setErrorHist('')
    try {
      const coords = await geocodeCityNominatim(ciudadHist)
      if (!coords) { setErrorHist('Ciudad no encontrada'); setCargandoHist(false); return }
      const data = await obtenerHistorialOpenMeteo(coords.lat, coords.lon, 90)
      if (data.length === 0) { setErrorHist('No se pudieron obtener datos historicos'); setCargandoHist(false); return }
      setHistorial(data.map(r => ({ ...r, ciudad: ciudadHist.trim() })))
    } catch {
      setErrorHist('Error al cargar datos historicos')
    }
    setCargandoHist(false)
  }

  const datosEntrenamiento = useMemo(() => {
    if (fuenteEntrenamiento === 'tiempo_real') return registros
    if (fuenteEntrenamiento === 'historico') return historial
    return [...registros, ...historial]
  }, [registros, historial, fuenteEntrenamiento])

  const clustering = useMemo(() => {
    if (datosEntrenamiento.length < 2) return null
    return kMeansClustering(datosEntrenamiento, 4)
  }, [datosEntrenamiento])

  const registrosConCluster = useMemo(() => {
    if (!clustering) return []
    return clustering.clusters
  }, [clustering])

  const alertas = useMemo(() => {
    const result = []
    if (!ultimo) return result
    const u = umbrales
    if (ultimo.humedad > 90 && ultimo.lluvia > 10)
      result.push({ nivel: 'peligro', icon: '\u26C8\uFE0F', titulo: 'Tormenta', descripcion: 'Alta probabilidad de tormenta electrica', recom: 'Evita salir y desconecta aparatos electronicos' })
    if (ultimo.temperatura > u.temp)
      result.push({ nivel: 'peligro', icon: '\uD83D\uDD25', titulo: 'Ola de Calor', descripcion: `Temperatura superior a ${u.temp}\u00B0C`, recom: 'Mantenerse hidratado y evitar el sol directo' })
    if (ultimo.viento > u.viento)
      result.push({ nivel: 'advertencia', icon: '\uD83D\uDCA8', titulo: 'Vientos Fuertes', descripcion: `Viento de ${ultimo.viento} km/h`, recom: 'Asegurar objetos sueltos en exteriores' })
    if (ultimo.radiacion_uv > u.uv)
      result.push({ nivel: 'advertencia', icon: '\u2600\uFE0F', titulo: 'Radiacion UV Peligrosa', descripcion: `Indice UV ${ultimo.radiacion_uv}`, recom: 'Usar protector solar y evitar exposicion prolongada' })
    if (ultimo.humedad < u.humMin)
      result.push({ nivel: 'precaucion', icon: '\uD83C\uDFDC\uFE0F', titulo: 'Ambiente Seco', descripcion: `Humedad del ${ultimo.humedad}%`, recom: 'Hidratarse con frecuencia' })
    if (ultimo.calidad_aire > u.calidadAire)
      result.push({ nivel: 'advertencia', icon: '\uD83D\uDE37', titulo: 'Mala Calidad del Aire', descripcion: `Indice ${ultimo.calidad_aire}`, recom: 'Usar mascarilla en exteriores' })
    if (ultimo.presion_atmosferica < u.presion)
      result.push({ nivel: 'precaucion', icon: '\uD83C\uDF00', titulo: 'Presion Baja', descripcion: `${ultimo.presion_atmosferica} hPa`, recom: 'Posible inestabilidad climatica' })
    if (ultimo.probabilidad_lluvia > u.probLluvia)
      result.push({ nivel: 'advertencia', icon: '\u2614', titulo: 'Lluvia Probable', descripcion: `${ultimo.probabilidad_lluvia}% de probabilidad`, recom: 'Llevar paraguas' })
    return result
  }, [ultimo, umbrales])

  const tendencias = useMemo(() => {
    const n = ultimos30.length
    if (n < 3) return { temp: 'estable', hum: 'estable', viento: 'estable' }
    const calc = (arr) => {
      const vals = arr.filter(v => v !== undefined)
      if (vals.length < 3) return 'estable'
      const mitad = Math.floor(vals.length / 2)
      const p1 = vals.slice(0, mitad).reduce((a, b) => a + b, 0) / mitad
      const p2 = vals.slice(mitad).reduce((a, b) => a + b, 0) / (vals.length - mitad)
      const dif = p2 - p1
      if (dif > 0.5) return 'subiendo'
      if (dif < -0.5) return 'bajando'
      return 'estable'
    }
    return { temp: calc(ultimos30.map(r => r.temperatura)), hum: calc(ultimos30.map(r => r.humedad)), viento: calc(ultimos30.map(r => r.viento)) }
  }, [ultimos30])

  const tendenciaLineal = useMemo(() => generateTrendForecast(registros, periodos), [registros, periodos])
  const tendenciaNeural = useMemo(() => generateNeuralForecast(datosEntrenamiento, periodos), [datosEntrenamiento, periodos])

  const clasificacionKNN = useMemo(() => {
    if (!ultimo) return { clase: null, distanciaPromedio: null }
    const datos = registrosConCluster.length > 0 ? registrosConCluster : registros.filter(r =>
      r.temperatura !== undefined && r.humedad !== undefined && r.viento !== undefined
    ).map((r, i) => ({ ...r, clusterId: i % 4 }))
    return knnClassify(ultimo, datos, knnK)
  }, [ultimo, registrosConCluster, registros, knnK])

  const modeloNeural = useMemo(() => {
    if (datosEntrenamiento.length < 5) return null
    return trainSimpleNeuralNetwork(datosEntrenamiento, { epocas: 500, maxDatos: 500 })
  }, [datosEntrenamiento])

  const rmseNeural = useMemo(() => {
    if (!modeloNeural || !modeloNeural.erroresPorEpoca.length) return null
    return Math.sqrt(modeloNeural.erroresPorEpoca[modeloNeural.erroresPorEpoca.length - 1])
  }, [modeloNeural])

  const pendienteLineal = useMemo(() => {
    const temps = registros.map(r => r.temperatura).filter(v => v !== undefined)
    if (temps.length < 5) return null
    const u = temps.slice(-5)
    return ((u[u.length - 1] - u[0]) / u.length).toFixed(2)
  }, [registros])

  const veredicto = useMemo(() => {
    if (!ultimo || historial.length === 0) return null
    const histTemps = historial.map(r => r.temperatura).filter(v => v != null)
    const histHums = historial.map(r => r.humedad).filter(v => v != null)
    if (histTemps.length < 10) return null
    const promTemp = histTemps.reduce((a, b) => a + b, 0) / histTemps.length
    const promHum = histHums.length ? histHums.reduce((a, b) => a + b, 0) / histHums.length : 50
    const stdTemp = Math.sqrt(histTemps.reduce((s, v) => s + (v - promTemp) ** 2, 0) / histTemps.length)
    const stdHum = histHums.length ? Math.sqrt(histHums.reduce((s, v) => s + (v - promHum) ** 2, 0) / histHums.length) : 10
    const difTemp = ultimo.temperatura - promTemp
    const difHum = ultimo.humedad - promHum
    const desvTemp = difTemp / stdTemp
    const desvHum = difHum / stdHum
    const items = []
    if (Math.abs(desvTemp) < 1) items.push('temperatura normal para la epoca')
    else if (desvTemp > 1 && desvTemp < 2) items.push('temperatura ligeramente superior al historico')
    else if (desvTemp >= 2) items.push('temperatura MUY superior al historico (atipico)')
    else if (desvTemp < -1 && desvTemp > -2) items.push('temperatura ligeramente inferior al historico')
    else items.push('temperatura MUY inferior al historico (atipico)')
    if (Math.abs(desvHum) < 1) items.push('humedad normal para la epoca')
    else if (desvHum > 1 && desvHum < 2) items.push('humedad ligeramente superior al historico')
    else if (desvHum >= 2) items.push('humedad MUY superior al historico (atipico)')
    else if (desvHum < -1 && desvHum > -2) items.push('humedad ligeramente inferior al historico')
    else items.push('humedad MUY inferior al historico (atipico)')
    const nivel = Math.abs(desvTemp) >= 2 || Math.abs(desvHum) >= 2 ? 'atipico' : Math.abs(desvTemp) >= 1 || Math.abs(desvHum) >= 1 ? 'levemente_atipico' : 'normal'
    return { promTemp: promTemp.toFixed(1), promHum: promHum.toFixed(1), difTemp: difTemp.toFixed(1), difHum: difHum.toFixed(1), desvTemp: desvTemp.toFixed(2), desvHum: desvHum.toFixed(2), items, nivel, stdTemp: stdTemp.toFixed(1) }
  }, [ultimo, historial])

  const handleSimular = (campo, valor) => {
    const nuevo = { ...simular, [campo]: valor }
    setSimular(nuevo)
    if (nuevo.temp && nuevo.hum && nuevo.wind) {
      const r = { temperatura: parseFloat(nuevo.temp), humedad: parseFloat(nuevo.hum), viento: parseFloat(nuevo.wind) }
      const datos = registrosConCluster.length > 0 ? registrosConCluster : registros.filter(x =>
        x.temperatura !== undefined && x.humedad !== undefined && x.viento !== undefined
      ).map((x, i) => ({ ...x, clusterId: i % 4 }))
      const knn = knnClassify(r, datos, knnK)
      setWhatifCluster(knn)
    } else {
      setWhatifCluster(null)
    }
  }

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Predicciones Climaticas</h3>
      </div>

      <div className="executive-summary" ref={reportRef}>
        <h2>{'\uD83D\uDCCA'} Resumen Ejecutivo de Analisis</h2>
        <div className="es-grid">
          <div className="es-item">
            <div className="es-label">Ciudad</div>
            <div className="es-value" style={{ color: '#60a5fa', fontSize: 18 }}>{ciudadHist || (ultimo?.ciudad || 'Sin datos')}</div>
            <div className="es-sub">{historial.length > 0 ? `${historial.length} registros historicos` : 'Sin historico cargado'}</div>
          </div>
          <div className="es-item">
            <div className="es-label">Temperatura</div>
            <div className="es-value" style={{ color: '#f87171' }}>{ultimo?.temperatura ?? '---'}{ultimo?.temperatura != null ? '\u00B0C' : ''}</div>
            <div className="es-sub">{veredicto ? `vs historico ${veredicto.promTemp}\u00B0C (${veredicto.difTemp > 0 ? '+' : ''}${veredicto.difTemp})` : 'vs historico: ---'}</div>
          </div>
          <div className="es-item">
            <div className="es-label">Humedad</div>
            <div className="es-value" style={{ color: '#60a5fa' }}>{ultimo?.humedad ?? '---'}{ultimo?.humedad != null ? '%' : ''}</div>
            <div className="es-sub">{veredicto ? `vs historico ${veredicto.promHum}% (${veredicto.difHum > 0 ? '+' : ''}${veredicto.difHum})` : 'vs historico: ---'}</div>
          </div>
          <div className="es-item">
            <div className="es-label">Clasificacion KNN</div>
            <div className="es-value" style={{ color: '#34d399', fontSize: 16 }}>{clasificacionKNN.clase !== null ? NOMBRES_CLUSTER[clasificacionKNN.clase] || '---' : '---'}</div>
            <div className="es-sub">k={knnK} {clasificacionKNN.distanciaPromedio !== null ? `dist: ${clasificacionKNN.distanciaPromedio.toFixed(3)}` : ''}</div>
          </div>
          <div className="es-item">
            <div className="es-label">Red Neuronal</div>
            <div className="es-value" style={{ color: '#a78bfa', fontSize: 18 }}>RMSE {rmseNeural !== null ? rmseNeural.toFixed(3) : '---'}</div>
            <div className="es-sub">{modeloNeural ? `${modeloNeural.epocasEntrenadas} epocas` : 'Sin entrenar'}</div>
          </div>
          <div className="es-item">
            <div className="es-label">Datos</div>
            <div className="es-value" style={{ color: '#facc15' }}>{datosEntrenamiento.length}</div>
            <div className="es-sub">{fuenteEntrenamiento === 'ambos' ? 'Real + Historico' : fuenteEntrenamiento}</div>
          </div>
        </div>
        {veredicto && (
          <div className="severity-meter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontSize: 13, color: '#fff' }}>Indice de Atipicidad (z-score)</strong>
              <span className={`veredicto-badge ${veredicto.nivel === 'atipico' ? 'atipico' : veredicto.nivel === 'levemente_atipico' ? 'levemente' : 'normal'}`}>
                {veredicto.nivel === 'atipico' ? 'ATIPICO' : veredicto.nivel === 'levemente_atipico' ? 'LIGERAMENTE ATIPICO' : 'NORMAL'}
              </span>
            </div>
            <div className="severity-bar">
              <div className="severity-marker" style={{
                left: `${Math.max(2, Math.min(98, (Math.abs(parseFloat(veredicto.desvTemp)) / 3) * 50 + 50))}%`,
              }} />
            </div>
            <div className="severity-labels">
              <span>Normal</span>
              <span>z={veredicto.desvTemp} (temp)</span>
              <span>Extremo</span>
            </div>
          </div>
        )}
      </div>

      <div className="confidence-grid">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(96,165,250,0.15)' }}>🧠</div>
          <div className="metric-body">
            <p className="metric-label">Red Neuronal</p>
            <p className="metric-value">{rmseNeural !== null ? rmseNeural.toFixed(3) : '---'}</p>
            <p className="metric-unit">RMSE (error cuadratico medio)</p>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(52,211,153,0.15)' }}>📏</div>
          <div className="metric-body">
            <p className="metric-label">KNN</p>
            <p className="metric-value">{clasificacionKNN.distanciaPromedio !== null ? clasificacionKNN.distanciaPromedio.toFixed(4) : '---'}</p>
            <p className="metric-unit">Distancia promedio a vecinos</p>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(251,191,36,0.15)' }}>📈</div>
          <div className="metric-body">
            <p className="metric-label">Tendencia Lineal</p>
            <p className="metric-value">{pendienteLineal !== null ? pendienteLineal : '---'}</p>
            <p className="metric-unit">Pendiente °C / periodo</p>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(167,139,250,0.15)' }}>📊</div>
          <div className="metric-body">
            <p className="metric-label">Datos de entrenamiento</p>
            <p className="metric-value">{datosEntrenamiento.length}</p>
            <p className="metric-unit">{fuenteEntrenamiento === 'ambos' ? 'Tiempo real + Histórico' : fuenteEntrenamiento === 'historico' ? 'Solo histórico' : 'Solo tiempo real'}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-card" style={{ marginBottom: 16 }}>
        <h3 className="card-title">Cargar datos historicos para entrenar la red neuronal</h3>
        <div className="form-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
            <label>Ciudad</label>
            <input className="form-input" value={ciudadHist} onChange={e => setCiudadHist(e.target.value)}
              placeholder="Ej: Quito" onKeyDown={e => e.key === 'Enter' && handleCargarHistorial()} />
          </div>
          <button className="btn-primary" onClick={handleCargarHistorial} disabled={cargandoHist} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {cargandoHist ? <><div className="spinner" /> Cargando...</> : 'Cargar Histórico'}
          </button>
        </div>
        {errorHist && <p style={{ color: '#f87171', marginTop: 8, fontSize: 13 }}>{errorHist}</p>}
        {historial.length > 0 && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
            <span style={{ color: '#34d399', fontSize: 13 }}>{historial.length} registros historicos cargados</span>
            <div className="form-group" style={{ margin: 0 }}>
              <select className="form-input" value={fuenteEntrenamiento} onChange={e => setFuenteEntrenamiento(e.target.value)}
                style={{ fontSize: 12, padding: '4px 8px' }}>
                <option value="ambos">Tiempo real + Histórico</option>
                <option value="tiempo_real">Solo tiempo real</option>
                <option value="historico">Solo histórico</option>
              </select>
            </div>
            <button className="btn-secondary" style={{ fontSize: 12, padding: '4px 12px' }}
              onClick={() => { setHistorial([]); setCiudadHist(''); setErrorHist(''); setFuenteEntrenamiento('ambos') }}>
              Limpiar
            </button>
          </div>
        )}
      </div>

      {veredicto && (
        <div className={`dashboard-card ${veredicto.nivel === 'atipico' ? 'pred-peligro' : veredicto.nivel === 'levemente_atipico' ? 'pred-advertencia' : ''}`}
          style={{ marginBottom: 16, borderLeft: `4px solid ${veredicto.nivel === 'atipico' ? '#f87171' : veredicto.nivel === 'levemente_atipico' ? '#facc15' : '#34d399'}` }}>
          <h3 className="card-title" style={{ fontSize: 15 }}>
            {veredicto.nivel === 'atipico' ? '\u26A0\uFE0F Clima atipico respecto al historico' :
             veredicto.nivel === 'levemente_atipico' ? '\uD83D\uDD04 Climo ligeramente fuera de lo normal' :
             '\u2705 Clima normal para la epoca'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginTop: 10 }}>
            <div className="metric-card" style={{ padding: 12 }}>
              <div className="metric-body">
                <p className="metric-label">Temp actual / historica</p>
                <p className="metric-value" style={{ fontSize: 16 }}>{ultimo.temperatura}°C / {veredicto.promTemp}°C</p>
                <p className="metric-unit">Diferencia: {veredicto.difTemp}°C (z={veredicto.desvTemp})</p>
              </div>
            </div>
            <div className="metric-card" style={{ padding: 12 }}>
              <div className="metric-body">
                <p className="metric-label">Humedad actual / historica</p>
                <p className="metric-value" style={{ fontSize: 16 }}>{ultimo.humedad}% / {veredicto.promHum}%</p>
                <p className="metric-unit">Diferencia: {veredicto.difHum}% (z={veredicto.desvHum})</p>
              </div>
            </div>
            <div className="metric-card" style={{ padding: 12 }}>
              <div className="metric-body">
                <p className="metric-label">Variabilidad historica</p>
                <p className="metric-value" style={{ fontSize: 16 }}>σ={veredicto.stdTemp}°C</p>
                <p className="metric-unit">Desviacion estandar historica</p>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {veredicto.items.map((item, i) => (
              <div key={i} style={{ fontSize: 13, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: item.includes('MUY') ? '#f87171' : item.includes('normal') ? '#34d399' : '#facc15' }}>●</span>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </div>
            ))}
          </div>
        </div>
      )}

      {alertas.length > 0 ? (
        <div className="alertas-grid" style={{ marginBottom: 24 }}>
          {alertas.map((a, i) => (
            <div key={i} className={`pred-card pred-${a.nivel}`}>
              <div className="pred-header">
                <span className="pred-icon">{a.icon}</span>
                <div>
                  <h4>{a.titulo}</h4>
                  <p className="pred-desc">{a.descripcion}</p>
                </div>
              </div>
              <div className="pred-recom">
                <span className="pred-recom-icon">💡</span>
                {a.recom}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state" style={{ marginBottom: 24 }}>
          <p>No hay alertas activas. Las condiciones climaticas son normales.</p>
        </div>
      )}

      <div className="charts-row">
        <div className="dashboard-card">
          <h3 className="card-title">Tendencias Actuales</h3>
          <div className="trends-grid">
            {Object.entries(tendencias).map(([key, val]) => (
              <div key={key} className="trend-item">
                <span className="trend-label">{key === 'temp' ? 'Temperatura' : key === 'hum' ? 'Humedad' : 'Viento'}</span>
                <span className="trend-value" style={{ color: TENDENCIA_COLOR[val] }}>
                  {TENDENCIA_ICON[val]} {val === 'subiendo' ? 'Subiendo' : val === 'bajando' ? 'Bajando' : 'Estable'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-card">
          <div className="section-header" style={{ marginBottom: 8 }}>
            <h3 className="card-title" style={{ margin: 0, fontSize: 14 }}>Clasificacion KNN (k={knnK})</h3>
            {clustering && <span style={{ fontSize: 11, color: '#94a3b8' }}>Clusters: {clustering.etiquetas.join(', ')}</span>}
          </div>
          {clasificacionKNN.clase !== null ? (
            <div className="knn-result">
              <div className="knn-clase" style={{ fontSize: 22, fontWeight: 700, color: '#34d399' }}>
                {NOMBRES_CLUSTER[clasificacionKNN.clase] || `Tipo ${clasificacionKNN.clase + 1}`}
              </div>
              <div className="knn-detalle" style={{ fontSize: 12 }}>
                <span>Distancia: {clasificacionKNN.distanciaPromedio.toFixed(4)}</span>
              </div>
              <div className="form-group" style={{ marginTop: 6 }}>
                <label style={{ fontSize: 11, color: '#94a3b8' }}>Vecinos (k)</label>
                <input className="form-input" type="number" min={1} max={20} value={knnK} onChange={e => setKnnK(Math.max(1, parseInt(e.target.value) || 5))} style={{ width: 70, fontSize: 12 }} />
              </div>
            </div>
          ) : (
            <p style={{ color: '#64748b', fontSize: 13 }}>Sin datos para clasificar</p>
          )}
        </div>
      </div>

      <div className="whatif-panel">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <h3 className="card-title" style={{ margin: 0, fontSize: 14 }}>Simulacion What-If</h3>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>Ingresa valores para ver que predice KNN + Red Neuronal</span>
        </div>
        <div className="whatif-grid">
          <div className="form-group">
            <label>Temperatura (°C)</label>
            <input className="form-input" type="number" value={simular.temp} onChange={e => handleSimular('temp', e.target.value)} placeholder="Ej: 25" />
          </div>
          <div className="form-group">
            <label>Humedad (%)</label>
            <input className="form-input" type="number" value={simular.hum} onChange={e => handleSimular('hum', e.target.value)} placeholder="Ej: 60" />
          </div>
          <div className="form-group">
            <label>Viento (km/h)</label>
            <input className="form-input" type="number" value={simular.wind} onChange={e => handleSimular('wind', e.target.value)} placeholder="Ej: 15" />
          </div>
          {modeloNeural && simular.temp && simular.hum && simular.wind && (
            <div className="form-group">
              <label>Red Neuronal (temp/hum)</label>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#60a5fa', marginTop: 4 }}>
                {predictWithNeuralNetwork(modeloNeural, {
                  temperatura: parseFloat(simular.temp),
                  humedad: parseFloat(simular.hum),
                  viento: parseFloat(simular.wind),
                  hora: 12,
                }).temperatura}°C / {predictWithNeuralNetwork(modeloNeural, {
                  temperatura: parseFloat(simular.temp),
                  humedad: parseFloat(simular.hum),
                  viento: parseFloat(simular.wind),
                  hora: 12,
                }).humedad}%
              </div>
            </div>
          )}
        </div>
        {whatifCluster && (
          <div className="whatif-result">
            <strong style={{ color: '#34d399' }}>KNN clasifica como: {NOMBRES_CLUSTER[whatifCluster.clase] || `Tipo ${whatifCluster.clase + 1}`}</strong>
            <span style={{ marginLeft: 16, fontSize: 12, color: '#94a3b8' }}>distancia: {whatifCluster.distanciaPromedio.toFixed(4)}</span>
          </div>
        )}
      </div>

      <div className="section-header" style={{ marginBottom: 12 }}>
        <h3 className="card-title" style={{ margin: 0 }}>Pronostico ({periodos} periodos)</h3>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="form-group" style={{ margin: 0, minWidth: 120 }}>
            <label style={{ fontSize: 11, color: '#94a3b8' }}>Periodos</label>
            <input className="form-input" type="range" min={1} max={24} value={periodos} onChange={e => setPeriodos(parseInt(e.target.value))} style={{ width: 100 }} />
            <span style={{ fontSize: 12, marginLeft: 6, color: '#fff' }}>{periodos}</span>
          </div>
          <button className="btn-secondary" style={{ fontSize: 11, padding: '4px 12px' }} onClick={() => setMostrarConfig(!mostrarConfig)}>
            {mostrarConfig ? 'Ocultar Umbrales' : 'Configurar Alertas'}
          </button>
        </div>
      </div>

      {mostrarConfig && (
        <div className="dashboard-card" style={{ marginBottom: 16 }}>
          <h3 className="card-title" style={{ fontSize: 13 }}>Configurar Umbrales de Alerta</h3>
          <div className="threshold-config">
            {[
              { key: 'temp', label: 'Temp max °C', min: 20, max: 50, step: 1 },
              { key: 'viento', label: 'Viento max km/h', min: 20, max: 80, step: 5 },
              { key: 'uv', label: 'UV max', min: 3, max: 15, step: 1 },
              { key: 'humMin', label: 'Humedad min %', min: 10, max: 60, step: 5 },
              { key: 'calidadAire', label: 'Calidad aire max', min: 50, max: 200, step: 10 },
              { key: 'presion', label: 'Presion min hPa', min: 960, max: 1020, step: 5 },
              { key: 'probLluvia', label: 'Prob lluvia min %', min: 30, max: 100, step: 5 },
            ].map(item => (
              <div key={item.key} className="threshold-item">
                <label>{item.label}</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="range" min={item.min} max={item.max} step={item.step}
                    value={umbrales[item.key]} onChange={e => setUmbrales(p => ({ ...p, [item.key]: parseFloat(e.target.value) }))} />
                  <span className="threshold-value">{umbrales[item.key]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="forecast-dual">
        <div className="dashboard-card">
          <h3 className="card-title" style={{ fontSize: 13, margin: 0 }}>Lineal Simple</h3>
          {tendenciaLineal.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={tendenciaLineal}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="periodo" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="temperatura" stroke="#f87171" strokeWidth={2} dot name="Temp °C" />
                <Line type="monotone" dataKey="humedad" stroke="#60a5fa" strokeWidth={2} dot name="Hum %" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: '#64748b', fontSize: 12 }}>Se necesitan mas datos</p>
          )}
        </div>
        <div className="dashboard-card">
          <h3 className="card-title" style={{ fontSize: 13, margin: 0 }}>Red Neuronal {rmseNeural !== null && <span style={{ fontWeight: 400, color: '#94a3b8' }}>(RMSE: {rmseNeural.toFixed(3)})</span>}</h3>
          {tendenciaNeural.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={tendenciaNeural}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="periodo" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="temperatura" stroke="#f87171" strokeWidth={2} dot name="Temp °C" />
                <Line type="monotone" dataKey="humedad" stroke="#60a5fa" strokeWidth={2} dot name="Hum %" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: '#64748b', fontSize: 12 }}>Se necesitan mas datos</p>
          )}
        </div>
      </div>

      <div className="dashboard-card">
        <h3 className="card-title">Recomendaciones {veredicto && `- ${ciudadHist || 'Ciudad actual'}`}</h3>
        <div className="recom-grid">
          {ultimo?.probabilidad_lluvia > umbrales.probLluvia && (
            <div className="recom-item">
              <span className="recom-icon">☂️</span>
              <span>Llevar paraguas - {ultimo.probabilidad_lluvia}% de lluvia</span>
            </div>
          )}
          {ultimo?.temperatura > umbrales.temp && (
            <div className="recom-item">
              <span className="recom-icon">💧</span>
              <span>Mantenerse hidratado - Temperatura elevada</span>
            </div>
          )}
          {ultimo?.radiacion_uv > umbrales.uv && (
            <div className="recom-item">
              <span className="recom-icon">🧴</span>
              <span>Usar protector solar - UV {ultimo.radiacion_uv}</span>
            </div>
          )}
          {ultimo?.viento > umbrales.viento && (
            <div className="recom-item">
              <span className="recom-icon">🏠</span>
              <span>Evitar actividades al aire libre - Vientos fuertes</span>
            </div>
          )}
          {(ultimo?.temperatura < 10) && (
            <div className="recom-item">
              <span className="recom-icon">🧥</span>
              <span>Abrigarse bien - Temperatura baja</span>
            </div>
          )}
          {ultimo?.calidad_aire > umbrales.calidadAire && (
            <div className="recom-item">
              <span className="recom-icon">😷</span>
              <span>Usar mascarilla - Calidad del aire regular</span>
            </div>
          )}
          {ultimo?.humedad < umbrales.humMin && (
            <div className="recom-item">
              <span className="recom-icon">💦</span>
              <span>Hidratarse - Ambiente muy seco</span>
            </div>
          )}
          {ultimo?.presion_atmosferica < umbrales.presion && (
            <div className="recom-item">
              <span className="recom-icon">🫁</span>
              <span>Presion baja - Posibles cambios climaticos</span>
            </div>
          )}
          {veredicto?.nivel === 'atipico' && (
            <div className="recom-item" style={{ borderLeft: '3px solid #f87171' }}>
              <span className="recom-icon">{'\u26A0\uFE0F'}</span>
              <span><strong>Clima atipico:</strong> Las condiciones actuales se desvian significativamente del patron historico de {ciudadHist}. Monitorear cambios constantemente.</span>
            </div>
          )}
          {veredicto && parseFloat(veredicto.desvTemp) > 1.5 && (
            <div className="recom-item" style={{ borderLeft: '3px solid #facc15' }}>
              <span className="recom-icon">{'\uD83C\uDF21\uFE0F'}</span>
              <span><strong>Tendencia al calentamiento:</strong> La temperatura actual esta {veredicto.difTemp}\u00B0C por encima del promedio historico ({veredicto.promTemp}\u00B0C). Considerar medidas de adaptacion.</span>
            </div>
          )}
          {veredicto && parseFloat(veredicto.desvHum) > 1.5 && (
            <div className="recom-item" style={{ borderLeft: '3px solid #60a5fa' }}>
              <span className="recom-icon">{'\uD83D\uDCA7'}</span>
              <span><strong>Humedad elevada:</strong> La humedad actual supera significativamente el promedio historico. Posible sensacion termica mas alta.</span>
            </div>
          )}
          {clasificacionKNN.clase !== null && NOMBRES_CLUSTER[clasificacionKNN.clase] === 'Tormentoso' && (
            <div className="recom-item" style={{ borderLeft: '3px solid #a78bfa' }}>
              <span className="recom-icon">{'\u26C8\uFE0F'}</span>
              <span><strong>Clasificado como Tormentoso:</strong> Segun KNN, el clima actual es similar a patrones de tormenta. Precaucion con actividades al aire libre.</span>
            </div>
          )}
          {clasificacionKNN.clase !== null && NOMBRES_CLUSTER[clasificacionKNN.clase] === 'Ventoso' && (
            <div className="recom-item" style={{ borderLeft: '3px solid #94a3b8' }}>
              <span className="recom-icon">{'\uD83D\uDCA8'}</span>
              <span><strong>Clasificado como Ventoso:</strong> Patron de vientos fuertes detectado por KNN. Asegurar objetos en exteriores.</span>
            </div>
          )}
          {tendenciaNeural.length > 0 && tendenciaNeural[tendenciaNeural.length - 1].temperatura > (ultimo?.temperatura || 0) + 2 && (
            <div className="recom-item" style={{ borderLeft: '3px solid #f87171' }}>
              <span className="recom-icon">{'\uD83D\uDD25'}</span>
              <span><strong>Alerta temprana RN:</strong> La red neuronal proyecta un aumento de +{Math.round((tendenciaNeural[tendenciaNeural.length - 1].temperatura - (ultimo?.temperatura || 0)) * 10) / 10}\u00B0C en {periodos} periodos. Prepararse para clima mas calido.</span>
            </div>
          )}
          {tendenciaLineal.length > 0 && Math.abs(parseFloat(pendienteLineal || 0)) > 0.5 && (
            <div className="recom-item" style={{ borderLeft: '3px solid #94a3b8' }}>
              <span className="recom-icon">{'\uD83D\uDCC8'}</span>
              <span><strong>Tendencia lineal marcada:</strong> Pendiente de {pendienteLineal}\u00B0C/periodo. La temperatura esta cambiando rapidamente en la direccion actual.</span>
            </div>
          )}
          {(!ultimo?.probabilidad_lluvia || ultimo.probabilidad_lluvia <= umbrales.probLluvia) &&
           (!ultimo?.temperatura || ultimo.temperatura <= umbrales.temp) &&
           (!ultimo?.radiacion_uv || ultimo.radiacion_uv <= umbrales.uv) &&
           (!ultimo?.viento || ultimo.viento <= umbrales.viento) &&
           (ultimo?.temperatura >= 10) &&
           (!ultimo?.calidad_aire || ultimo.calidad_aire <= umbrales.calidadAire) &&
           (ultimo?.humedad >= umbrales.humMin) &&
           (!ultimo?.presion_atmosferica || ultimo.presion_atmosferica >= umbrales.presion) &&
           (!veredicto || veredicto.nivel === 'normal') && (
            <div className="recom-item">
              <span className="recom-icon">✅</span>
              <span>Condiciones normales. Sin recomendaciones especiales.</span>
            </div>
          )}
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 8 }}>
        <h3 className="card-title" style={{ margin: 0, fontSize: 14 }}>Exportar Analisis</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-primary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={() => {
            if (datosEntrenamiento.length === 0) return
            const headers = 'temperatura,humedad,viento,lluvia,ciudad,fuente\n'
            const rows = datosEntrenamiento.slice(0, 5000).map(r =>
              `${r.temperatura ?? ''},${r.humedad ?? ''},${r.viento ?? ''},${r.lluvia ?? ''},"${r.ciudad || ''}","${r.historico ? 'historico' : 'tiempo_real'}"`
            ).join('\n')
            const blob = new Blob([headers + rows], { type: 'text/csv' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url; a.download = `datos_climaticos_${ciudadHist || 'general'}.csv`; a.click()
            URL.revokeObjectURL(url)
          }}>Descargar CSV</button>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={() => setMostrarReporte(!mostrarReporte)}>
            {mostrarReporte ? 'Ocultar' : 'Ver Resumen'}
          </button>
          <button className="btn-secondary" style={{ fontSize: 12, padding: '6px 14px' }} onClick={() => window.print()}>Imprimir</button>
        </div>
      </div>

      {mostrarReporte && (
        <div className="report-section">
          <h3 style={{ fontSize: 14, color: '#fff', margin: '0 0 8px' }}>{'\uD83D\uDCDD'} Resumen del Analisis Climatico</h3>
          <pre>
{`========================================
  ANALISIS CLIMATICO - PREDICCIONES
========================================
  Fecha: ${new Date().toLocaleDateString('es-EC')}
  Ciudad: ${ciudadHist || (ultimo?.ciudad || 'No especificada')}

  --- DATOS ---
  Registros totales: ${datosEntrenamiento.length}
  Fuente: ${fuenteEntrenamiento === 'ambos' ? 'Tiempo real + Historico' : fuenteEntrenamiento}
  Historicos cargados: ${historial.length}

  --- CLIMA ACTUAL ---
  Temperatura: ${ultimo?.temperatura ?? '---'} \u00B0C
  Humedad: ${ultimo?.humedad ?? '---'}%
  Viento: ${ultimo?.viento ?? '---'} km/h
  Prob. lluvia: ${ultimo?.probabilidad_lluvia ?? '---'}%

  --- RED NEURONAL ---
  RMSE: ${rmseNeural !== null ? rmseNeural.toFixed(4) : '---'}
  Epocas entrenadas: ${modeloNeural?.epocasEntrenadas ?? '---'}
  Error final: ${modeloNeural?.erroresPorEpoca?.length ? modeloNeural.erroresPorEpoca[modeloNeural.erroresPorEpoca.length - 1].toFixed(6) : '---'}

  --- KNN ---
  Clasificacion: ${clasificacionKNN.clase !== null ? (NOMBRES_CLUSTER[clasificacionKNN.clase] || `Tipo ${clasificacionKNN.clase + 1}`) : '---'}
  Distancia promedio: ${clasificacionKNN.distanciaPromedio !== null ? clasificacionKNN.distanciaPromedio.toFixed(4) : '---'}
  K-vecinos: ${knnK}

  --- TENDENCIAS (ultimos 30) ---
  Temperatura: ${tendencias.temp}
  Humedad: ${tendencias.hum}
  Viento: ${tendencias.viento}

  --- PRONOSTICO (${periodos} periodos) ---
  Lineal: ${tendenciaLineal.length > 0 ? `${tendenciaLineal[tendenciaLineal.length - 1].temperatura} \u00B0C (final)` : '---'}
  Red Neuronal: ${tendenciaNeural.length > 0 ? `${tendenciaNeural[tendenciaNeural.length - 1].temperatura} \u00B0C (final)` : '---'}

  --- VEREDICTO vs HISTORICO ---
  ${veredicto ? `Temp actual: ${ultimo.temperatura}\u00B0C vs historico ${veredicto.promTemp}\u00B0C (z=${veredicto.desvTemp})
  Hum actual: ${ultimo.humedad}% vs historico ${veredicto.promHum}% (z=${veredicto.desvHum})
  Diagnostico: ${veredicto.items.join(', ')}` : 'Cargue datos historicos para ver el veredicto.'}
  ${veredicto ? `Nivel: ${veredicto.nivel.toUpperCase()}` : ''}
========================================`}</pre>
        </div>
      )}
    </div>
  )
}

export default Predictions