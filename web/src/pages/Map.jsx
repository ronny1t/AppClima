import { useState, useEffect } from 'react'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../firebase'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

function createIcon(temp) {
  const color = temp === undefined || temp === null ? '#64748b'
    : temp < 15 ? '#3b82f6'
    : temp < 25 ? '#22c55e'
    : '#ef4444'

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5"><circle cx="12" cy="12" r="9"/></svg>`
  return L.divIcon({
    html: svg,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
    className: 'custom-marker',
  })
}

function MapUpdater({ dispositivos, registros }) {
  const map = useMap()

  useEffect(() => {
    if (dispositivos.length > 0 || registros.length > 0) {
      const bounds = L.latLngBounds([])

      dispositivos.forEach(d => {
        if (d.latitud && d.longitud) {
          bounds.extend([d.latitud, d.longitud])
        }
      })

      registros.forEach(r => {
        if (r.latitud && r.longitud) {
          bounds.extend([r.latitud, r.longitud])
        }
      })

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50] })
      }
    }
  }, [dispositivos, registros, map])

  return null
}

function getLatestData(dispositivo, registros) {
  const cityFilter = dispositivo.ciudad || dispositivo.ubicacion
  if (!cityFilter) return null

  const filtered = registros.filter(r => r.ciudad === cityFilter)
  return filtered.length > 0 ? filtered[filtered.length - 1] : null
}

function DevicesMap({ dispositivos, registros, ahora }) {
  return (
    <>
      {dispositivos.map(d => {
        const lat = d.latitud
        const lng = d.longitud
        if (!lat || !lng) return null

        const online = d.ultimaConexion
          ? (ahora - (d.ultimaConexion.toMillis?.() || d.ultimaConexion)) < 60000
          : false

        const ultimo = getLatestData(d, registros)
        const temp = ultimo?.temperatura
        const icon = createIcon(temp)

        return (
          <Marker key={d.id} position={[lat, lng]} icon={icon}>
            <Popup>
              <div className="map-popup">
                <h4>{d.nombre || d.dispositivoId || 'Dispositivo'}</h4>
                <div className="map-popup-row">
                  <span>Ciudad:</span> {d.ciudad || d.ubicacion || '---'}
                </div>
                <div className="map-popup-row">
                  <span>Temperatura:</span> {temp !== undefined ? `${temp}°C` : '---'}
                </div>
                <div className="map-popup-row">
                  <span>Humedad:</span> {ultimo?.humedad !== undefined ? `${ultimo.humedad}%` : '---'}
                </div>
                <div className="map-popup-row">
                  <span>Ultimo dato:</span> {ultimo?.hora || '---'}
                </div>
                <div className="map-popup-row">
                  <span>Estado:</span>
                  <span className={online ? 'text-green' : 'text-muted'}>
                    {online ? 'En linea' : 'Desconectado'}
                  </span>
                </div>
              </div>
            </Popup>
          </Marker>
        )
      })}

      {registros.map((r, idx) => {
        if (!r.latitud || !r.longitud) return null
        if (dispositivos.some(d => d.ciudad === r.ciudad)) return null

        const temp = r.temperatura
        const icon = createIcon(temp)

        return (
          <Marker key={`r-${r.id || idx}`} position={[r.latitud, r.longitud]} icon={icon}>
            <Popup>
              <div className="map-popup">
                <h4>{r.ciudad || 'Ubicacion'}</h4>
                <div className="map-popup-row">
                  <span>Temperatura:</span> {temp !== undefined ? `${temp}°C` : '---'}
                </div>
                <div className="map-popup-row">
                  <span>Humedad:</span> {r.humedad !== undefined ? `${r.humedad}%` : '---'}
                </div>
                <div className="map-popup-row">
                  <span>Viento:</span> {r.viento !== undefined ? `${r.viento} km/h` : '---'}
                </div>
                <div className="map-popup-row">
                  <span>Hora:</span> {r.hora || '---'}
                </div>
              </div>
            </Popup>
          </Marker>
        )
      })}
    </>
  )
}

function MapPage({ registros }) {
  const [dispositivos, setDispositivos] = useState([])
  const [ahora, setAhora] = useState(() => Date.now())
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    const timer = setInterval(() => setAhora(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const q = query(collection(db, 'dispositivos'), orderBy('ultimaConexion', 'desc'))
    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      setDispositivos(data)
      setCargando(false)
    })
    return () => unsub()
  }, [])

  const activos = dispositivos.filter(d => {
    if (!d.ultimaConexion) return false
    const ts = d.ultimaConexion.toMillis?.() || d.ultimaConexion
    return (ahora - ts) < 60000
  }).length

  const conUbicacion = dispositivos.filter(d => d.latitud && d.longitud)
  const registrosConUbicacion = registros.filter(r => r.latitud && r.longitud)

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Mapa en Tiempo Real</h3>
        <div className="map-stats">
          <span className="map-stat">
            <span className="live-dot" />
            {activos} activos
          </span>
          <span className="map-stat">
            {conUbicacion.length} dispositivos
          </span>
          <span className="map-stat">
            {registrosConUbicacion.length} ubicaciones
          </span>
        </div>
      </div>

      {cargando ? (
        <div className="empty-state">
          <p>Cargando mapa...</p>
        </div>
      ) : (
        <div className="map-wrapper">
          <MapContainer
            center={[-0.22985, -78.52495]}
            zoom={5}
            className="map-container"
            zoomControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            />
            <MapUpdater dispositivos={dispositivos} registros={registros} />
            <DevicesMap
              dispositivos={dispositivos}
              registros={registros}
              ahora={ahora}
            />
          </MapContainer>
        </div>
      )}
    </div>
  )
}

export default MapPage
