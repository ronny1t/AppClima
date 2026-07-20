function relu(x) {
  return Math.max(0, x)
}

function derivadaRelu(x) {
  return x > 0 ? 1 : 0
}

function normalizarEntrada(temp, hum, viento, hora) {
  const horaNormalizada = (hora || 12) / 24
  return [temp / 50, hum / 100, viento / 100, horaNormalizada]
}

export function trainSimpleNeuralNetwork(datosHistoricos, opciones = {}) {
  const {
    ocultas = 5,
    epocas = 500,
    tasaAprendizaje = 0.01,
    maxDatos = 200,
  } = opciones

  const validos = datosHistoricos.filter(r =>
    r.temperatura !== undefined && r.humedad !== undefined && r.viento !== undefined
  )
  const datos = validos.slice(-maxDatos)
  if (datos.length < 5) return null

  const erroresPorEpoca = []

  const entradas = datos.map(r => {
    const hora = r.timestampMs ? new Date(r.timestampMs).getHours() : 12
    return normalizarEntrada(r.temperatura, r.humedad, r.viento, hora)
  })

  const salidas = datos.map(r => [r.temperatura / 50, (r.humedad || 50) / 100])

  const nEntrada = 4
  const nOculta = ocultas
  const nSalida = 2

  let w1 = Array.from({ length: nEntrada }, () =>
    Array.from({ length: nOculta }, () => Math.random() * 0.2 - 0.1)
  )
  let b1 = Array.from({ length: nOculta }, () => 0)
  let w2 = Array.from({ length: nOculta }, () =>
    Array.from({ length: nSalida }, () => Math.random() * 0.2 - 0.1)
  )
  let b2 = Array.from({ length: nSalida }, () => 0)

  for (let epoca = 0; epoca < epocas; epoca++) {
    let errorTotal = 0

    for (let idx = 0; idx < entradas.length; idx++) {
      const x = entradas[idx]
      const yEsperado = salidas[idx]

      const z1 = b1.map((b, j) =>
        x.reduce((sum, val, i) => sum + val * w1[i][j], 0) + b
      )
      const a1 = z1.map(relu)

      const z2 = b2.map((b, j) =>
        a1.reduce((sum, val, i) => sum + val * w2[i][j], 0) + b
      )
      const yPredicho = z2

      const errores = yPredicho.map((p, i) => p - yEsperado[i])
      errorTotal += errores.reduce((s, e) => s + e * e, 0)

      const dL_dZ2 = errores
      const dL_dW2 = a1.map(val => dL_dZ2.map(dz => val * dz))
      const dL_dB2 = dL_dZ2

      const dL_dA1 = w2.map((row, i) =>
        dL_dZ2.reduce((sum, dz, j) => sum + dz * row[j], 0)
      )
      const dL_dZ1 = a1.map((val, i) => dL_dA1[i] * derivadaRelu(val))
      const dL_dW1 = x.map(xi =>
        dL_dZ1.map(dz => xi * dz)
      )
      const dL_dB1 = dL_dZ1

      for (let i = 0; i < nOculta; i++) {
        for (let j = 0; j < nSalida; j++) {
          w2[i][j] -= tasaAprendizaje * dL_dW2[i][j]
        }
      }
      for (let j = 0; j < nSalida; j++) {
        b2[j] -= tasaAprendizaje * dL_dB2[j]
      }

      for (let i = 0; i < nEntrada; i++) {
        for (let j = 0; j < nOculta; j++) {
          w1[i][j] -= tasaAprendizaje * dL_dW1[i][j]
        }
      }
      for (let j = 0; j < nOculta; j++) {
        b1[j] -= tasaAprendizaje * dL_dB1[j]
      }
    }

    erroresPorEpoca.push(errorTotal / (entradas.length * nSalida))
  }

  return {
    w1, b1, w2, b2,
    erroresPorEpoca,
    epocasEntrenadas: epocas,
    ocultas: nOculta,
  }
}

export function predictWithNeuralNetwork(modelo, entrada) {
  if (!modelo) return null

  const { w1, b1, w2, b2 } = modelo
  const x = normalizarEntrada(
    entrada.temperatura ?? 0,
    entrada.humedad ?? 50,
    entrada.viento ?? 0,
    entrada.hora ?? 12
  )

  const z1 = b1.map((b, j) =>
    x.reduce((sum, val, i) => sum + val * w1[i][j], 0) + b
  )
  const a1 = z1.map(relu)

  const z2 = b2.map((b, j) =>
    a1.reduce((sum, val, i) => sum + val * w2[i][j], 0) + b
  )

  return {
    temperatura: Math.round(z2[0] * 50 * 10) / 10,
    humedad: Math.round(z2[1] * 100 * 10) / 10,
  }
}

export function generateNeuralForecast(registros, pasos = 6) {
  const modelo = trainSimpleNeuralNetwork(registros, { epocas: 500, maxDatos: 200 })
  if (!modelo) return []

  const ultimo = registros.filter(r =>
    r.temperatura !== undefined && r.humedad !== undefined && r.viento !== undefined
  ).slice(-1)[0]
  if (!ultimo) return []

  const historicoRango = registros.filter(r =>
    r.temperatura !== undefined && r.humedad !== undefined
  )
  let desviacion = 0.3
  if (historicoRango.length > 5) {
    const medias = { t: 0, h: 0 }
    const valid = historicoRango.slice(-30)
    valid.forEach(r => { medias.t += r.temperatura; medias.h += r.humedad })
    medias.t /= valid.length
    medias.h /= valid.length
    let varT = 0, varH = 0
    valid.forEach(r => { varT += (r.temperatura - medias.t) ** 2; varH += (r.humedad - medias.h) ** 2 })
    const std = Math.sqrt((varT + varH) / (valid.length * 2))
    desviacion = Math.max(0.1, Math.min(3, std / 3))
  }

  const data = []
  let prevTemp = ultimo.temperatura
  let prevHum = ultimo.humedad
  for (let i = 1; i <= pasos; i++) {
    const horaCiclo = ((ultimo.timestampMs ? new Date(ultimo.timestampMs).getHours() : 12) + i * 3) % 24
    const ruido = (Math.random() - 0.5) * desviacion * 2
    const entrada = {
      temperatura: prevTemp,
      humedad: prevHum,
      viento: ultimo.viento || 0,
      hora: horaCiclo,
    }
    const pred = predictWithNeuralNetwork(modelo, entrada)
    if (!pred) break
    const tempFinal = Math.round((pred.temperatura + ruido) * 10) / 10
    const humFinal = Math.round((pred.humedad + ruido * 0.5) * 10) / 10
    data.push({
      periodo: `t+${i}`,
      temperatura: tempFinal,
      humedad: humFinal,
    })
    prevTemp = tempFinal
    prevHum = humFinal
  }
  return data
}
