import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const CLUSTER_COLORS = ['#60a5fa', '#34d399', '#f87171', '#facc15', '#a78bfa', '#f472b6']

function getTempColor(temp) {
  if (temp === undefined || temp === null) return '#64748b'
  if (temp < 15) return '#3b82f6'
  if (temp < 25) return '#22c55e'
  return '#ef4444'
}

function crearIcono(temp, clusterId) {
  const color = clusterId !== undefined ? CLUSTER_COLORS[clusterId % CLUSTER_COLORS.length] : getTempColor(temp)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5"><circle cx="12" cy="12" r="9"/></svg>`
  return L.divIcon({ html: svg, iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -16], className: 'custom-marker' })
}

function AutoBounds({ puntos }) {
  const map = useMap()
  useEffect(() => {
    if (puntos.length === 0) return
    const bounds = L.latLngBounds([])
    puntos.forEach(p => bounds.extend([p.lat, p.lng]))
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 })
  }, [puntos, map])
  return null
}

function parseLat(r) { return r.lat ?? r.latitude ?? r.latitud ?? null }
function parseLng(r) { return r.lon ?? r.longitude ?? r.longitud ?? null }

function MapPage({ registros }) {
  const [puntos, setPuntos] = useState([])

  useEffect(() => {
    const pts = registros
      .map(r => {
        const lat = Number(parseLat(r))
        const lng = Number(parseLng(r))
        if (!lat || !lng) return null
        return { id: r.id, lat, lng, ...r }
      })
      .filter(Boolean)
    setPuntos(pts)
  }, [registros])

  return (
    <div className="page-content">
      <div className="section-header">
        <h3 className="section-title">Mapa en Tiempo Real</h3>
        <div className="map-stats">
          <span className="map-stat">{puntos.length} ubicaciones</span>
        </div>
      </div>

      {puntos.length === 0 ? (
        <div className="empty-state">
          <p>No hay registros con coordenadas para mostrar en el mapa.</p>
          <p style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>
            Desde la app móvil ve a Inicio o Buscar y guarda un registro. Debe tener latitud y longitud.
          </p>
        </div>
      ) : (
        <div className="map-wrapper">
          <MapContainer center={puntos[0] ? [puntos[0].lat, puntos[0].lng] : [-0.22985, -78.52495]} zoom={5} className="map-container" zoomControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>' />
            <AutoBounds puntos={puntos} />
            {puntos.map(p => (
              <Marker key={p.id} position={[p.lat, p.lng]} icon={crearIcono(p.temperatura, p.clusterId)}>
                <Popup>
                  <div className="map-popup">
                    <h4>{p.ciudad || 'Ubicacion'}</h4>
                    <div className="map-popup-row"><span>Temperatura:</span> {p.temperatura !== undefined ? `${p.temperatura}°C` : '---'}</div>
                    <div className="map-popup-row"><span>Humedad:</span> {p.humedad !== undefined ? `${p.humedad}%` : '---'}</div>
                    <div className="map-popup-row"><span>Viento:</span> {p.viento !== undefined ? `${p.viento} km/h` : '---'}</div>
                    <div className="map-popup-row"><span>Lluvia:</span> {p.lluvia !== undefined ? `${p.lluvia} mm` : '---'}</div>
                    <div className="map-popup-row"><span>Hora:</span> {p.hora || '---'}</div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}
    </div>
  )
}

export default MapPage
