'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { SEVERITY_COLORS, STATUS_COLORS } from '../lib/api';

/**
 * Mapbox GL JS map component for the emergency operations center.
 * Falls back to a styled placeholder if no MAPBOX_TOKEN is configured.
 *
 * Props:
 *   center: [lng, lat]
 *   zoom: number (default 12)
 *   incidents: array of incident objects
 *   teams: array of team objects
 *   shelters: array of shelter objects
 *   onIncidentClick: (incident) => void
 *   onTeamClick: (team) => void
 *   className: string
 *   style: object
 */
export default function MapboxMap({
  center = [80.2707, 13.0827], // Chennai default
  zoom = 11,
  incidents = [],
  teams = [],
  shelters = [],
  disasterZone = null,
  onIncidentClick,
  onTeamClick,
  className = '',
  style = {},
  height = '100%',
}) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const markersRef = useRef({ incidents: [], teams: [], shelters: [] });
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(null);

  const mapboxToken = typeof window !== 'undefined'
    ? (window.__NEXT_DATA__?.runtimeConfig?.MAPBOX_TOKEN || process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '')
    : '';

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    if (!mapboxToken) {
      setMapError('no-token');
      return;
    }

    let mapboxgl;
    try {
      mapboxgl = require('mapbox-gl');
      require('mapbox-gl/dist/mapbox-gl.css');
    } catch {
      setMapError('no-library');
      return;
    }

    mapboxgl.accessToken = mapboxToken;

    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: center,
        zoom: zoom,
        attributionControl: false,
        antialias: true,
      });

      map.current.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'top-right');
      map.current.addControl(new mapboxgl.ScaleControl(), 'bottom-left');
      map.current.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');

      map.current.on('load', () => {
        setMapLoaded(true);

        // Add disaster zone source (initially empty)
        map.current.addSource('disaster-zone', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });

        map.current.addLayer({
          id: 'disaster-zone-fill',
          type: 'fill',
          source: 'disaster-zone',
          paint: {
            'fill-color': '#E13438',
            'fill-opacity': 0.08,
          },
        });

        map.current.addLayer({
          id: 'disaster-zone-border',
          type: 'line',
          source: 'disaster-zone',
          paint: {
            'line-color': '#E13438',
            'line-width': 2,
            'line-dasharray': [3, 2],
            'line-opacity': 0.5,
          },
        });
      });

      map.current.on('error', (e) => {
        console.warn('Mapbox error:', e.error?.message || e.message);
      });
    } catch (err) {
      console.error('Mapbox initialization failed:', err);
      setMapError('init-failed');
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [mapboxToken]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update disaster zone overlay
  useEffect(() => {
    if (!map.current || !mapLoaded) return;
    const source = map.current.getSource('disaster-zone');
    if (!source) return;

    if (disasterZone?.coordinates) {
      source.setData({
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: disasterZone.coordinates,
        },
      });
    }
  }, [disasterZone, mapLoaded]);

  // Update incident markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    let mapboxgl;
    try { mapboxgl = require('mapbox-gl'); } catch { return; }

    // Clear old markers
    markersRef.current.incidents.forEach(m => m.remove());
    markersRef.current.incidents = [];

    incidents.forEach(incident => {
      if (!incident.latitude || !incident.longitude) return;

      const color = SEVERITY_COLORS[incident.severity] || '#F5A623';
      const isCritical = ['critical', 'extreme'].includes(incident.severity);

      const el = document.createElement('div');
      el.className = 'mapbox-incident-marker';
      el.innerHTML = `
        <div style="
          width: ${isCritical ? 18 : 14}px;
          height: ${isCritical ? 18 : 14}px;
          border-radius: 50%;
          background: ${color};
          border: 2px solid #0B1B2B;
          box-shadow: 0 0 0 3px ${color}33, 0 0 ${isCritical ? 12 : 6}px ${color}44;
          cursor: pointer;
          ${isCritical ? 'animation: mapPulse 1.5s ease-in-out infinite;' : ''}
        "></div>
      `;

      const popup = new mapboxgl.Popup({
        offset: 12,
        closeButton: false,
        maxWidth: '260px',
        className: 'disaster-popup',
      }).setHTML(`
        <div style="background:#111d33;color:#E7EDF3;padding:10px 12px;border-radius:8px;border:1px solid #1a2d45;font-family:'IBM Plex Sans',sans-serif;">
          <div style="font-size:11px;font-weight:600;margin-bottom:4px;">${incident.title || 'Incident'}</div>
          <div style="font-size:10px;color:#9FB0C0;margin-bottom:6px;">${incident.description?.substring(0, 80) || ''}${incident.description?.length > 80 ? '...' : ''}</div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span style="font-size:9px;font-family:'IBM Plex Mono',monospace;padding:2px 6px;border-radius:4px;background:${color}20;color:${color};">${(incident.severity || '').toUpperCase()}</span>
            <span style="font-size:9px;color:#9FB0C0;">${incident.address || ''}</span>
          </div>
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([incident.longitude, incident.latitude])
        .setPopup(popup)
        .addTo(map.current);

      if (onIncidentClick) {
        el.addEventListener('click', () => onIncidentClick(incident));
      }

      markersRef.current.incidents.push(marker);
    });
  }, [incidents, mapLoaded, onIncidentClick]);

  // Update team markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    let mapboxgl;
    try { mapboxgl = require('mapbox-gl'); } catch { return; }

    markersRef.current.teams.forEach(m => m.remove());
    markersRef.current.teams = [];

    teams.forEach(team => {
      const lat = team.current_latitude;
      const lng = team.current_longitude;
      if (!lat || !lng) return;

      const color = STATUS_COLORS[team.status] || '#3B82F6';

      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          width: 28px; height: 28px;
          border-radius: 6px;
          background: ${color}20;
          border: 2px solid ${color};
          display: flex; align-items: center; justify-content: center;
          font-size: 14px;
          cursor: pointer;
          box-shadow: 0 0 8px ${color}33;
        ">🛡</div>
      `;

      const popup = new mapboxgl.Popup({
        offset: 16,
        closeButton: false,
        className: 'disaster-popup',
      }).setHTML(`
        <div style="background:#111d33;color:#E7EDF3;padding:10px 12px;border-radius:8px;border:1px solid #1a2d45;font-family:'IBM Plex Sans',sans-serif;">
          <div style="font-size:11px;font-weight:600;">${team.name}</div>
          <div style="font-size:10px;color:#9FB0C0;margin-top:2px;">${team.team_type || ''} • ${team.specialization || ''}</div>
          <div style="margin-top:4px;">
            <span style="font-size:9px;font-family:'IBM Plex Mono',monospace;padding:2px 6px;border-radius:4px;background:${color}20;color:${color};">${(team.status || '').replace('_',' ')}</span>
          </div>
          ${team.current_mission ? `<div style="font-size:10px;color:#F5A623;margin-top:4px;">${team.current_mission}</div>` : ''}
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map.current);

      if (onTeamClick) {
        el.addEventListener('click', () => onTeamClick(team));
      }

      markersRef.current.teams.push(marker);
    });
  }, [teams, mapLoaded, onTeamClick]);

  // Update shelter markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    let mapboxgl;
    try { mapboxgl = require('mapbox-gl'); } catch { return; }

    markersRef.current.shelters.forEach(m => m.remove());
    markersRef.current.shelters = [];

    shelters.forEach(shelter => {
      if (!shelter.latitude || !shelter.longitude) return;

      const pct = shelter.capacity ? Math.round((shelter.current_occupancy / shelter.capacity) * 100) : 0;
      const color = pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#10b981';

      const el = document.createElement('div');
      el.innerHTML = `
        <div style="
          width: 24px; height: 24px;
          border-radius: 4px;
          background: ${color}15;
          border: 2px solid ${color};
          display: flex; align-items: center; justify-content: center;
          font-size: 12px;
          cursor: pointer;
        ">🏠</div>
      `;

      const popup = new mapboxgl.Popup({
        offset: 14,
        closeButton: false,
        className: 'disaster-popup',
      }).setHTML(`
        <div style="background:#111d33;color:#E7EDF3;padding:10px 12px;border-radius:8px;border:1px solid #1a2d45;font-family:'IBM Plex Sans',sans-serif;">
          <div style="font-size:11px;font-weight:600;">${shelter.name}</div>
          <div style="font-size:10px;color:#9FB0C0;margin-top:2px;">${shelter.type?.replace('_',' ') || ''}</div>
          <div style="margin-top:6px;height:4px;background:#0a1628;border-radius:2px;overflow:hidden;">
            <div style="height:100%;width:${pct}%;background:${color};border-radius:2px;"></div>
          </div>
          <div style="font-size:9px;color:#9FB0C0;margin-top:3px;">${shelter.current_occupancy || 0}/${shelter.capacity || '?'} occupancy (${pct}%)</div>
        </div>
      `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([shelter.longitude, shelter.latitude])
        .setPopup(popup)
        .addTo(map.current);

      markersRef.current.shelters.push(marker);
    });
  }, [shelters, mapLoaded]);

  // Fly to center when it changes
  useEffect(() => {
    if (map.current && mapLoaded && center) {
      map.current.flyTo({ center, zoom, speed: 1.2 });
    }
  }, [center, zoom, mapLoaded]);

  // Fallback if no Mapbox token or error
  if (mapError) {
    return (
      <div className={`relative overflow-hidden rounded-xl border border-[#1a2d45] bg-[#0a1628] ${className}`} style={{ height, ...style }}>
        <FallbackMap incidents={incidents} teams={teams} shelters={shelters} center={center} />
      </div>
    );
  }

  return (
    <>
      <style jsx global>{`
        @keyframes mapPulse {
          0%, 100% { box-shadow: 0 0 0 3px currentColor, 0 0 6px currentColor; opacity: 1; }
          50% { box-shadow: 0 0 0 6px currentColor, 0 0 12px currentColor; opacity: 0.7; }
        }
        .mapboxgl-popup-content { background: transparent !important; padding: 0 !important; box-shadow: none !important; }
        .mapboxgl-popup-tip { border-top-color: #1a2d45 !important; }
      `}</style>
      <div
        ref={mapContainer}
        className={`relative overflow-hidden rounded-xl border border-[#1a2d45] ${className}`}
        style={{ height, ...style }}
      />
    </>
  );
}

/**
 * Leaflet-based fallback map when Mapbox token is not available.
 * Uses the existing MapView component pattern with OpenStreetMap tiles.
 */
function FallbackMap({ incidents, teams, shelters, center }) {
  const [leafletReady, setLeafletReady] = useState(false);
  const [L, setL] = useState(null);
  const [MapComponents, setMapComponents] = useState(null);

  useEffect(() => {
    async function loadLeaflet() {
      try {
        const leaflet = await import('leaflet');
        const rl = await import('react-leaflet');
        await import('leaflet/dist/leaflet.css');
        setL(leaflet.default || leaflet);
        setMapComponents(rl);
        setLeafletReady(true);
      } catch {
        // Leaflet not available either
      }
    }
    loadLeaflet();
  }, []);

  if (!leafletReady || !L || !MapComponents) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500">
        <div className="text-4xl mb-3">🗺️</div>
        <p className="text-sm font-medium text-slate-400">Map Loading...</p>
        <p className="text-xs mt-1">Set <code className="text-amber-400">NEXT_PUBLIC_MAPBOX_TOKEN</code> for Mapbox GL</p>
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup, Circle } = MapComponents;

  function dotIcon(color = '#F5A623', size = 14) {
    return L.divIcon({
      className: '',
      html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #0B1B2B;box-shadow:0 0 0 2px ${color}55;"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }

  return (
    <MapContainer
      center={[center[1], center[0]]}
      zoom={12}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {incidents.map(i => i.latitude && i.longitude && (
        <Marker key={`inc-${i.id}`} position={[i.latitude, i.longitude]}
          icon={dotIcon(SEVERITY_COLORS[i.severity] || '#F5A623', ['critical','extreme'].includes(i.severity) ? 18 : 14)}>
          <Popup><strong>{i.title}</strong><br />{i.description?.substring(0, 60)}</Popup>
        </Marker>
      ))}
      {teams.map(t => t.current_latitude && t.current_longitude && (
        <Marker key={`team-${t.id}`} position={[t.current_latitude, t.current_longitude]}
          icon={dotIcon(STATUS_COLORS[t.status] || '#3B82F6', 16)}>
          <Popup><strong>{t.name}</strong><br />{t.status?.replace('_',' ')}</Popup>
        </Marker>
      ))}
      {shelters.map(s => s.latitude && s.longitude && (
        <Marker key={`sh-${s.id}`} position={[s.latitude, s.longitude]}
          icon={dotIcon('#10b981', 12)}>
          <Popup><strong>{s.name}</strong><br />{s.current_occupancy}/{s.capacity} occupancy</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
