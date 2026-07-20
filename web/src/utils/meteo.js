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

// ============================================
// K-MEANS CLUSTERING
// ============================================

function normalizar(valores) {
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min
  if (rango === 0) return valores.map(() => 0.5)
  return valores.map(v => (v - min) / rango)
}

function distanciaEuclidiana(a, b) {
  return Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0))
}

function generarEtiquetaCluster(centroide, nombres = ['temp', 'hum', 'viento']) {
  const etiquetas = []
  if (centroide[0] > 0.6) etiquetas.push('calido')
  else if (centroide[0] < 0.3) etiquetas.push('frio')
  else etiquetas.push('templado')

  if (centroide[1] > 0.6) etiquetas.push('humedo')
  else if (centroide[1] < 0.3) etiquetas.push('seco')
  else etiquetas.push('normal')

  if (centroide[2] > 0.6) etiquetas.push('ventoso')
  else if (centroide[2] < 0.3) etiquetas.push('calmo')
  else etiquetas.push('brisa')

  return etiquetas.join('-')
}

export function kMeansClustering(registros, k = 3, maxIteraciones = 50) {
  const validos = registros.filter(r =>
    r.temperatura !== undefined && r.humedad !== undefined && r.viento !== undefined
  )
  if (validos.length < k) return { clusters: [], centroides: [], etiquetas: [] }

  const temp = validos.map(r => r.temperatura)
  const hum = validos.map(r => r.humedad)
  const wind = validos.map(r => r.viento)

  const tempNorm = normalizar(temp)
  const humNorm = normalizar(hum)
  const windNorm = normalizar(wind)

  const puntos = validos.map((_, i) => [tempNorm[i], humNorm[i], windNorm[i]])

  // Inicializar centroides aleatoriamente entre los puntos
  let centroides = []
  const indices = new Set()
  while (indices.size < k) {
    indices.add(Math.floor(Math.random() * puntos.length))
  }
  centroides = Array.from(indices).map(i => [...puntos[i]])

  let asignaciones = new Array(puntos.length).fill(0)
  let convergio = false

  for (let iter = 0; iter < maxIteraciones && !convergio; iter++) {
    // Asignar cada punto al centroide mas cercano
    const nuevasAsignaciones = puntos.map(punto => {
      let minDist = Infinity
      let idx = 0
      centroides.forEach((centro, j) => {
        const dist = distanciaEuclidiana(punto, centro)
        if (dist < minDist) { minDist = dist; idx = j }
      })
      return idx
    })

    // Recalcular centroides
    const nuevosCentroides = centroides.map((_, j) => {
      const puntosCluster = puntos.filter((_, i) => nuevasAsignaciones[i] === j)
      if (puntosCluster.length === 0) return [...centroides[j]]
      const suma = puntosCluster.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0])
      return suma.map(s => s / puntosCluster.length)
    })

    // Verificar convergencia
    convergio = centroides.every((c, j) =>
      nuevosCentroides[j].every((v, d) => Math.abs(v - c[d]) < 0.0001)
    )

    centroides = nuevosCentroides
    asignaciones = nuevasAsignaciones
  }

  const clusters = validos.map((r, i) => ({
    ...r,
    clusterId: asignaciones[i],
  }))

  const etiquetas = centroides.map(c => generarEtiquetaCluster(c))

  return { clusters, centroides, etiquetas }
}

// ============================================
// KNN CLASSIFICATION
// ============================================

export function knnClassify(nuevoRegistro, registrosHistoricos, k = 5) {
  const validos = registrosHistoricos.filter(r =>
    r.temperatura !== undefined && r.humedad !== undefined && r.viento !== undefined && r.clusterId !== undefined
  )
  if (validos.length === 0 || !nuevoRegistro) return { clase: null, distanciaPromedio: null }

  const temp = [...validos.map(r => r.temperatura), nuevoRegistro.temperatura]
  const hum = [...validos.map(r => r.humedad), nuevoRegistro.humedad]
  const wind = [...validos.map(r => r.viento), nuevoRegistro.viento]

  const tempNorm = normalizar(temp)
  const humNorm = normalizar(hum)
  const windNorm = normalizar(wind)

  const nuevoPunto = [
    tempNorm[tempNorm.length - 1],
    humNorm[humNorm.length - 1],
    windNorm[windNorm.length - 1],
  ]

  const distancias = validos.map((r, i) => ({
    distancia: distanciaEuclidiana(nuevoPunto, [tempNorm[i], humNorm[i], windNorm[i]]),
    clusterId: r.clusterId,
  }))

  distancias.sort((a, b) => a.distancia - b.distancia)
  const vecinos = distancias.slice(0, k)

  const conteo = {}
  vecinos.forEach(v => { conteo[v.clusterId] = (conteo[v.clusterId] || 0) + 1 })
  let clase = null
  let maxCount = 0
  Object.entries(conteo).forEach(([id, count]) => {
    if (count > maxCount) { clase = parseInt(id); maxCount = count }
  })

  const distanciaPromedio = vecinos.reduce((s, v) => s + v.distancia, 0) / vecinos.length

  return { clase, distanciaPromedio }
}

// ============================================
// OPEN-METEO HISTORICAL DATA
// ============================================

export async function obtenerHistorialOpenMeteo(lat, lon, dias = 60) {
  const hoy = new Date()
  const fin = hoy.toISOString().split('T')[0]
  const inicio = new Date(hoy.getTime() - dias * 86400000).toISOString().split('T')[0]
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${inicio}&end_date=${fin}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&timezone=auto`
  try {
    const res = await fetch(url)
    if (!res.ok) return []
    const data = await res.json()
    if (!data.hourly) return []
    const { time, temperature_2m, relative_humidity_2m, wind_speed_10m, precipitation } = data.hourly
    const registros = []
    for (let i = 0; i < time.length; i++) {
      if (temperature_2m[i] == null || relative_humidity_2m[i] == null) continue
      const fecha = new Date(time[i] + 'T00:00:00')
      registros.push({
        temperatura: temperature_2m[i],
        humedad: relative_humidity_2m[i],
        viento: wind_speed_10m[i] ?? 0,
        lluvia: precipitation[i] ?? 0,
        hora: fecha.toLocaleDateString('es-EC') + ' ' + time[i].split('T')[1],
        ciudad: '',
        historico: true,
      })
    }
    return registros
  } catch {
    return []
  }
}

export async function geocodeCityNominatim(city) {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1`
  const res = await fetch(url, { headers: { 'User-Agent': 'ClimaApp/1.0' } })
  if (!res.ok) return null
  const data = await res.json()
  if (data.length === 0) return null
  return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) }
}
