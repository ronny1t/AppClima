export function mapFirebaseData(raw) {
  const timestamp = raw.timestamp
  return {
    id: raw.id,
    ...raw,
    temperatura: raw.temperature,
    humedad: raw.humidity,
    viento: raw.windSpeed,
    lluvia: raw.rain,
    sensacion_termica: raw.feelsLike,
    presion_atmosferica: raw.pressure,
    radiacion_uv: raw.uvIndex,
    calidad_aire: raw.airQuality,
    probabilidad_lluvia: raw.rainProbability,
    condicion_climatica: raw.condition,
    hora: timestamp
      ? new Date(timestamp).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : '',
  }
}

export function getTempColor(temp) {
  if (temp === undefined || temp === null) return '#cbd5e1'
  if (temp < 10) return '#60a5fa'
  if (temp <= 25) return '#34d399'
  return '#f87171'
}

export function getCityBannerColor(temp) {
  if (temp === undefined || temp === null) return '#1e293b'
  if (temp < 15) return '#1e3a5f'
  if (temp < 25) return '#5f4a1e'
  return '#5f2a1e'
}

export function getMarkerColor(temp) {
  if (temp === undefined || temp === null) return '#64748b'
  if (temp < 15) return '#3b82f6'
  if (temp < 25) return '#22c55e'
  return '#ef4444'
}

export function isOnline(ultimaConexion, ahora) {
  if (!ultimaConexion) return false
  const ts = ultimaConexion.toMillis?.() || ultimaConexion
  return (ahora - ts) < 60000
}

export function calcCorrelation(x, y) {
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

export function determinarRol(cantidadUsuarios) {
  return cantidadUsuarios === 0 ? 'admin' : 'usuario'
}

export function checkAlertTrigger(valorActual, condicion, umbral) {
  const u = parseFloat(umbral)
  if (condicion === 'mayor') return valorActual > u
  if (condicion === 'menor') return valorActual < u
  if (condicion === 'igual') return valorActual === u
  return false
}

export function evaluatePredictions(ultimo) {
  const alertas = []
  if (!ultimo) return alertas

  if (ultimo.humedad > 90 && ultimo.lluvia > 10) {
    alertas.push({
      nivel: 'peligro',
      icon: '⛈️',
      titulo: 'Tormenta',
      descripcion: 'Alta probabilidad de tormenta electrica',
      recom: 'Evita salir y desconecta aparatos electronicos',
    })
  }

  if (ultimo.temperatura > 32) {
    alertas.push({
      nivel: 'peligro',
      icon: '🔥',
      titulo: 'Ola de Calor',
      descripcion: 'Temperatura superior a 32°C',
      recom: 'Mantenerse hidratado y evitar el sol directo',
    })
  }

  if (ultimo.viento > 40) {
    alertas.push({
      nivel: 'advertencia',
      icon: '💨',
      titulo: 'Vientos Fuertes',
      descripcion: `Viento de ${ultimo.viento} km/h`,
      recom: 'Asegurar objetos sueltos en exteriores',
    })
  }

  if (ultimo.radiacion_uv > 8) {
    alertas.push({
      nivel: 'advertencia',
      icon: '☀️',
      titulo: 'Radiacion UV Peligrosa',
      descripcion: `Indice UV ${ultimo.radiacion_uv}`,
      recom: 'Usar protector solar y evitar exposicion prolongada',
    })
  }

  if (ultimo.humedad < 30) {
    alertas.push({
      nivel: 'precaucion',
      icon: '🏜️',
      titulo: 'Ambiente Seco',
      descripcion: `Humedad del ${ultimo.humedad}%`,
      recom: 'Hidratarse con frecuencia',
    })
  }

  if (ultimo.calidad_aire > 100) {
    alertas.push({
      nivel: 'advertencia',
      icon: '😷',
      titulo: 'Mala Calidad del Aire',
      descripcion: `Indice ${ultimo.calidad_aire}`,
      recom: 'Usar mascarilla en exteriores',
    })
  }

  if (ultimo.presion_atmosferica < 1000) {
    alertas.push({
      nivel: 'precaucion',
      icon: '🌀',
      titulo: 'Presion Baja',
      descripcion: `${ultimo.presion_atmosferica} hPa`,
      recom: 'Posible inestabilidad climatica',
    })
  }

  if (ultimo.probabilidad_lluvia > 70) {
    alertas.push({
      nivel: 'advertencia',
      icon: '☔',
      titulo: 'Lluvia Probable',
      descripcion: `${ultimo.probabilidad_lluvia}% de probabilidad`,
      recom: 'Llevar paraguas',
    })
  }

  return alertas
}

export function calcTendencia(arr) {
  if (arr.length < 3) return 'estable'
  const mitad = Math.floor(arr.length / 2)
  const primeraMitad = arr.slice(0, mitad).reduce((a, b) => a + b, 0) / mitad
  const segundaMitad = arr.slice(mitad).reduce((a, b) => a + b, 0) / (arr.length - mitad)
  const dif = segundaMitad - primeraMitad
  if (dif > 0.5) return 'subiendo'
  if (dif < -0.5) return 'bajando'
  return 'estable'
}

export function formatCSV(registros) {
  const headers = ['Hora', 'Ciudad', 'Temperatura', 'Humedad', 'Viento', 'Lluvia', 'Sensacion Termica', 'Presion', 'UV', 'Calidad Aire', 'Prob. Lluvia', 'Condicion']
  const rows = registros.map(r => [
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
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
}

export function getRegistrosHoy(registros) {
  const hoy = new Date().toDateString()
  return registros.filter(r => {
    if (!r.timestamp) return false
    return new Date(r.timestamp).toDateString() === hoy
  })
}

export function calcPromedio(arr) {
  if (arr.length === 0) return null
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

export function getCiudadMasActiva(registros) {
  const conteo = {}
  registros.forEach(r => {
    if (r.ciudad) conteo[r.ciudad] = (conteo[r.ciudad] || 0) + 1
  })
  let top = null
  let max = 0
  Object.entries(conteo).forEach(([ciudad, count]) => {
    if (count > max) { top = ciudad; max = count }
  })
  return top
}

export function generateTrendForecast(registros, pasos = 6) {
  if (registros.length < 5) return []

  const temps = registros.map(r => r.temperatura).filter(v => v !== undefined)
  if (temps.length < 3) return []

  const ultimosTemps = temps.slice(-5)
  const pendiente = (ultimosTemps[ultimosTemps.length - 1] - ultimosTemps[0]) / ultimosTemps.length
  const ultimoReg = registros[registros.length - 1]
  const ultimaHum = ultimoReg?.humedad || 50

  const data = []
  for (let i = 1; i <= pasos; i++) {
    data.push({
      periodo: `t+${i}`,
      temperatura: Math.round((ultimosTemps[ultimosTemps.length - 1] + pendiente * i) * 10) / 10,
      humedad: Math.round((ultimaHum + pendiente * i * 0.5) * 10) / 10,
    })
  }
  return data
}

export function validateRegisterForm({ email, password, confirmPassword }) {
  if (!email || !password || !confirmPassword) return 'Completa todos los campos'
  if (password !== confirmPassword) return 'Las contraseñas no coinciden'
  if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres'
  if (!email.includes('@')) return 'Correo invalido'
  return null
}
