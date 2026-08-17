'use client';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SEVERITY_COLORS } from '../lib/api';

// Custom colored-dot markers avoid Leaflet's classic "missing default marker
// icon" bundler issue in Next.js entirely, and let us color by severity.
function dotIcon(color = '#F5A623', size = 16) {
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #0B1B2B;box-shadow:0 0 0 2px ${color}55;"></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * markers: [{ id, latitude, longitude, label, severity?, color? }]
 * To swap in Google Maps JS API instead of Leaflet/OpenStreetMap, replace
 * this component's internals — the props contract can stay the same.
 */
export default function MapView({ center, zoom = 12, markers = [], radiusMeters, height = 420 }) {
  return (
    <div style={{ height }} className="overflow-hidden rounded-lg border border-ink-border">
      <MapContainer center={center} zoom={zoom} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {radiusMeters && (
          <Circle center={center} radius={radiusMeters} pathOptions={{ color: '#F5A623', fillOpacity: 0.08 }} />
        )}
        {markers.map((m) => (
          <Marker key={m.id} position={[m.latitude, m.longitude]} icon={dotIcon(m.color || SEVERITY_COLORS[m.severity] || '#F5A623')}>
            {m.label && <Popup>{m.label}</Popup>}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
