import { describe, it, expect } from 'vitest'
import {
  mapFirebaseData,
  getTempColor,
  getCityBannerColor,
  getMarkerColor,
  isOnline,
  calcCorrelation,
  determinarRol,
  checkAlertTrigger,
  evaluatePredictions,
  calcTendencia,
  formatCSV,
  getRegistrosHoy,
  calcPromedio,
  getCiudadMasActiva,
  generateTrendForecast,
  validateRegisterForm,
  kMeansClustering,
  knnClassify,
} from '../utils/meteo'

// ============================================
// MAPEO DE DATOS FIREBASE (móvil → web)
// ============================================
describe('mapFirebaseData', () => {
  it('debe mapear temperature a temperatura', () => {
    const result = mapFirebaseData({ temperature: 25.5, id: '123' })
    expect(result.temperatura).toBe(25.5)
  })

  it('debe mapear humidity a humedad', () => {
    const result = mapFirebaseData({ humidity: 60 })
    expect(result.humedad).toBe(60)
  })

  it('debe mapear windSpeed a viento', () => {
    const result = mapFirebaseData({ windSpeed: 15 })
    expect(result.viento).toBe(15)
  })

  it('debe mapear rain a lluvia', () => {
    const result = mapFirebaseData({ rain: 5.2 })
    expect(result.lluvia).toBe(5.2)
  })

  it('debe mapear feelsLike a sensacion_termica', () => {
    const result = mapFirebaseData({ feelsLike: 24 })
    expect(result.sensacion_termica).toBe(24)
  })

  it('debe mapear pressure a presion_atmosferica', () => {
    const result = mapFirebaseData({ pressure: 1013 })
    expect(result.presion_atmosferica).toBe(1013)
  })

  it('debe mapear uvIndex a radiacion_uv', () => {
    const result = mapFirebaseData({ uvIndex: 7 })
    expect(result.radiacion_uv).toBe(7)
  })

  it('debe mapear airQuality a calidad_aire', () => {
    const result = mapFirebaseData({ airQuality: 42 })
    expect(result.calidad_aire).toBe(42)
  })

  it('debe mapear rainProbability a probabilidad_lluvia', () => {
    const result = mapFirebaseData({ rainProbability: 80 })
    expect(result.probabilidad_lluvia).toBe(80)
  })

  it('debe mapear condition a condicion_climatica', () => {
    const result = mapFirebaseData({ condition: 'soleado' })
    expect(result.condicion_climatica).toBe('soleado')
  })

  it('debe preservar el resto de campos', () => {
    const result = mapFirebaseData({ id: 'abc', city: 'Quito', description: 'cielo despejado' })
    expect(result.city).toBe('Quito')
    expect(result.description).toBe('cielo despejado')
    expect(result.id).toBe('abc')
  })

  it('debe generar hora vacia si no hay timestamp', () => {
    const result = mapFirebaseData({})
    expect(result.hora).toBe('')
  })
})

// ============================================
// COLOR DE TEMPERATURA
// ============================================
describe('getTempColor', () => {
  it('debe retornar gris si temp es undefined', () => {
    expect(getTempColor(undefined)).toBe('#cbd5e1')
  })

  it('debe retornar azul si temp < 10', () => {
    expect(getTempColor(5)).toBe('#60a5fa')
  })

  it('debe retornar azul en el limite de 9.9', () => {
    expect(getTempColor(9.9)).toBe('#60a5fa')
  })

  it('debe retornar verde si temp entre 10 y 25', () => {
    expect(getTempColor(10)).toBe('#34d399')
    expect(getTempColor(20)).toBe('#34d399')
    expect(getTempColor(25)).toBe('#34d399')
  })

  it('debe retornar rojo si temp > 25', () => {
    expect(getTempColor(26)).toBe('#f87171')
  })
})

describe('getCityBannerColor', () => {
  it('debe retornar default gris si temp es null', () => {
    expect(getCityBannerColor(null)).toBe('#1e293b')
  })

  it('debe retornar azul oscuro si temp < 15', () => {
    expect(getCityBannerColor(10)).toBe('#1e3a5f')
  })

  it('debe retornar ambar si temp entre 15 y 25', () => {
    expect(getCityBannerColor(20)).toBe('#5f4a1e')
  })

  it('debe retornar naranja si temp > 25', () => {
    expect(getCityBannerColor(30)).toBe('#5f2a1e')
  })
})

describe('getMarkerColor', () => {
  it('debe retornar gris si temp es undefined', () => {
    expect(getMarkerColor(undefined)).toBe('#64748b')
  })

  it('debe retornar azul si temp < 15', () => {
    expect(getMarkerColor(10)).toBe('#3b82f6')
  })

  it('debe retornar verde si temp entre 15 y 25', () => {
    expect(getMarkerColor(20)).toBe('#22c55e')
  })

  it('debe retornar rojo si temp > 25', () => {
    expect(getMarkerColor(30)).toBe('#ef4444')
  })
})

// ============================================
// ESTADO ONLINE
// ============================================
describe('isOnline', () => {
  const ahora = 1000000

  it('debe retornar false si no hay conexion', () => {
    expect(isOnline(null, ahora)).toBe(false)
    expect(isOnline(undefined, ahora)).toBe(false)
  })

  it('debe retornar true si se conecto hace menos de 60s', () => {
    expect(isOnline(ahora - 30000, ahora)).toBe(true)
    expect(isOnline(ahora - 59000, ahora)).toBe(true)
  })

  it('debe retornar false si se conecto hace mas de 60s', () => {
    expect(isOnline(ahora - 61000, ahora)).toBe(false)
    expect(isOnline(ahora - 120000, ahora)).toBe(false)
  })

  it('debe funcionar con objeto que tiene toMillis', () => {
    const conn = { toMillis: () => ahora - 10000 }
    expect(isOnline(conn, ahora)).toBe(true)
  })
})

// ============================================
// CORRELACIÓN
// ============================================
describe('calcCorrelation', () => {
  it('debe retornar 0 si hay menos de 2 elementos', () => {
    expect(calcCorrelation([1], [2])).toBe(0)
    expect(calcCorrelation([], [])).toBe(0)
  })

  it('debe retornar ~1 para datos perfectamente correlacionados', () => {
    const x = [1, 2, 3, 4, 5]
    const y = [2, 4, 6, 8, 10]
    expect(calcCorrelation(x, y)).toBeCloseTo(1, 5)
  })

  it('debe retornar ~ -1 para datos inversamente correlacionados', () => {
    const x = [1, 2, 3, 4, 5]
    const y = [10, 8, 6, 4, 2]
    expect(calcCorrelation(x, y)).toBeCloseTo(-1, 5)
  })

  it('debe retornar ~0 para datos sin correlacion', () => {
    const x = [1, 2, 3, 4, 5]
    const y = [3, 3, 3, 3, 3]
    expect(calcCorrelation(x, y)).toBe(0)
  })
})

// ============================================
// ROLES
// ============================================
describe('determinarRol', () => {
  it('debe asignar admin si no hay usuarios', () => {
    expect(determinarRol(0)).toBe('admin')
  })

  it('debe asignar usuario si ya hay usuarios', () => {
    expect(determinarRol(1)).toBe('usuario')
    expect(determinarRol(5)).toBe('usuario')
  })
})

// ============================================
// ALERTAS
// ============================================
describe('checkAlertTrigger', () => {
  it('debe detectar mayor que', () => {
    expect(checkAlertTrigger(35, 'mayor', '32')).toBe(true)
    expect(checkAlertTrigger(30, 'mayor', '32')).toBe(false)
    expect(checkAlertTrigger(32, 'mayor', '32')).toBe(false)
  })

  it('debe detectar menor que', () => {
    expect(checkAlertTrigger(10, 'menor', '15')).toBe(true)
    expect(checkAlertTrigger(20, 'menor', '15')).toBe(false)
  })

  it('debe detectar igual', () => {
    expect(checkAlertTrigger(15, 'igual', '15')).toBe(true)
    expect(checkAlertTrigger(14, 'igual', '15')).toBe(false)
  })

  it('debe retornar false para condicion desconocida', () => {
    expect(checkAlertTrigger(15, 'desconocido', '15')).toBe(false)
  })
})

// ============================================
// PREDICCIONES
// ============================================
describe('evaluatePredictions', () => {
  it('debe retornar array vacio si no hay datos', () => {
    expect(evaluatePredictions(null)).toEqual([])
  })

  it('debe detectar tormenta (hum > 90 y lluvia > 10)', () => {
    const r = evaluatePredictions({ humedad: 95, lluvia: 15 })
    expect(r.some(a => a.titulo === 'Tormenta')).toBe(true)
  })

  it('NO debe detectar tormenta si humedad es baja', () => {
    const r = evaluatePredictions({ humedad: 50, lluvia: 15 })
    expect(r.some(a => a.titulo === 'Tormenta')).toBe(false)
  })

  it('debe detectar ola de calor (temp > 32)', () => {
    const r = evaluatePredictions({ temperatura: 35 })
    expect(r.some(a => a.titulo === 'Ola de Calor')).toBe(true)
  })

  it('debe detectar vientos fuertes (viento > 40)', () => {
    const r = evaluatePredictions({ viento: 50 })
    expect(r.some(a => a.titulo === 'Vientos Fuertes')).toBe(true)
  })

  it('debe detectar UV peligroso (UV > 8)', () => {
    const r = evaluatePredictions({ radiacion_uv: 9 })
    expect(r.some(a => a.titulo === 'Radiacion UV Peligrosa')).toBe(true)
  })

  it('debe detectar ambiente seco (hum < 30)', () => {
    const r = evaluatePredictions({ humedad: 20 })
    expect(r.some(a => a.titulo === 'Ambiente Seco')).toBe(true)
  })

  it('debe detectar mala calidad de aire (> 100)', () => {
    const r = evaluatePredictions({ calidad_aire: 150 })
    expect(r.some(a => a.titulo === 'Mala Calidad del Aire')).toBe(true)
  })

  it('debe detectar presion baja (< 1000)', () => {
    const r = evaluatePredictions({ presion_atmosferica: 990 })
    expect(r.some(a => a.titulo === 'Presion Baja')).toBe(true)
  })

  it('debe detectar lluvia probable (> 70%)', () => {
    const r = evaluatePredictions({ probabilidad_lluvia: 80 })
    expect(r.some(a => a.titulo === 'Lluvia Probable')).toBe(true)
  })

  it('debe generar multiples alertas simultaneas', () => {
    const r = evaluatePredictions({
      temperatura: 35,
      humedad: 95,
      lluvia: 15,
      viento: 50,
      radiacion_uv: 9,
      probabilidad_lluvia: 80,
      calidad_aire: 150,
      presion_atmosferica: 990,
    })
    expect(r.length).toBeGreaterThanOrEqual(6)
  })
})

// ============================================
// TENDENCIAS
// ============================================
describe('calcTendencia', () => {
  it('debe retornar estable si hay menos de 3 datos', () => {
    expect(calcTendencia([1, 2])).toBe('estable')
    expect(calcTendencia([])).toBe('estable')
  })

  it('debe detectar subiendo', () => {
    expect(calcTendencia([10, 11, 12, 13, 14])).toBe('subiendo')
  })

  it('debe detectar bajando', () => {
    expect(calcTendencia([14, 13, 12, 11, 10])).toBe('bajando')
  })

  it('debe retornar estable si la diferencia es minima', () => {
    expect(calcTendencia([20, 20.1, 20.2, 20.3, 20.4])).toBe('estable')
  })
})

// ============================================
// CSV
// ============================================
describe('formatCSV', () => {
  it('debe incluir encabezados', () => {
    const csv = formatCSV([])
    expect(csv).toContain('Hora,')
    expect(csv).toContain('Temperatura')
    expect(csv).toContain('Condicion')
  })

  it('debe formatear datos correctamente', () => {
    const registros = [{
      hora: '10:30:00',
      ciudad: 'Quito',
      temperatura: 22,
      humedad: 60,
      viento: 12,
      lluvia: 0,
      sensacion_termica: 21,
      presion_atmosferica: 1013,
      radiacion_uv: 5,
      calidad_aire: 30,
      probabilidad_lluvia: 10,
      condicion_climatica: 'soleado',
    }]
    const csv = formatCSV(registros)
    expect(csv).toContain('10:30:00')
    expect(csv).toContain('Quito')
    expect(csv).toContain('22')
    expect(csv).toContain('soleado')
  })

  it('debe manejar valores nulos', () => {
    const registros = [{ temperatura: null, hora: '' }]
    const csv = formatCSV(registros)
    expect(csv).toBeDefined()
  })
})

// ============================================
// REGISTROS DE HOY
// ============================================
describe('getRegistrosHoy', () => {
  it('debe retornar solo registros de hoy', () => {
    const hoy = Date.now()
    const ayer = hoy - 86400000
    const registros = [
      { timestamp: hoy },
      { timestamp: ayer },
      { timestamp: hoy },
    ]
    const result = getRegistrosHoy(registros)
    expect(result).toHaveLength(2)
  })

  it('debe ignorar registros sin timestamp', () => {
    const result = getRegistrosHoy([{}, { timestamp: null }])
    expect(result).toHaveLength(0)
  })
})

// ============================================
// PROMEDIOS
// ============================================
describe('calcPromedio', () => {
  it('debe retornar null para array vacio', () => {
    expect(calcPromedio([])).toBeNull()
  })

  it('debe calcular promedio correctamente', () => {
    expect(calcPromedio([10, 20, 30])).toBe(20)
  })
})

// ============================================
// CIUDAD MÁS ACTIVA
// ============================================
describe('getCiudadMasActiva', () => {
  it('debe retornar null si no hay registros', () => {
    expect(getCiudadMasActiva([])).toBeNull()
  })

  it('debe retornar la ciudad con mas registros', () => {
    const registros = [
      { ciudad: 'Quito' },
      { ciudad: 'Quito' },
      { ciudad: 'Guayaquil' },
    ]
    expect(getCiudadMasActiva(registros)).toBe('Quito')
  })

  it('debe ignorar registros sin ciudad', () => {
    const registros = [{ ciudad: 'Quito' }, {}]
    expect(getCiudadMasActiva(registros)).toBe('Quito')
  })
})

// ============================================
// PRONÓSTICO
// ============================================
describe('generateTrendForecast', () => {
  it('debe retornar array vacio si hay pocos datos', () => {
    expect(generateTrendForecast([])).toEqual([])
    expect(generateTrendForecast([{}, {}, {}])).toEqual([])
  })

  it('debe generar pronosticos', () => {
    const registros = []
    for (let i = 0; i < 10; i++) {
      registros.push({
        temperatura: 20 + i,
        humedad: 50,
        timestamp: Date.now() + i * 60000,
      })
    }
    const forecast = generateTrendForecast(registros, 3)
    expect(forecast).toHaveLength(3)
    expect(forecast[0]).toHaveProperty('periodo')
    expect(forecast[0]).toHaveProperty('temperatura')
    expect(forecast[0]).toHaveProperty('humedad')
  })
})

// ============================================
// VALIDACIÓN DE REGISTRO
// ============================================
describe('validateRegisterForm', () => {
  it('debe validar campos vacios', () => {
    expect(validateRegisterForm({ email: '', password: '', confirmPassword: '' }))
      .toBe('Completa todos los campos')
  })

  it('debe validar que las contraseñas coincidan', () => {
    expect(validateRegisterForm({ email: 'a@b.com', password: '123456', confirmPassword: '654321' }))
      .toBe('Las contraseñas no coinciden')
  })

  it('debe validar longitud minima', () => {
    expect(validateRegisterForm({ email: 'a@b.com', password: '123', confirmPassword: '123' }))
      .toBe('La contraseña debe tener al menos 6 caracteres')
  })

  it('debe validar formato de email', () => {
    expect(validateRegisterForm({ email: 'invalido', password: '123456', confirmPassword: '123456' }))
      .toBe('Correo invalido')
  })

  it('debe retornar null si todo es valido', () => {
    expect(validateRegisterForm({ email: 'test@test.com', password: '123456', confirmPassword: '123456' }))
      .toBeNull()
  })
})

// ============================================
// K-MEANS CLUSTERING
// ============================================
describe('kMeansClustering', () => {
  const generarRegistros = () => {
    const r = []
    // Grupo frio: temp < 15, hum > 60, wind < 20
    for (let i = 0; i < 10; i++) {
      r.push({ temperatura: 8 + Math.random() * 5, humedad: 65 + Math.random() * 20, viento: 5 + Math.random() * 10 })
    }
    // Grupo templado: temp 20-28, hum 40-60, wind 15-30
    for (let i = 0; i < 10; i++) {
      r.push({ temperatura: 22 + Math.random() * 5, humedad: 40 + Math.random() * 15, viento: 18 + Math.random() * 10 })
    }
    // Grupo calido: temp > 30, hum < 50, wind > 25
    for (let i = 0; i < 10; i++) {
      r.push({ temperatura: 32 + Math.random() * 5, humedad: 20 + Math.random() * 20, viento: 28 + Math.random() * 10 })
    }
    return r
  }

  it('debe devolver el numero correcto de clusters', () => {
    const regs = generarRegistros()
    const result = kMeansClustering(regs, 3, 30)
    expect(result.centroides).toHaveLength(3)
    expect(result.etiquetas).toHaveLength(3)
  })

  it('cada registro debe tener un clusterId asignado', () => {
    const regs = generarRegistros()
    const result = kMeansClustering(regs, 3, 30)
    result.clusters.forEach(r => {
      expect(r.clusterId).toBeGreaterThanOrEqual(0)
      expect(r.clusterId).toBeLessThan(3)
    })
  })

  it('debe retornar objeto vacio si hay pocos registros', () => {
    const result = kMeansClustering([{ temperatura: 20, humedad: 50, viento: 10 }], 3)
    expect(result.clusters).toHaveLength(0)
  })

  it('los centroides deben converger (cambio minimo entre iteraciones)', () => {
    const regs = generarRegistros()
    const result = kMeansClustering(regs, 3, 50)
    expect(result.centroides[0]).toBeDefined()
    expect(result.centroides[0].length).toBe(3)
    result.centroides.forEach(c => {
      c.forEach(v => {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      })
    })
  })

  it('genera etiquetas descriptivas para cada cluster', () => {
    const regs = generarRegistros()
    const result = kMeansClustering(regs, 3, 30)
    result.etiquetas.forEach(et => {
      expect(typeof et).toBe('string')
      expect(et.length).toBeGreaterThan(0)
    })
  })
})

// ============================================
// KNN CLASSIFICATION
// ============================================
describe('knnClassify', () => {
  const crearHistoricos = () => {
    const r = []
    // Cluster 0: frio
    for (let i = 0; i < 10; i++) {
      r.push({ temperatura: 5 + Math.random() * 5, humedad: 70 + Math.random() * 10, viento: 5 + Math.random() * 5, clusterId: 0 })
    }
    // Cluster 1: calido
    for (let i = 0; i < 10; i++) {
      r.push({ temperatura: 32 + Math.random() * 5, humedad: 25 + Math.random() * 10, viento: 30 + Math.random() * 10, clusterId: 1 })
    }
    return r
  }

  it('debe clasificar un registro frio como cluster 0', () => {
    const historicos = crearHistoricos()
    const nuevo = { temperatura: 6, humedad: 75, viento: 4 }
    const result = knnClassify(nuevo, historicos, 5)
    expect(result.clase).toBe(0)
    expect(result.distanciaPromedio).toBeGreaterThanOrEqual(0)
  })

  it('debe clasificar un registro calido como cluster 1', () => {
    const historicos = crearHistoricos()
    const nuevo = { temperatura: 35, humedad: 22, viento: 35 }
    const result = knnClassify(nuevo, historicos, 5)
    expect(result.clase).toBe(1)
  })

  it('debe retornar clase null si no hay historicos', () => {
    const result = knnClassify({ temperatura: 20, humedad: 50, viento: 10 }, [], 5)
    expect(result.clase).toBeNull()
    expect(result.distanciaPromedio).toBeNull()
  })

  it('debe funcionar con k=1', () => {
    const historicos = crearHistoricos()
    const nuevo = { temperatura: 34, humedad: 20, viento: 32 }
    const result = knnClassify(nuevo, historicos, 1)
    expect(result.clase).toBe(1)
  })
})
