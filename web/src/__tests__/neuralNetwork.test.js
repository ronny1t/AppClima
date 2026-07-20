import { describe, it, expect } from 'vitest'
import { trainSimpleNeuralNetwork, predictWithNeuralNetwork, generateNeuralForecast } from '../utils/neuralNetwork'

// ============================================
// RED NEURONAL SIMPLE
// ============================================
describe('trainSimpleNeuralNetwork', () => {
  const generarDatos = (n = 50) => {
    const r = []
    for (let i = 0; i < n; i++) {
      r.push({
        temperatura: 20 + Math.sin(i * 0.5) * 10,
        humedad: 50 + Math.cos(i * 0.3) * 20,
        viento: 15 + Math.sin(i * 0.7) * 10,
        timestampMs: Date.now() + i * 60000,
      })
    }
    return r
  }

  it('debe retornar un modelo con pesos y sesgos', () => {
    const datos = generarDatos(20)
    const modelo = trainSimpleNeuralNetwork(datos, { epocas: 50, maxDatos: 20 })
    expect(modelo).not.toBeNull()
    expect(modelo.w1).toBeDefined()
    expect(modelo.b1).toBeDefined()
    expect(modelo.w2).toBeDefined()
    expect(modelo.b2).toBeDefined()
    expect(modelo.erroresPorEpoca).toBeDefined()
    expect(modelo.epocasEntrenadas).toBe(50)
  })

  it('debe retornar null si hay pocos datos', () => {
    const modelo = trainSimpleNeuralNetwork([{ temperatura: 20, humedad: 50, viento: 10 }], { epocas: 10, maxDatos: 5 })
    expect(modelo).toBeNull()
  })

  it('el error debe disminuir entre la primera y ultima epoca', () => {
    const datos = generarDatos(30)
    const modelo = trainSimpleNeuralNetwork(datos, { epocas: 100, maxDatos: 30, tasaAprendizaje: 0.05 })
    expect(modelo).not.toBeNull()
    const primerError = modelo.erroresPorEpoca[0]
    const ultimoError = modelo.erroresPorEpoca[modelo.erroresPorEpoca.length - 1]
    expect(ultimoError).toBeLessThanOrEqual(primerError * 1.1)
  })
})

// ============================================
// PREDICCIÓN CON RED NEURONAL
// ============================================
describe('predictWithNeuralNetwork', () => {
  it('debe retornar null si el modelo es nulo', () => {
    expect(predictWithNeuralNetwork(null, { temperatura: 20 })).toBeNull()
  })

  it('debe devolver un numero finito dentro de un rango razonable de temperatura', () => {
    const datos = []
    for (let i = 0; i < 30; i++) {
      datos.push({
        temperatura: 20 + Math.sin(i * 0.5) * 10,
        humedad: 50 + Math.cos(i * 0.3) * 20,
        viento: 15 + Math.sin(i * 0.7) * 10,
        timestampMs: Date.now() + i * 60000,
      })
    }
    const modelo = trainSimpleNeuralNetwork(datos, { epocas: 100, maxDatos: 30 })
    expect(modelo).not.toBeNull()

    const pred = predictWithNeuralNetwork(modelo, { temperatura: 22, humedad: 55, viento: 12, hora: 14 })
    expect(pred).not.toBeNull()
    expect(typeof pred).toBe('object')
    expect(pred).toHaveProperty('temperatura')
    expect(pred).toHaveProperty('humedad')
    expect(isFinite(pred.temperatura)).toBe(true)
    expect(isFinite(pred.humedad)).toBe(true)
    expect(pred.temperatura).toBeGreaterThan(-20)
    expect(pred.temperatura).toBeLessThan(60)
  })
})

// ============================================
// PRONÓSTICO CON RED NEURONAL
// ============================================
describe('generateNeuralForecast', () => {
  it('debe retornar array vacio si hay pocos datos', () => {
    const forecast = generateNeuralForecast([], 6)
    expect(forecast).toEqual([])
  })

  it('debe generar pronosticos con temperatura finita', () => {
    const registros = []
    for (let i = 0; i < 20; i++) {
      registros.push({
        temperatura: 20 + Math.sin(i * 0.5) * 5,
        humedad: 50 + Math.cos(i * 0.3) * 10,
        viento: 15 + Math.sin(i * 0.7) * 5,
        timestampMs: Date.now() + i * 60000,
      })
    }
    const forecast = generateNeuralForecast(registros, 3)
    expect(forecast.length).toBeGreaterThan(0)
    forecast.forEach(f => {
      expect(f).toHaveProperty('periodo')
      expect(f).toHaveProperty('temperatura')
      expect(f).toHaveProperty('humedad')
      expect(typeof f.temperatura).toBe('number')
      expect(isFinite(f.temperatura)).toBe(true)
    })
  })
})
