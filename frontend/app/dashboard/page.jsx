'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle, Users, Package, Home, Activity, Clock,
  HeartPulse, Shield, TrendingUp, Zap, BrainCircuit, Sparkles,
  RefreshCw, Map, ChevronRight, Radio
} from 'lucide-react';
import { useDisaster } from '../../context/DisasterContext';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../context/AuthContext';
import { SEVERITY_COLORS, STATUS_COLORS, formatTimeAgo, formatTime } from '../../lib/api';
import { api } from '../../lib/api';

const MapboxMap = dynamic(() => import('../../components/MapboxMap'), {
  ssr: false,
  loading: () => (
    <div className="h-full bg-[#0a1628] rounded-xl border border-[#1a2d45] flex items-center justify-center">
      <div className="animate-spin w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full" />
    </div>
  ),
});

export default function DashboardPage() {
  const {
    activeDisaster, statistics, incidents, requests, teams, alerts,
    resources, shelters, aiSummary, setAiSummary, lastUpdated, loading,
    realtimeEvents
  } = useDisaster();
  const { connected, on } = useSocket();
  const { token } = useAuth();
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Listen for real-time updates
  useEffect(() => {
    on('incident:created', () => {});
    on('incident:critical', () => {});
    on('alert:new', () => {});
  }, [on]);

  async function refreshSummary() {
    if (!activeDisaster?.id || summaryLoading) return;
    setSummaryLoading(true);
    try {
      const { summary } = await api.getSituationSummary(activeDisaster.id, token);
      setAiSummary(summary);
    } catch (err) {
      console.warn('Failed to refresh AI summary:', err.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm text-slate-500">Loading operations data...</p>
        </div>
      </div>
    );
  }

  const criticalIncidents = incidents
    .filter(i => ['critical', 'extreme'].includes(i.severity) && i.status !== 'resolved')
    .sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0))
    .slice(0, 5);

  const activeRequests = requests
    .filter(r => ['open', 'assigned', 'in_progress'].includes(r.status))
    .sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0))
    .slice(0, 5);

  const shortageResources = resources.filter(r => ['critical', 'depleted'].includes(r.status));

  const mapCenter = activeDisaster?.center_longitude && activeDisaster?.center_latitude
    ? [activeDisaster.center_longitude, activeDisaster.center_latitude]
    : [80.2707, 13.0827];

  return (
    <div className="space-y-4">
      {/* Connection indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-1.5 text-xs font-mono ${connected ? 'text-emerald-400' : 'text-red-400'}`}>
            <Radio size={10} className={connected ? 'animate-pulse' : ''} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </div>
          {lastUpdated && (
            <span className="text-[10px] text-slate-600 font-mono">
              Updated {formatTime(lastUpdated)}
            </span>
          )}
        </div>
        <Link href="/dashboard/map" className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors">
          <Map size={12} /> Open Live Map <ChevronRight size={10} />
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard icon={Activity} label="Total Incidents" value={statistics.totalIncidents}
          accent={statistics.criticalIncidents > 0 ? 'text-red-400' : 'text-amber-400'}
          sub={`${statistics.criticalIncidents} critical`} pulse={statistics.criticalIncidents > 0} />
        <StatCard icon={HeartPulse} label="Affected People" value={statistics.totalAffected?.toLocaleString()}
          accent="text-orange-400" />
        <StatCard icon={Users} label="Active Teams" value={`${statistics.activeTeams}/${statistics.activeTeams + statistics.availableTeams}`}
          accent="text-blue-400" sub={`${statistics.availableTeams} available`} />
        <StatCard icon={Package} label="Resource Shortages" value={statistics.resourceShortages}
          accent={statistics.resourceShortages > 0 ? 'text-red-400' : 'text-emerald-400'}
          sub={statistics.resourceShortages > 0 ? 'Action needed' : 'All stocked'} pulse={statistics.resourceShortages > 2} />
        <StatCard icon={Home} label="Shelter Usage" value={`${Math.round((statistics.shelterOccupancy / Math.max(statistics.shelterCapacity, 1)) * 100)}%`}
          accent="text-cyan-400" sub={`${statistics.shelterOccupancy}/${statistics.shelterCapacity}`} />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column — Critical Incidents + Mini Map */}
        <div className="lg:col-span-2 space-y-4">
          {/* Mini Map */}
          <Panel title="Situational Map" icon={Map} iconColor="text-blue-400"
            action={<Link href="/dashboard/map" className="text-[10px] text-amber-400 hover:text-amber-300">Full Map →</Link>}>
            <div className="h-[260px]">
              <MapboxMap
                center={mapCenter}
                zoom={11}
                incidents={incidents.slice(0, 30)}
                teams={teams}
                shelters={shelters}
                height="100%"
              />
            </div>
          </Panel>

          {/* Critical Incidents */}
          <Panel title="Critical Incidents" icon={AlertTriangle} iconColor="text-red-400"
            badge={criticalIncidents.length} badgeColor="bg-red-500/20 text-red-400"
            action={<Link href="/incidents" className="text-[10px] text-amber-400 hover:text-amber-300">View All →</Link>}>
            {criticalIncidents.length === 0 ? (
              <EmptyState message="No critical incidents at this time" />
            ) : (
              <div className="divide-y divide-[#1a2d45]">
                {criticalIncidents.map((incident) => (
                  <div key={incident.id} className="px-4 py-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full flex-shrink-0 animate-pulse"
                            style={{ background: SEVERITY_COLORS[incident.severity] }} />
                          <span className="text-sm font-medium text-white truncate">{incident.title}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-1">{incident.description}</p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                            style={{ background: `${SEVERITY_COLORS[incident.severity]}20`, color: SEVERITY_COLORS[incident.severity] }}>
                            {incident.severity?.toUpperCase()}
                          </span>
                          <span className="text-[10px] text-slate-500">{incident.address || incident.district}</span>
                          <span className="text-[10px] text-slate-600">{formatTimeAgo(incident.created_at)}</span>
                        </div>
                      </div>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Users size={10} /> {incident.affected_count || 0}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Active Emergency Requests */}
          <Panel title="Emergency Requests" icon={HeartPulse} iconColor="text-orange-400"
            badge={activeRequests.length} badgeColor="bg-orange-500/20 text-orange-400"
            action={<Link href="/requests" className="text-[10px] text-amber-400 hover:text-amber-300">View All →</Link>}>
            {activeRequests.length === 0 ? (
              <EmptyState message="No active emergency requests" />
            ) : (
              <div className="divide-y divide-[#1a2d45]">
                {activeRequests.map((req) => (
                  <div key={req.id} className="px-4 py-3 hover:bg-white/[0.02] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="text-sm text-white">{req.title}</span>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">
                            {req.type?.replace('_', ' ')?.toUpperCase()}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded"
                            style={{ background: `${STATUS_COLORS[req.status]}20`, color: STATUS_COLORS[req.status] }}>
                            {req.status}
                          </span>
                          <span className="text-[10px] text-slate-500">{req.people_affected} people</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-600">{formatTimeAgo(req.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Right column — Status panels */}
        <div className="space-y-4">
          {/* AI Situation Summary */}
          <Panel title="AI Situation Summary" icon={BrainCircuit} iconColor="text-purple-400"
            action={
              <button onClick={refreshSummary} disabled={summaryLoading}
                className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-white transition-colors">
                <RefreshCw size={12} className={summaryLoading ? 'animate-spin' : ''} />
              </button>
            }>
            {aiSummary ? (
              <div className="px-4 py-3 space-y-3 text-xs">
                <div>
                  <div className="text-[10px] text-purple-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Sparkles size={9} /> AI-Assisted Analysis
                  </div>
                  <p className="text-slate-300">{aiSummary.overallStatus || 'Analyzing...'}</p>
                </div>
                {aiSummary.criticalIssues?.length > 0 && (
                  <div>
                    <div className="text-red-400 font-medium mb-1">Critical Issues</div>
                    <ul className="space-y-1">
                      {aiSummary.criticalIssues.slice(0, 3).map((issue, i) => (
                        <li key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {aiSummary.recommendations?.length > 0 && (
                  <div>
                    <div className="text-emerald-400 font-medium mb-1">Recommendations</div>
                    <ul className="space-y-1">
                      {aiSummary.recommendations.slice(0, 3).map((rec, i) => (
                        <li key={i} className="text-slate-400 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {aiSummary.riskLevel && (
                  <div className={`px-3 py-2 rounded-lg text-center font-mono text-xs font-bold ${
                    aiSummary.riskLevel === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    aiSummary.riskLevel === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                    'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  }`}>
                    RISK LEVEL: {aiSummary.riskLevel}
                  </div>
                )}
              </div>
            ) : (
              <div className="px-4 py-6 text-center">
                <BrainCircuit size={24} className="text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500 mb-2">No AI summary available</p>
                <button onClick={refreshSummary} disabled={summaryLoading || !activeDisaster}
                  className="px-3 py-1.5 bg-purple-500/20 text-purple-400 rounded-lg text-[10px] hover:bg-purple-500/30 disabled:opacity-40 transition-colors">
                  {summaryLoading ? 'Generating...' : 'Generate Summary'}
                </button>
              </div>
            )}
          </Panel>

          {/* Team Status */}
          <Panel title="Rescue Teams" icon={Shield} iconColor="text-blue-400"
            action={<Link href="/teams" className="text-[10px] text-amber-400 hover:text-amber-300">View All →</Link>}>
            <div className="divide-y divide-[#1a2d45]">
              {teams.slice(0, 6).map((team) => (
                <div key={team.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <span className="text-sm text-white truncate block">{team.name}</span>
                    <span className="text-[10px] text-slate-500">{team.current_mission || team.specialization || '—'}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-mono"
                    style={{ background: `${STATUS_COLORS[team.status]}20`, color: STATUS_COLORS[team.status] }}>
                    {team.status?.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          {/* Resource Shortages */}
          <Panel title="Resource Alerts" icon={Package} iconColor="text-red-400"
            badge={shortageResources.length} badgeColor="bg-red-500/20 text-red-400">
            {shortageResources.length === 0 ? (
              <div className="px-4 py-4 text-sm text-emerald-400 flex items-center gap-2">
                <Zap size={14} /> All resources adequately stocked
              </div>
            ) : (
              <div className="divide-y divide-[#1a2d45]">
                {shortageResources.map((r) => (
                  <div key={r.id} className="px-4 py-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-white">{r.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                        r.status === 'depleted' ? 'bg-red-500/20 text-red-400' : 'bg-orange-500/20 text-orange-400'
                      }`}>
                        {r.status}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-[#1a2d45] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.round((r.available / Math.max(r.quantity, 1)) * 100)}%`,
                          background: r.status === 'depleted' ? '#ef4444' : '#f59e0b',
                        }} />
                    </div>
                    <span className="text-[10px] text-slate-500">{r.available}/{r.quantity} {r.unit} available</span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Shelter Capacity */}
          <Panel title="Shelter Status" icon={Home} iconColor="text-cyan-400"
            action={<Link href="/shelters" className="text-[10px] text-amber-400 hover:text-amber-300">View All →</Link>}>
            <div className="divide-y divide-[#1a2d45]">
              {shelters.slice(0, 5).map((sh) => {
                const pct = sh.capacity ? Math.round((sh.current_occupancy / sh.capacity) * 100) : 0;
                return (
                  <div key={sh.id} className="px-4 py-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-white truncate">{sh.name}</span>
                      <span className="text-[10px] text-slate-500">{pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 bg-[#1a2d45] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          background: pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#10b981',
                        }} />
                    </div>
                    <span className="text-[10px] text-slate-500">{sh.current_occupancy}/{sh.capacity || '?'} occupancy</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Real-time Activity Feed */}
          <Panel title="Live Activity" icon={Activity} iconColor="text-slate-400">
            <div className="divide-y divide-[#1a2d45] max-h-48 overflow-y-auto">
              {(realtimeEvents?.length > 0 ? realtimeEvents : incidents).slice(0, 10).map((item, i) => (
                <div key={item.id || i} className="px-4 py-2 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{ background: item.severity ? SEVERITY_COLORS[item.severity] : '#F5A623' }} />
                  <span className="text-[11px] text-slate-400 truncate flex-1">
                    {item.message || item.title}
                  </span>
                  <span className="text-[10px] text-slate-600 flex-shrink-0 font-mono">
                    {formatTimeAgo(item.timestamp || item.created_at)}
                  </span>
                </div>
              ))}
              {(!realtimeEvents || realtimeEvents.length === 0) && incidents.length === 0 && (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  Waiting for activity...
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent = 'text-amber-400', sub, pulse = false }) {
  return (
    <div className={`bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-4 backdrop-blur transition-all hover:border-[#2a4060] ${
      pulse ? 'animate-pulse-slow' : ''
    }`}>
      <div className="flex items-center gap-2 text-slate-500 mb-2">
        <Icon size={14} />
        <span className="text-[11px] uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl font-display font-bold ${accent}`}>{value ?? '—'}</div>
      {sub && <div className="text-[10px] text-slate-500 mt-1">{sub}</div>}
    </div>
  );
}

function Panel({ title, icon: Icon, iconColor = 'text-amber-400', badge, badgeColor, action, children }) {
  return (
    <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl overflow-hidden backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1a2d45]">
        <div className="flex items-center gap-2">
          <Icon size={16} className={iconColor} />
          <span className="text-sm font-medium text-white">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          {badge != null && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeColor || 'bg-amber-500/20 text-amber-400'}`}>
              {badge}
            </span>
          )}
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="px-4 py-8 text-center text-sm text-slate-500">{message}</div>
  );
}
