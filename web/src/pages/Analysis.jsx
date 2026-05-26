import { useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, ScatterChart, Scatter,
  ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts'

function Analysis({ registros }) {
  const ultimos50 = registros.slice(-50)

  const promediosDiarios = useMemo(() => {
    const dias = {}
    registros.forEach(r => {
      if (!r.timestamp) return
      const d = new Date(r.timestamp).toLocaleDateString('es-EC')
      if (!dias[d]) dias[d] = { dia: d, temps: [], hums: [], rains: [], winds: [], count: 0 }
      if (r.temperatura !== undefined) dias[d].temps.push(r.temperatura)
      if (r.humedad !== undefined) dias[d].hums.push(r.humedad)
      if (r.lluvia !== undefined) dias[d].rains.push(r.lluvia)
      if (r.viento !== undefined) dias[d].winds.push(r.viento)
      dias[d].count++
    })
    return Object.values(dias).map(d => ({
      dia: d.dia,
      tempProm: d.temps.length ? (d.temps.reduce((a, b) => a + b, 0) / d.temps.length).toFixed(1) : 0,
      humProm: d.hums.length ? (d.hums.reduce((a, b) => a + b, 0) / d.hums.length).toFixed(1) : 0,
      lluviaTotal: d.rains.length ? d.rains.reduce((a, b) => a + b, 0).toFixed(1) : 0,
      vientoProm: d.winds.length ? (d.winds.reduce((a, b) => a + b, 0) / d.winds.length).toFixed(1) : 0,
    }))
  }, [registros])

  const scatterTempHum = useMemo(() => {
    return ultimos50.map(r => ({
      temperatura: r.temperatura,
      humedad: r.humedad,
      ciudad: r.ciudad,
      hora: r.hora
    })).filter(r => r.temperatura !== undefined && r.humedad !== undefined)
  }, [ultimos50])

  const scatterUVTemp = useMemo(() => {
    return ultimos50.map(r => ({
      temperatura: r.temperatura,
      uv: r.radiacion_uv,
      ciudad: r.ciudad,
      hora: r.hora
    })).filter(r => r.temperatura !== undefined && r.uv !== undefined)
  }, [ultimos50])

  const scatterVientoLluvia = useMemo(() => {
    return ultimos50.map(r => ({
      viento: r.viento,
      lluvia: r.lluvia,
      ciudad: r.ciudad,
      hora: r.hora
    })).filter(r => r.viento !== undefined && r.lluvia !== undefined)
  }, [ultimos50])

  const chartCardStyle = { background: '#1e293b', borderRadius: '12px', padding: '18px', marginBottom: '16px' }
  const chartTitleStyle = { fontSize: '13px', color: '#94a3b8', margin: '0 0 14px' }

  return (
    <div className="page-content">
      <div className="charts-row">
        <div style={chartCardStyle}>
          <h3 style={chartTitleStyle}>Temperatura vs Humedad</h3>
          <ResponsiveContainer width="100%" height={250}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="temperatura" name="Temperatura" unit="°C" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis dataKey="humedad" name="Humedad" unit="%" stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} formatter={(value, name) => [value, name]} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad || ''} />
              <Scatter data={scatterTempHum} fill="#60a5fa" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <div style={chartCardStyle}>
          <h3 style={chartTitleStyle}>Viento vs Lluvia</h3>
          <ResponsiveContainer width="100%" height={250}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="viento" name="Viento" unit="km/h" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis dataKey="lluvia" name="Lluvia" unit="mm" stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} formatter={(value, name) => [value, name]} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad || ''} />
              <Scatter data={scatterVientoLluvia} fill="#34d399" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="charts-row">
        <div style={chartCardStyle}>
          <h3 style={chartTitleStyle}>Radiacion UV vs Temperatura</h3>
          <ResponsiveContainer width="100%" height={250}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="temperatura" name="Temperatura" unit="°C" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis dataKey="uv" name="UV" stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} formatter={(value, name) => [value, name]} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad || ''} />
              <Scatter data={scatterUVTemp} fill="#facc15" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <div style={chartCardStyle}>
          <h3 style={chartTitleStyle}>Promedios Diarios</h3>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={promediosDiarios}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="dia" stroke="#64748b" tick={{ fontSize: 10 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
              <Legend />
              <Bar dataKey="lluviaTotal" fill="#34d399" name="Lluvia (mm)" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="tempProm" stroke="#f87171" name="Temp °C" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="humProm" stroke="#60a5fa" name="Humedad %" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="stats-dia">
        <div className="stats-dia-card">
          <span className="stats-dia-label">Total registros</span>
          <span className="stats-dia-valor">{registros.length}</span>
        </div>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Rango temperatura</span>
          <span className="stats-dia-valor">
            {registros.length > 0
              ? `${Math.min(...registros.map(r => r.temperatura).filter(v => v !== undefined))}°C - ${Math.max(...registros.map(r => r.temperatura).filter(v => v !== undefined))}°C`
              : '--'}
          </span>
        </div>
        <div className="stats-dia-card">
          <span className="stats-dia-label">Correlacion temp/hum</span>
          <span className="stats-dia-valor">{calcCorrelation(scatterTempHum.map(r => r.temperatura), scatterTempHum.map(r => r.humedad)).toFixed(2)}</span>
        </div>
      </div>
    </div>
  )
}

function calcCorrelation(x, y) {
  const n = Math.min(x.length, y.length)
  if (n < 2) return 0
  const sumX = x.reduce((a, b) => a + b, 0)
  const sumY = y.reduce((a, b) => a + b, 0)
  const sumXY = x.slice(0, n).reduce((a, b, i) => a + b * y[i], 0)
  const sumX2 = x.reduce((a, b) => a + b * b, 0)
  const sumY2 = y.reduce((a, b) => a + b * b, 0)
  const num = n * sumXY - sumX * sumY
  const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY))
  return den === 0 ? 0 : num / den
}

export default Analysis
