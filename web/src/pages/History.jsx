import { useState, useMemo } from 'react'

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
  const [fechaInicio, setFechaInicio] = useState('')
  const [fechaFin, setFechaFin] = useState('')
  const [ciudadFiltro, setCiudadFiltro] = useState('')

  const ciudades = useMemo(() => {
    const set = new Set()
    registros.forEach(r => { if (r.ciudad) set.add(r.ciudad) })
    return [...set]
  }, [registros])

  const filtrados = useMemo(() => {
    let datos = [...registros]

    if (fechaInicio) {
      const start = new Date(fechaInicio)
      datos = datos.filter(r => r.timestamp && new Date(r.timestamp) >= start)
    }
    if (fechaFin) {
      const end = new Date(fechaFin)
      end.setHours(23, 59, 59)
      datos = datos.filter(r => r.timestamp && new Date(r.timestamp) <= end)
    }
    if (ciudadFiltro) {
      datos = datos.filter(r => r.ciudad === ciudadFiltro)
    }

    return datos.reverse()
  }, [registros, fechaInicio, fechaFin, ciudadFiltro])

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
        <div className="filter-group filter-actions">
          <button className="btn-export" onClick={exportCSV}>Exportar CSV</button>
          <span className="filter-count">{filtrados.length} registros</span>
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
              {filtrados.slice(0, 100).map((r, idx) => {
                let tempColor = '#cbd5e1'
                if (r.temperatura !== undefined) {
                  if (r.temperatura < 10) tempColor = '#60a5fa'
                  else if (r.temperatura <= 25) tempColor = '#34d399'
                  else tempColor = '#f87171'
                }
                return (
                  <tr key={r.id} className={idx === 0 ? 'row-recent' : ''}>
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
      </div>
    </div>
  )
}

export default History
