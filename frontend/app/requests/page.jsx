'use client';
import { useState } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { STATUS_COLORS, formatTimeAgo } from '../../lib/api';
import { ListSkeleton } from '../../components/LoadingSkeletons';
import { HandHelping, Search, Users, Clock, MapPin } from 'lucide-react';

const PRIORITY_COLORS = { low: '#4C9A6A', medium: '#F5A623', high: '#EF7B2E', critical: '#E13438', life_threatening: '#8E1F2B' };

export default function RequestsPage() {
  const { requests, loading } = useDisaster();
  const [filter, setFilter] = useState({ priority: '', status: '', type: '' });

  if (loading) {
    return <AppLayout><div className="space-y-4"><ListSkeleton rows={8} /></div></AppLayout>;
  }

  const filtered = requests.filter(r => {
    if (filter.priority && r.priority !== filter.priority) return false;
    if (filter.status && r.status !== filter.status) return false;
    if (filter.type && r.type !== filter.type) return false;
    return true;
  });

  return (
    <AppLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <HandHelping size={22} className="text-orange-400" /> Emergency Requests
          <span className="text-sm font-mono text-slate-500 ml-2">{filtered.length} total</span>
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}
            className="bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 text-sm text-slate-300 outline-none">
            <option value="">All Priorities</option>
            {Object.keys(PRIORITY_COLORS).map(p => <option key={p} value={p}>{p.replace('_',' ')}</option>)}
          </select>
          <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
            className="bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 text-sm text-slate-300 outline-none">
            <option value="">All Statuses</option>
            {['open','assigned','in_progress','completed','cancelled'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
          <select value={filter.type} onChange={e => setFilter(f => ({ ...f, type: e.target.value }))}
            className="bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 text-sm text-slate-300 outline-none">
            <option value="">All Types</option>
            {['medical','food_water','rescue','evacuation','shelter','missing_person','other'].map(t =>
              <option key={t} value={t}>{t.replace('_',' ')}</option>
            )}
          </select>
        </div>

        <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl overflow-hidden backdrop-blur">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-500">No requests match your filters</div>
          ) : (
            <div className="divide-y divide-[#1a2d45]">
              {filtered.map(req => (
                <div key={req.id} className="px-4 py-3.5 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-start gap-3">
                    <span className="w-3 h-3 rounded-full mt-1 flex-shrink-0"
                      style={{ background: PRIORITY_COLORS[req.priority] }} />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-white">{req.title}</span>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{req.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                          style={{ background: `${PRIORITY_COLORS[req.priority]}15`, color: PRIORITY_COLORS[req.priority] }}>
                          {req.priority?.replace('_',' ')?.toUpperCase()}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded"
                          style={{ background: `${STATUS_COLORS[req.status]}15`, color: STATUS_COLORS[req.status] }}>
                          {req.status}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <MapPin size={9} /> {req.address || '—'}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Users size={9} /> {req.people_affected} people
                        </span>
                        <span className="text-[10px] text-slate-600 flex items-center gap-1 ml-auto">
                          <Clock size={9} /> {formatTimeAgo(req.created_at)}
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
