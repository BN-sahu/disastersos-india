'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Activity, ShieldCheck, ShieldAlert, Clock } from 'lucide-react';
import { api } from '../../../lib/api';
import StatCard from '../../../components/StatCard';

const MapView = dynamic(() => import('../../../components/MapView'), { ssr: false });

const INDIA_CENTER = [22.9734, 78.6569];

export default function GovDashboard() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [heatmap, setHeatmap] = useState([]);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = typeof window !== 'undefined' ? sessionStorage.getItem('disastersos_admin_token') : null;
    if (!t) return router.push('/gov/login');
    setToken(t);
  }, [router]);

  useEffect(() => {
    if (!token) return;
    Promise.all([api.dashboard(token), api.heatmap(token), api.listSOS({ limit: 10 }, token)])
      .then(([d, h, r]) => {
        setDashboard(d);
        setHeatmap(h.points || []);
        setReports(r.data || []);
      })
      .catch((err) => setError(err.message));
  }, [token]);

  if (error) return <div className="max-w-6xl mx-auto px-4 py-10 text-siren font-body">{error}</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-mist mb-6">Operations Dashboard</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Activity} label="Active reports" value={sumStatuses(dashboard, ['pending', 'verifying', 'verified_genuine'])} />
        <StatCard icon={ShieldCheck} label="Verified genuine" value={dashboard?.byStatus?.verified_genuine ?? '—'} accent="text-paddy" />
        <StatCard icon={ShieldAlert} label="Could not confirm" value={dashboard?.byStatus?.verified_fake ?? '—'} accent="text-fog" />
        <StatCard icon={Clock} label="Avg. verify time" value={dashboard ? `${dashboard.avgVerificationSeconds}s` : '—'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <MapView
            center={INDIA_CENTER}
            zoom={5}
            height={480}
            markers={heatmap.map((p, i) => ({ id: i, latitude: p.latitude, longitude: p.longitude, severity: p.severity, label: p.disaster_type }))}
          />
        </div>
        <div className="rounded-lg border border-ink-border bg-ink-surface divide-y divide-ink-border overflow-hidden">
          <div className="px-4 py-3 font-body text-sm text-fog uppercase tracking-wide">Recent reports</div>
          {reports.length === 0 && <div className="px-4 py-6 font-body text-sm text-fog">No reports yet.</div>}
          {reports.map((r) => (
            <div key={r.id} className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="font-body text-sm text-mist">{r.disaster_type.replace('_', ' ')}</span>
                <span className="font-mono text-xs text-fog">{r.district || '—'}</span>
              </div>
              <div className="font-mono text-xs text-fog mt-1">
                {r.status} · {new Date(r.created_at).toLocaleTimeString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function sumStatuses(dashboard, keys) {
  if (!dashboard) return '—';
  return keys.reduce((sum, k) => sum + (dashboard.byStatus?.[k] || 0), 0);
}
