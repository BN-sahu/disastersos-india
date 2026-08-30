'use client';
import { useState } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { SEVERITY_COLORS, STATUS_COLORS, formatTimeAgo } from '../../lib/api';
import { ListSkeleton } from '../../components/LoadingSkeletons';
import { AlertTriangle, Filter, Search, MapPin, Users, Clock, ChevronRight } from 'lucide-react';

export default function IncidentsPage() {
  const { incidents, loading } = useDisaster();
  const [filter, setFilter] = useState({ severity: '', status: '', type: '', search: '' });

  if (loading) {
    return <AppLayout><div className="space-y-4"><ListSkeleton rows={8} /></div></AppLayout>;
  }

  const filtered = incidents.filter(i => {
    if (filter.severity && i.severity !== filter.severity) return false;
    if (filter.status && i.status !== filter.status) return false;
    if (filter.type && i.type !== filter.type) return false;
    if (filter.search && !i.title?.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  return (
    <AppLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display text-white flex items-center gap-2">
            <AlertTriangle size={22} className="text-amber-400" /> Incidents
            <span className="text-sm font-mono text-slate-500 ml-2">{filtered.length} total</span>
          </h1>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 flex-1 max-w-xs">
            <Search size={14} className="text-slate-500" />
            <input type="text" placeholder="Search incidents..." value={filter.search}
              onChange={e => setFilter(f => ({ ...f, search: e.target.value }))}
              className="bg-transparent text-sm text-white placeholder:text-slate-500 outline-none w-full" />
          </div>
          <select value={filter.severity} onChange={e => setFilter(f => ({ ...f, severity: e.target.value }))}
            className="bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 text-sm text-slate-300 outline-none">
            <option value="">All Severities</option>
            {['low','medium','high','critical','extreme'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
            className="bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 text-sm text-slate-300 outline-none">
            <option value="">All Statuses</option>
            {['reported','confirmed','in_progress','resolved','false_alarm'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
        </div>

        {/* Incident list */}
        <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl overflow-hidden backdrop-blur">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-500">No incidents match your filters</div>
          ) : (
            <div className="divide-y divide-[#1a2d45]">
              {filtered.map(incident => (
                <div key={incident.id} className="px-4 py-3.5 hover:bg-white/[0.02] transition-colors cursor-pointer group">
                  <div className="flex items-start gap-3">
                    <span className="w-3 h-3 rounded-full mt-1 flex-shrink-0 ring-2 ring-offset-2 ring-offset-[#111d33]"
                      style={{ background: SEVERITY_COLORS[incident.severity], ringColor: SEVERITY_COLORS[incident.severity] + '40' }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-white">{incident.title}</span>
                        <ChevronRight size={14} className="text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{incident.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                          style={{ background: `${SEVERITY_COLORS[incident.severity]}15`, color: SEVERITY_COLORS[incident.severity] }}>
                          {incident.severity?.toUpperCase()}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded"
                          style={{ background: `${STATUS_COLORS[incident.status]}15`, color: STATUS_COLORS[incident.status] }}>
                          {incident.status?.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <MapPin size={9} /> {incident.address || incident.district || '—'}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Users size={9} /> {incident.affected_count || 0} affected
                        </span>
                        <span className="text-[10px] text-slate-600 flex items-center gap-1 ml-auto">
                          <Clock size={9} /> {formatTimeAgo(incident.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
