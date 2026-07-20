import { useState } from 'react'

const pasos = [
  {
    titulo: 'Bienvenido a la Estacion Meteorologica',
    desc: 'Panel de monitoreo climatico en tiempo real con analisis predictivo mediante K-means, KNN y Red Neuronal.',
    icon: '\u26C5',
  },
  {
    titulo: 'Dashboard',
    desc: 'Resumen de todas las variables climaticas: temperatura, humedad, viento, lluvia, presion y UV.',
    icon: '\uD83D\uDCCA',
  },
  {
    titulo: 'Predicciones',
    desc: 'Carga datos historicos de cualquier ciudad (Open-Meteo), entrena la red neuronal, compara con el clima actual y obtiene un veredicto de normalidad.',
    icon: '\uD83D\uDD2E',
  },
  {
    titulo: 'Clustering + KNN',
    desc: 'K-means agrupa registros por patrones climaticos. KNN clasifica el clima actual contra esos grupos.',
    icon: '\uD83D\uDD0D',
  },
  {
    titulo: 'Historial',
    desc: 'Todos los registros enviados desde la app movil y datos historicos cargados, con filtros por fecha, ciudad y texto.',
    icon: '\uD83D\uDCCB',
  },
  {
    titulo: 'Alertas',
    desc: 'Alertas automaticas cuando alguna variable supera umbrales configurables. Sonido al recibir una nueva alerta.',
    icon: '\u26A1',
  },
]

export default function TutorialModal({ onClose }) {
  const [paso, setPaso] = useState(0)
  const actual = pasos[paso]

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(4px)',
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #0f2027, #203a43, #2c5364)',
        borderRadius: 20, padding: 32, maxWidth: 460, width: '90%',
        border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        <div style={{ fontSize: 48, textAlign: 'center', marginBottom: 16 }}>{actual.icon}</div>
        <h2 style={{ color: '#fff', textAlign: 'center', margin: '0 0 8px', fontSize: 20 }}>{actual.titulo}</h2>
        <p style={{ color: '#94a3b8', textAlign: 'center', fontSize: 14, lineHeight: 1.6, margin: '0 0 20px' }}>{actual.desc}</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 20 }}>
          {pasos.map((_, i) => (
            <div key={i} style={{
              width: 8, height: 8, borderRadius: '50%',
              background: i === paso ? '#60a5fa' : 'rgba(255,255,255,0.2)',
              transition: 'background 0.3s',
            }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          {paso < pasos.length - 1 ? (
            <>
              <button className="btn-secondary" onClick={onClose} style={{ fontSize: 13 }}>Saltar</button>
              <button className="btn-primary" onClick={() => setPaso(p => p + 1)} style={{ fontSize: 13 }}>Siguiente</button>
            </>
          ) : (
            <button className="btn-primary" onClick={onClose} style={{ fontSize: 13 }}>Comenzar</button>
          )}
        </div>
      </div>
    </div>
  )
}