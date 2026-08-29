'use client';
import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useDisaster } from '../../../context/DisasterContext';
import { useSocket } from '../../../hooks/useSocket';
import { SEVERITY_COLORS, STATUS_COLORS, formatTimeAgo } from '../../../lib/api';
import {
  Map, AlertTriangle, Users, Home, Eye, EyeOff, Filter,
  ChevronRight, X, Layers, Activity, MapPin
} from 'lucide-react';

// Dynamic import to avoid SSR issues with Mapbox GL / Leaflet
const MapboxMap = dynamic(() => import('../../../components/MapboxMap'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0a1628] rounded-xl border border-[#1a2d45]">
      <div className="text-center">
        <div className="animate-spin w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading map...</p>
      </div>
    </div>
  ),
});

export default function LiveMapPage() {
  const { incidents, teams, shelters, activeDisaster, statistics } = useDisaster();
  const { connected, on } = useSocket();
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [layers, setLayers] = useState({ incidents: true, teams: true, shelters: true });
  const [severityFilter, setSeverityFilter] = useState('all');
  const [showPanel, setShowPanel] = useState(true);

  // Listen for real-time updates
  useEffect(() => {
    on('incident:created', () => {});
    on('team:location-update', () => {});
  }, [on]);

  const center = useMemo(() => {
    if (activeDisaster?.center_longitude && activeDisaster?.center_latitude) {
      return [activeDisaster.center_longitude, activeDisaster.center_latitude];
    }
    return [80.2707, 13.0827]; // Chennai default
  }, [activeDisaster]);

  const filteredIncidents = useMemo(() => {
    if (!layers.incidents) return [];
    if (severityFilter === 'all') return incidents;
    return incidents.filter(i => i.severity === severityFilter);
  }, [incidents, layers.incidents, severityFilter]);

  const visibleTeams = layers.teams ? teams : [];
  const visibleShelters = layers.shelters ? shelters : [];

  return (
    <div className="flex h-[calc(100vh-140px)] gap-4">
      {/* Map */}
      <div className="flex-1 relative">
        <MapboxMap
          center={center}
          zoom={12}
          incidents={filteredIncidents}
          teams={visibleTeams}
          shelters={visibleShelters}
          onIncidentClick={setSelectedIncident}
          height="100%"
        />

        {/* Floating controls */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {/* Layer toggles */}
          <div className="bg-[#111d33]/95 backdrop-blur-xl border border-[#1a2d45] rounded-xl p-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Layers size={12} />
              <span className="font-medium">Layers</span>
            </div>
            {[
              { key: 'incidents', label: 'Incidents', icon: AlertTriangle, color: 'text-red-400', count: incidents.length },
              { key: 'teams', label: 'Teams', icon: Users, color: 'text-blue-400', count: teams.length },
              { key: 'shelters', label: 'Shelters', icon: Home, color: 'text-emerald-400', count: shelters.length },
            ].map(layer => (
              <button
                key={layer.key}
                onClick={() => setLayers(l => ({ ...l, [layer.key]: !l[layer.key] }))}
                className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs transition-colors ${
                  layers[layer.key] ? 'text-white bg-white/5' : 'text-slate-500'
                }`}
              >
                {layers[layer.key] ? <Eye size={12} /> : <EyeOff size={12} />}
                <layer.icon size={12} className={layers[layer.key] ? layer.color : ''} />
                <span>{layer.label}</span>
                <span className="ml-auto font-mono text-[10px] text-slate-500">{layer.count}</span>
              </button>
            ))}
          </div>

          {/* Severity filter */}
          <div className="bg-[#111d33]/95 backdrop-blur-xl border border-[#1a2d45] rounded-xl p-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Filter size={12} />
              <span className="font-medium">Severity</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {['all', 'extreme', 'critical', 'high', 'medium', 'low'].map(sev => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2 py-1 rounded text-[10px] font-mono transition-colors ${
                    severityFilter === sev
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'text-slate-500 hover:text-white bg-white/5'
                  }`}
                >
                  {sev === 'all' ? 'ALL' : sev.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex gap-2">
          {[
            { label: 'Incidents', value: statistics?.totalIncidents, color: 'text-amber-400' },
            { label: 'Critical', value: statistics?.criticalIncidents, color: 'text-red-400' },
            { label: 'Teams Active', value: statistics?.activeTeams, color: 'text-blue-400' },
            { label: 'Connection', value: connected ? 'LIVE' : 'OFFLINE', color: connected ? 'text-emerald-400' : 'text-red-400' },
          ].map(stat => (
            <div key={stat.label} className="bg-[#111d33]/90 backdrop-blur-xl border border-[#1a2d45] rounded-lg px-3 py-2 flex-1">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider">{stat.label}</div>
              <div className={`text-sm font-display font-bold ${stat.color}`}>{stat.value ?? '—'}</div>
            </div>
          ))}
        </div>

        {/* Toggle panel button */}
        <button
          onClick={() => setShowPanel(!showPanel)}
          className="absolute top-3 right-3 p-2 bg-[#111d33]/90 backdrop-blur-xl border border-[#1a2d45] rounded-lg text-slate-400 hover:text-white transition-colors"
        >
          {showPanel ? <ChevronRight size={14} /> : <Activity size={14} />}
        </button>
      </div>

      {/* Side panel */}
      {showPanel && (
        <div className="w-80 bg-[#111d33]/80 border border-[#1a2d45] rounded-xl backdrop-blur overflow-hidden flex flex-col">
          {/* Selected incident detail */}
          {selectedIncident ? (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a2d45]">
                <span className="text-sm font-medium text-white">Incident Detail</span>
                <button onClick={() => setSelectedIncident(null)} className="p-1 hover:bg-white/5 rounded">
                  <X size={14} className="text-slate-400" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-medium text-white">{selectedIncident.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{selectedIncident.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded"
                    style={{ background: `${SEVERITY_COLORS[selectedIncident.severity]}20`, color: SEVERITY_COLORS[selectedIncident.severity] }}>
                    {selectedIncident.severity?.toUpperCase()}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded"
                    style={{ background: `${STATUS_COLORS[selectedIncident.status]}20`, color: STATUS_COLORS[selectedIncident.status] }}>
                    {selectedIncident.status?.replace('_', ' ')}
                  </span>
                </div>
                <div className="text-xs text-slate-500 space-y-1">
                  <div className="flex items-center gap-1.5"><MapPin size={10} /> {selectedIncident.address || selectedIncident.district || '—'}</div>
                  <div className="flex items-center gap-1.5"><Users size={10} /> {selectedIncident.affected_count || 0} people affected</div>
                  <div className="flex items-center gap-1.5"><Activity size={10} /> {formatTimeAgo(selectedIncident.created_at)}</div>
                </div>
                {selectedIncident.ai_analysis && (
                  <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-3">
                    <div className="text-[10px] text-purple-400 font-medium mb-1">AI Analysis</div>
                    <p className="text-xs text-slate-400">{selectedIncident.ai_analysis.summary || JSON.stringify(selectedIncident.ai_analysis).substring(0, 200)}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Recent incidents feed */
            <div className="flex flex-col h-full">
              <div className="px-4 py-3 border-b border-[#1a2d45]">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-400" />
                  <span className="text-sm font-medium text-white">Recent Incidents</span>
                  <span className="text-[10px] font-mono text-slate-500 ml-auto">{incidents.length}</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-[#1a2d45]">
                {incidents.slice(0, 20).map(incident => (
                  <button
                    key={incident.id}
                    onClick={() => setSelectedIncident(incident)}
                    className="w-full text-left px-4 py-3 hover:bg-white/[0.02] transition-colors group"
                  >
                    <div className="flex items-start gap-2">
                      <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                        style={{ background: SEVERITY_COLORS[incident.severity] }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white truncate group-hover:text-amber-400 transition-colors">{incident.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] font-mono px-1 py-0.5 rounded"
                            style={{ background: `${SEVERITY_COLORS[incident.severity]}15`, color: SEVERITY_COLORS[incident.severity] }}>
                            {incident.severity?.toUpperCase()}
                          </span>
                          <span className="text-[9px] text-slate-600">{formatTimeAgo(incident.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
