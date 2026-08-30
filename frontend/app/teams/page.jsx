'use client';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { STATUS_COLORS } from '../../lib/api';
import { CardGridSkeleton } from '../../components/LoadingSkeletons';
import { Users, MapPin, Wrench, Radio } from 'lucide-react';

export default function TeamsPage() {
  const { teams, loading } = useDisaster();

  if (loading) {
    return <AppLayout><div className="space-y-4"><CardGridSkeleton cards={8} cols={2} /></div></AppLayout>;
  }

  const byStatus = {
    on_mission: teams.filter(t => t.status === 'on_mission'),
    dispatched: teams.filter(t => t.status === 'dispatched'),
    available: teams.filter(t => t.status === 'available'),
    other: teams.filter(t => !['on_mission','dispatched','available'].includes(t.status)),
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <Users size={22} className="text-blue-400" /> Rescue Teams
          <span className="text-sm font-mono text-slate-500 ml-2">{teams.length} total</span>
        </h1>

        {/* Status summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'On Mission', count: byStatus.on_mission.length, color: 'text-orange-400', bg: 'bg-orange-500/10' },
            { label: 'Dispatched', count: byStatus.dispatched.length, color: 'text-blue-400', bg: 'bg-blue-500/10' },
            { label: 'Available', count: byStatus.available.length, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            { label: 'Other', count: byStatus.other.length, color: 'text-slate-400', bg: 'bg-slate-500/10' },
          ].map(s => (
            <div key={s.label} className={`${s.bg} border border-[#1a2d45] rounded-xl p-4`}>
              <div className={`text-3xl font-display font-bold ${s.color}`}>{s.count}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Team cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map(team => (
            <div key={team.id} className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-4 backdrop-blur hover:border-[#2a4060] transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-medium text-white">{team.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{team.team_type} • {team.specialization || '—'}</p>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-full font-mono"
                  style={{ background: `${STATUS_COLORS[team.status]}20`, color: STATUS_COLORS[team.status] }}>
                  {team.status?.replace('_', ' ')}
                </span>
              </div>

              {team.current_mission && (
                <div className="mt-3 px-3 py-2 bg-[#0a1628] rounded-lg border border-[#1a2d45]">
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Current Mission</div>
                  <p className="text-xs text-amber-400 mt-0.5">{team.current_mission}</p>
                </div>
              )}

              <div className="flex items-center gap-4 mt-3">
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <Users size={10} /> {team.member_count || '?'} members
                </span>
                {team.current_latitude && (
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <MapPin size={10} /> {team.current_latitude?.toFixed(3)}, {team.current_longitude?.toFixed(3)}
                  </span>
                )}
                {team.equipment && (
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Wrench size={10} /> {Array.isArray(team.equipment) ? team.equipment.length : 0} items
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
