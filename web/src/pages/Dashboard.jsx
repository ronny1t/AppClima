import { useState, useEffect } from 'react'
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
function traducirCondicion(condicion) {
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
    'Sand': 'Arena',
    'Ash': 'Ceniza',
    'Squall': 'Chubasco',
    'Tornado': 'Tornado',
  }
  return traducciones[condicion] || condicion || '--'
}

function Dashboard({ registros }) {
  const ultimo = registros.length > 0 ? registros[registros.length - 1] : null
  const ultimos20 = registros.slice(-20)

  const tempActual = ultimo?.temperatura
  let colorFondo = '#1e293b'
  if (tempActual !== undefined && tempActual !== null) {
    if (tempActual < 15) colorFondo = '#1e3a5f'
    else if (tempActual < 25) colorFondo = '#5f4a1e'
    else colorFondo = '#5f2a1e'
  }

  const cards = [
    { key: 'temperatura', label: 'Temperatura', valor: ultimo?.temperatura, unidad: '°C', icon: '🌡️', color: '#f87171' },
    { key: 'sensacion', label: 'Sensacion Termica', valor: ultimo?.sensacion_termica, unidad: '°C', icon: '🌡️', color: '#fb923c' },
    { key: 'humedad', label: 'Humedad', valor: ultimo?.humedad, unidad: '%', icon: '💧', color: '#60a5fa' },
    { key: 'viento', label: 'Viento', valor: ultimo?.viento, unidad: 'km/h', icon: '💨', color: '#a78bfa' },
    { key: 'presion', label: 'Presion Atmosferica', valor: ultimo?.presion_atmosferica, unidad: 'hPa', icon: '🌬️', color: '#34d399' },
    { key: 'uv', label: 'Radiacion UV', valor: ultimo?.radiacion_uv, unidad: '', icon: '☀️', color: '#facc15' },
    { key: 'lluvia', label: 'Lluvia', valor: ultimo?.lluvia, unidad: 'mm', icon: '🌧️', color: '#38bdf8' },
    { key: 'probLluvia', label: 'Prob. Lluvia', valor: ultimo?.probabilidad_lluvia, unidad: '%', icon: '☔', color: '#818cf8' },
    { key: 'condicion', label: 'Condicion', valor: traducirCondicion(ultimo?.condicion_climatica), unidad: '', icon: '⛅', color: '#cbd5e1', esTexto: true },
    { key: 'ciudad', label: 'Ubicacion', valor: ultimo?.ciudad, unidad: '', icon: '📍', color: '#f472b6', esTexto: true },
  ]

  return (
    <div className="page-content">
      {ultimo && (
        <div className="city-banner" style={{ background: colorFondo }}>
          <div className="city-banner-info">
            <h2>{ultimo.ciudad || 'Ciudad desconocida'}</h2>
            <p className="city-desc">{ultimo.descripcion || 'Sin descripcion'}</p>
            <p className="city-condition">{traducirCondicion(ultimo.condicion_climatica)}</p>
          </div>
          <div className="city-banner-temp">
            <span className="city-temp-value">{ultimo.temperatura !== undefined ? ultimo.temperatura : '--'}°C</span>
            {ultimo.sensacion_termica !== undefined && (
              <span className="city-feels">Sensacion termica: {ultimo.sensacion_termica}°C</span>
            )}
          </div>
          {ultimo.fotoUrl && (
            <div className="city-banner-photo">
              <img src={ultimo.fotoUrl} alt="Cielo" />
            </div>
          )}
        </div>
      )}

      <div className="cards-grid">
        {cards.map(c => (
          <Card
            key={c.key}
            icon={c.icon}
            label={c.label}
            valor={c.valor}
            unidad={c.unidad}
            color={c.color}
            esTexto={c.esTexto}
          />
        ))}
      </div>

      <div className="charts-row">
        <ChartCard titulo="Temperatura (°C)">
          <LineChart data={ultimos20}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="hora" stroke="#64748b" tick={{ fontSize: 11 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad ? `${payload[0].payload.ciudad} - ${label}` : label} />
            <Line type="monotone" dataKey="temperatura" stroke="#f87171" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartCard>
        <ChartCard titulo="Humedad (%)">
          <AreaChart data={ultimos20}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="hora" stroke="#64748b" tick={{ fontSize: 11 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad ? `${payload[0].payload.ciudad} - ${label}` : label} />
            <Area type="monotone" dataKey="humedad" stroke="#60a5fa" fill="#1d4ed8" fillOpacity={0.3} />
          </AreaChart>
        </ChartCard>
        <ChartCard titulo="Lluvia (mm)">
          <BarChart data={ultimos20}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="hora" stroke="#64748b" tick={{ fontSize: 11 }} />
            <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} labelFormatter={(label, payload) => payload?.[0]?.payload?.ciudad ? `${payload[0].payload.ciudad} - ${label}` : label} />
            <Bar dataKey="lluvia" fill="#34d399" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>
      </div>
    </div>
  )
}

function Card({ icon, label, valor, unidad, color, esTexto }) {
  const [pulse, setPulse] = useState(false)

  useEffect(() => {
    if (valor === undefined || valor === null || esTexto) return
    const t1 = setTimeout(() => setPulse(true), 0)
    const t2 = setTimeout(() => setPulse(false), 600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [valor, esTexto])

  return (
    <div className={`metric-card ${pulse ? 'pulse' : ''}`}>
      <div className="metric-icon" style={{ background: `${color}22` }}>{icon}</div>
      <div className="metric-body">
        <p className="metric-label">{label}</p>
        <p className="metric-value" style={{ color }}>
          {valor !== undefined && valor !== null ? valor : '--'}
          {unidad && <span className="metric-unit"> {unidad}</span>}
        </p>
      </div>
    </div>
  )
}

function ChartCard({ titulo, children }) {
  return (
    <div className="chart-card">
      <h3 className="chart-title">{titulo}</h3>
      <ResponsiveContainer width="100%" height={200}>
        {children}
      </ResponsiveContainer>
    </div>
  )
}

export default Dashboard
