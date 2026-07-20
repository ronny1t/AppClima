import { useState, useMemo } from 'react'
import { obtenerHistorialOpenMeteo, geocodeCityNominatim } from '../utils/meteo'

const traducirCondicion = (condicion) => {
  const traducciones = {
    'Clear': 'Despejado',
    'Clouds': 'Nublado',
    'Rain': 'Lluvia',
    'Drizzle': 'Llovizna',
    'Thunderstorm': 'Tormenta',
    'Snow': 'Nieve',
    'Mist': 'Neblina',
    'Fog': 'Niebla',
    'Haze': 'Bruma',
    'Dust': 'Polvo',
    'Smoke': 'Humo',
    'Tornado': 'Tornado',
  }
  return traducciones[condicion] || condicion || '--'
}

function History({ registros }) {
  const [vista, setVista] = useState('real')
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [ciudadFiltro, setCiudadFiltro] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [ciudadHist, setCiudadHist] = useState('')
  const [historial, setHistorial] = useState([])
  const [cargandoHist, setCargandoHist] = useState(false)
  const [errorHist, setErrorHist] = useState('')
  const [limite, setLimite] = useState(50)

  const datosVista = useMemo(() => {
    if (vista === 'real') return registros
    return historial
  }, [vista, registros, historial])

  const ciudades = useMemo(() => {
    const set = new Set()
    datosVista.forEach(r => { if (r.ciudad) set.add(r.ciudad) })
    return [...set]
  }, [datosVista])

  const handleCargarHistorial = async () => {
    if (!ciudadHist.trim()) return
    setCargandoHist(true)
    setErrorHist('')
    try {
      const coords = await geocodeCityNominatim(ciudadHist)
      if (!coords) { setErrorHist('Ciudad no encontrada'); setCargandoHist(false); return }
      const data = await obtenerHistorialOpenMeteo(coords.lat, coords.lon, 90)
      if (data.length === 0) { setErrorHist('No se pudieron obtener datos historicos'); setCargandoHist(false); return }
      setHistorial(data.map((r, i) => ({
        ...r,
        ciudad: ciudadHist.trim(),
        hora: r.hora || '',
        id: `hist_${i}`,
        timestamp: new Date().getTime() - (data.length - i) * 3600000,
        timestampMs: new Date().getTime() - (data.length - i) * 3600000,
        condicion_climatica: r.temperatura > 25 ? 'Clear' : r.lluvia > 0 ? 'Rain' : 'Clouds',
        descripcion: r.temperatura > 25 ? 'Calido' : r.lluvia > 0 ? 'Lluvioso' : 'Nublado',
        sensacion_termica: r.temperatura,
        presion_atmosferica: 1013,
        radiacion_uv: 5,
        calidad_aire: 50,
        probabilidad_lluvia: r.lluvia > 0 ? 80 : 10,
        historico: true,
      })))
    } catch {
      setErrorHist('Error al cargar datos historicos')
    }
    setCargandoHist(false)
  }

  const filtrados = useMemo(() => {
    let datos = [...datosVista]

    if (fechaInicio) {
      const start = new Date(fechaInicio)
      datos = datos.filter(r => {
        const ts = r.timestampMs || (r.timestamp?.toDate ? r.timestamp.toDate().getTime() : r.timestamp)
        return ts && new Date(ts) >= start
      })
    }
    if (fechaFin) {
      const end = new Date(fechaFin)
      end.setHours(23, 59, 59)
      datos = datos.filter(r => {
        const ts = r.timestampMs || (r.timestamp?.toDate ? r.timestamp.toDate().getTime() : r.timestamp)
        return ts && new Date(ts) <= end
      })
    }
    if (ciudadFiltro) {
      datos = datos.filter(r => r.ciudad === ciudadFiltro)
    }
    if (busqueda.trim()) {
      const q = busqueda.trim().toLowerCase()
      datos = datos.filter(r =>
        (r.ciudad && r.ciudad.toLowerCase().includes(q)) ||
        (r.condicion_climatica && r.condicion_climatica.toLowerCase().includes(q)) ||
        (r.descripcion && r.descripcion.toLowerCase().includes(q)) ||
        (r.hora && r.hora.includes(q)) ||
        (r.temperatura !== undefined && r.temperatura.toString().includes(q))
      )
    }

    return datos.reverse()
  }, [datosVista, fechaInicio, fechaFin, ciudadFiltro, busqueda])

  const exportCSV = () => {
    const headers = ['Hora', 'Ciudad', 'Temperatura', 'Humedad', 'Viento', 'Lluvia', 'Sensacion Termica', 'Presion', 'UV', 'Calidad Aire', 'Prob. Lluvia', 'Condicion']
    const rows = filtrados.map(r => [
      r.hora || '',
      r.ciudad || '',
      r.temperatura ?? '',
      r.humedad ?? '',
      r.viento ?? '',
      r.lluvia ?? '',
      r.sensacion_termica ?? '',
      r.presion_atmosferica ?? '',
      r.radiacion_uv ?? '',
      r.calidad_aire ?? '',
      r.probabilidad_lluvia ?? '',
      r.condicion_climatica || '',
    ])
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'datos_meteorologicos.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-content">
      <div className="section-header" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`btn-${vista === 'real' ? 'primary' : 'secondary'}`}
            style={{ fontSize: 12, padding: '6px 16px' }}
            onClick={() => setVista('real')}>
            {'\uD83D\uDCF1'} Tiempo Real
          </button>
          <button className={`btn-${vista === 'historico' ? 'primary' : 'secondary'}`}
            style={{ fontSize: 12, padding: '6px 16px' }}
            onClick={() => setVista('historico')}>
            {'\uD83D\uDCC6'} Histórico
          </button>
        </div>
        <span className="filter-count">{filtrados.length} registros</span>
      </div>

      {vista === 'historico' && (
        <div className="dashboard-card" style={{ marginBottom: 16 }}>
          <h3 className="card-title" style={{ fontSize: 13 }}>Cargar datos historicos desde Open-Meteo</h3>
          <div className="form-row" style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ flex: 1, minWidth: 200 }}>
              <label>Ciudad</label>
              <input className="form-input" value={ciudadHist} onChange={e => setCiudadHist(e.target.value)}
                placeholder="Ej: Riobamba" onKeyDown={e => e.key === 'Enter' && handleCargarHistorial()} />
            </div>
            <button className="btn-primary" onClick={handleCargarHistorial} disabled={cargandoHist}>
              {cargandoHist ? 'Cargando...' : 'Cargar Histórico'}
            </button>
          </div>
          {cargandoHist && <div className="spinner-overlay"><div className="spinner" /> Cargando datos historicos...</div>}
          {errorHist && <p style={{ color: '#f87171', marginTop: 8, fontSize: 13 }}>{errorHist}</p>}
          {historial.length > 0 && (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ color: '#34d399', fontSize: 13 }}>{historial.length} registros historicos cargados</span>
              <button className="btn-secondary" style={{ fontSize: 12, padding: '4px 12px' }}
                onClick={() => { setHistorial([]); setCiudadHist(''); setErrorHist('') }}>
                Limpiar
              </button>
            </div>
          )}
        </div>
      )}

      <div className="filters-bar">
        <div className="filter-group">
          <label>Fecha inicio</label>
          <input type="date" className="filter-input" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Fecha fin</label>
          <input type="date" className="filter-input" value={fechaFin} onChange={e => setFechaFin(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Ciudad</label>
          <select className="filter-input" value={ciudadFiltro} onChange={e => setCiudadFiltro(e.target.value)}>
            <option value="">Todas</option>
            {ciudades.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Buscar</label>
          <input type="text" className="filter-input" placeholder="Ciudad, condicion, temp..." value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        </div>
        <div className="filter-group filter-actions">
          <button className="btn-export" onClick={exportCSV}>Exportar CSV</button>
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Ciudad</th>
                <th>Temp °C</th>
                <th>Hum %</th>
                <th>Viento</th>
                <th>Lluvia</th>
                <th>Sensacion</th>
                <th>Presion</th>
                <th>UV</th>
                <th>Prob Lluvia</th>
                <th>Condicion</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.slice(0, limite).map((r, idx) => {
                let tempColor = '#cbd5e1'
                if (r.temperatura !== undefined) {
                  if (r.temperatura < 10) tempColor = '#60a5fa'
                  else if (r.temperatura <= 25) tempColor = '#34d399'
                  else tempColor = '#f87171'
                }
                return (
                  <tr key={r.id || idx} className={idx === 0 && vista === 'real' ? 'row-recent' : ''}>
                    <td>{r.hora}</td>
                    <td>{r.ciudad || '--'}</td>
                    <td style={{ color: tempColor }}>{r.temperatura !== undefined ? r.temperatura : '--'}</td>
                    <td>{r.humedad !== undefined ? r.humedad : '--'}</td>
                    <td>{r.viento !== undefined ? r.viento : '--'}</td>
                    <td>{r.lluvia !== undefined ? r.lluvia : '--'}</td>
                    <td>{r.sensacion_termica !== undefined ? r.sensacion_termica : '--'}</td>
                    <td>{r.presion_atmosferica !== undefined ? r.presion_atmosferica : '--'}</td>
                    <td>{r.radiacion_uv !== undefined ? r.radiacion_uv : '--'}</td>
                    <td>{r.probabilidad_lluvia !== undefined ? r.probabilidad_lluvia + '%' : '--'}</td>
                    <td>{traducirCondicion(r.condicion_climatica)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {filtrados.length > limite && (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <button className="btn-secondary" onClick={() => setLimite(p => p + 50)}>
              Cargar mas ({filtrados.length - limite} restantes)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default History
