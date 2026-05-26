import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

function Predictions({ registros }) {
  const ultimo = registros.length > 0 ? registros[registros.length - 1] : null
  const ultimos30 = registros.slice(-30)

  const alertas = useMemo(() => {
    const result = []
    if (!ultimo) return result

    if (ultimo.humedad > 90 && ultimo.lluvia > 10) {
      result.push({
        nivel: 'peligro',
        icon: '⛈️',
        titulo: 'Tormenta',
        descripcion: 'Alta probabilidad de tormenta electrica',
        recom: 'Evita salir y desconecta aparatos electronicos',
      })
    }

    if (ultimo.temperatura > 32) {
      result.push({
        nivel: 'peligro',
        icon: '🔥',
        titulo: 'Ola de Calor',
        descripcion: 'Temperatura superior a 32°C',
        recom: 'Mantenerse hidratado y evitar el sol directo',
      })
    }

    if (ultimo.viento > 40) {
      result.push({
        nivel: 'advertencia',
        icon: '💨',
        titulo: 'Vientos Fuertes',
        descripcion: `Viento de ${ultimo.viento} km/h`,
        recom: 'Asegurar objetos sueltos en exteriores',
      })
    }

    if (ultimo.radiacion_uv > 8) {
      result.push({
        nivel: 'advertencia',
        icon: '☀️',
        titulo: 'Radiacion UV Peligrosa',
        descripcion: `Indice UV ${ultimo.radiacion_uv}`,
        recom: 'Usar protector solar y evitar exposicion prolongada',
      })
    }

    if (ultimo.humedad < 30) {
      result.push({
        nivel: 'precaucion',
        icon: '🏜️',
        titulo: 'Ambiente Seco',
        descripcion: `Humedad del ${ultimo.humedad}%`,
        recom: 'Hidratarse con frecuencia',
      })
    }

    if (ultimo.calidad_aire > 100) {
      result.push({
        nivel: 'advertencia',
        icon: '😷',
        titulo: 'Mala Calidad del Aire',
        descripcion: `Indice ${ultimo.calidad_aire}`,
        recom: 'Usar mascarilla en exteriores',
      })
    }

    if (ultimo.presion_atmosferica < 1000) {
      result.push({
        nivel: 'precaucion',
        icon: '🌀',
        titulo: 'Presion Baja',
        descripcion: `${ultimo.presion_atmosferica} hPa`,
        recom: 'Posible inestabilidad climatica',
      })
    }

    if (ultimo.probabilidad_lluvia > 70) {
      result.push({
        nivel: 'advertencia',
        icon: '☔',
        titulo: 'Lluvia Probable',
        descripcion: `${ultimo.probabilidad_lluvia}% de probabilidad`,
        recom: 'Llevar paraguas',
      })
    }

    return result
  }, [ultimo])

  const tendencias = useMemo(() => {
    const n = ultimos30.length
    if (n < 3) return { temp: 'estable', hum: 'estable', viento: 'estable' }

    const temps = ultimos30.map(r => r.temperatura).filter(v => v !== undefined)
    const hums = ultimos30.map(r => r.humedad).filter(v => v !== undefined)
    const winds = ultimos30.map(r => r.viento).filter(v => v !== undefined)

    const calcTendencia = (arr) => {
      if (arr.length < 3) return 'estable'
      const mitad = Math.floor(arr.length / 2)
      const primeraMitad = arr.slice(0, mitad).reduce((a, b) => a + b, 0) / mitad
      const segundaMitad = arr.slice(mitad).reduce((a, b) => a + b, 0) / (arr.length - mitad)
      const dif = segundaMitad - primeraMitad
      if (dif > 0.5) return 'subiendo'
      if (dif < -0.5) return 'bajando'
      return 'estable'
    }

    return {
      temp: calcTendencia(temps),
      hum: calcTendencia(hums),
      viento: calcTendencia(winds),
    }
  }, [ultimos30])

  const tendenciaFutura = useMemo(() => {
    if (registros.length < 5) return []

    const temps = registros.map(r => r.temperatura).filter(v => v !== undefined)
    if (temps.length < 3) return []

    const ultimosTemps = temps.slice(-5)
    const pendiente = (ultimosTemps[ultimosTemps.length - 1] - ultimosTemps[0]) / ultimosTemps.length

    const data = []
    for (let i = 1; i <= 6; i++) {
      const valorEstimado = ultimosTemps[ultimosTemps.length - 1] + pendiente * i
      data.push({
        periodo: `t+${i}`,
        temperatura: Math.round(valorEstimado * 10) / 10,
        humedad: Math.round((ultimo?.humedad || 50) + pendiente * i * 0.5 * 10) / 10,
      })
    }

    return data
  }, [registros, ultimo])

  const tendenciaIcon = {
    subiendo: '↑',
    bajando: '↓',
    estable: '→',
  }

  const tendenciaColor = {
    subiendo: '#f87171',
    bajando: '#60a5fa',
    estable: '#94a3b8',
  }

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Predicciones Climaticas</h3>
      </div>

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
            <div className="trend-item">
              <span className="trend-label">Temperatura</span>
              <span className="trend-value" style={{ color: tendenciaColor[tendencias.temp] }}>
                {tendenciaIcon[tendencias.temp]} {tendencias.temp === 'subiendo' ? 'Subiendo' : tendencias.temp === 'bajando' ? 'Bajando' : 'Estable'}
              </span>
            </div>
            <div className="trend-item">
              <span className="trend-label">Humedad</span>
              <span className="trend-value" style={{ color: tendenciaColor[tendencias.hum] }}>
                {tendenciaIcon[tendencias.hum]} {tendencias.hum === 'subiendo' ? 'Subiendo' : tendencias.hum === 'bajando' ? 'Bajando' : 'Estable'}
              </span>
            </div>
            <div className="trend-item">
              <span className="trend-label">Viento</span>
              <span className="trend-value" style={{ color: tendenciaColor[tendencias.viento] }}>
                {tendenciaIcon[tendencias.viento]} {tendencias.viento === 'subiendo' ? 'Subiendo' : tendencias.viento === 'bajando' ? 'Bajando' : 'Estable'}
              </span>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <h3 className="card-title">Pronostico Estimado (6 periodos)</h3>
          {tendenciaFutura.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={tendenciaFutura}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="periodo" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: 'none', color: 'white' }} />
                <Line type="monotone" dataKey="temperatura" stroke="#f87171" strokeWidth={2} dot name="Temp °C" />
                <Line type="monotone" dataKey="humedad" stroke="#60a5fa" strokeWidth={2} dot name="Hum %" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p style={{ color: '#64748b', fontSize: 13 }}>Se necesitan mas datos para generar pronostico</p>
          )}
        </div>
      </div>

      <div className="dashboard-card">
        <h3 className="card-title">Recomendaciones</h3>
        <div className="recom-grid">
          {ultimo?.probabilidad_lluvia > 50 && (
            <div className="recom-item">
              <span className="recom-icon">☂️</span>
              <span>Llevar paraguas - {ultimo.probabilidad_lluvia}% de lluvia</span>
            </div>
          )}
          {ultimo?.temperatura > 30 && (
            <div className="recom-item">
              <span className="recom-icon">💧</span>
              <span>Mantenerse hidratado - Temperatura elevada</span>
            </div>
          )}
          {ultimo?.radiacion_uv > 6 && (
            <div className="recom-item">
              <span className="recom-icon">🧴</span>
              <span>Usar protector solar - UV {ultimo.radiacion_uv}</span>
            </div>
          )}
          {ultimo?.viento > 30 && (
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
          {ultimo?.calidad_aire > 80 && (
            <div className="recom-item">
              <span className="recom-icon">😷</span>
              <span>Usar mascarilla - Calidad del aire regular</span>
            </div>
          )}
          {ultimo?.humedad < 30 && (
            <div className="recom-item">
              <span className="recom-icon">💦</span>
              <span>Hidratarse - Ambiente muy seco</span>
            </div>
          )}
          {ultimo?.presion_atmosferica < 1005 && (
            <div className="recom-item">
              <span className="recom-icon">🫁</span>
              <span>Presion baja - Posibles cambios climaticos</span>
            </div>
          )}
          {(!ultimo?.probabilidad_lluvia || ultimo.probabilidad_lluvia <= 50) &&
           (!ultimo?.temperatura || ultimo.temperatura <= 30) &&
           (!ultimo?.radiacion_uv || ultimo.radiacion_uv <= 6) &&
           (!ultimo?.viento || ultimo.viento <= 30) &&
           (ultimo?.temperatura >= 10) &&
           (!ultimo?.calidad_aire || ultimo.calidad_aire <= 80) &&
           (ultimo?.humedad >= 30) &&
           (!ultimo?.presion_atmosferica || ultimo.presion_atmosferica >= 1005) && (
            <div className="recom-item">
              <span className="recom-icon">✅</span>
              <span>Condiciones normales. Sin recomendaciones especiales.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Predictions
