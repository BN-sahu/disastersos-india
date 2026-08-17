'use client';
import { useEffect, useState } from 'react';
import { use as usePromise } from 'react';
import dynamic from 'next/dynamic';
import { Loader2, ShieldCheck, ShieldAlert, ShieldQuestion, Navigation } from 'lucide-react';
import { api, SEVERITY_COLORS } from '../../../lib/api';

const MapView = dynamic(() => import('../../../components/MapView'), { ssr: false });

const STATUS_META = {
  verified_genuine: { icon: ShieldCheck, label: 'Verified genuine', color: 'text-paddy' },
  verified_fake: { icon: ShieldAlert, label: 'Could not confirm', color: 'text-fog' },
  verifying: { icon: ShieldQuestion, label: 'Under review', color: 'text-amber-signal' },
  pending: { icon: Loader2, label: 'Processing', color: 'text-amber-signal' },
};

export default function SOSDetail({ params }) {
  const { id } = usePromise(params);
  const [data, setData] = useState(null);
  const [shelters, setShelters] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .getSOS(id)
      .then(async (d) => {
        setData(d);
        if (d.sos) {
          const s = await api.nearestShelters(d.sos.latitude, d.sos.longitude, d.sos.disaster_type).catch(() => ({ shelters: [] }));
          setShelters(s.shelters || []);
        }
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="max-w-2xl mx-auto px-4 py-10 text-siren font-body">{error}</div>;
  if (!data) return <div className="max-w-2xl mx-auto px-4 py-20 flex justify-center"><Loader2 className="animate-spin text-amber-signal" size={28} /></div>;

  const { sos, verification } = data;
  const meta = STATUS_META[sos.status] || STATUS_META.pending;
  const StatusIcon = meta.icon;
  const severityColor = verification ? SEVERITY_COLORS[verification.severity] : '#9FB0C0';

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-center gap-3">
        <StatusIcon size={28} className={meta.color} />
        <div>
          <div className="font-display text-2xl text-mist">{meta.label}</div>
          <div className="font-mono text-xs text-fog uppercase">{sos.disaster_type.replace('_', ' ')} · reported {new Date(sos.created_at).toLocaleString('en-IN')}</div>
        </div>
      </div>

      {verification && (
        <div className="rounded-lg border border-ink-border bg-ink-surface p-5 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Metric label="Probability" value={`${verification.probability}%`} />
            <Metric label="Confidence" value={`${verification.confidence_score}%`} />
            <div>
              <div className="font-body text-xs text-fog uppercase tracking-wide">Severity</div>
              <div className="mt-1 inline-block rounded px-2 py-1 font-display text-sm tracking-wide" style={{ background: `${severityColor}22`, color: severityColor }}>
                {verification.severity?.replace('_', ' ')}
              </div>
            </div>
          </div>
          <div>
            <div className="font-body text-xs text-fog uppercase tracking-wide mb-1">Reasoning</div>
            <p className="font-body text-sm text-mist">{verification.reasoning}</p>
          </div>
          <div>
            <div className="font-body text-xs text-fog uppercase tracking-wide mb-1">Recommended response</div>
            <p className="font-body text-sm text-mist">{verification.recommended_response}</p>
          </div>
        </div>
      )}

      {shelters.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-xl text-mist flex items-center gap-2"><Navigation size={18} className="text-amber-signal" /> Nearest safe point</h2>
          <MapView
            center={[sos.latitude, sos.longitude]}
            markers={[
              { id: 'sos', latitude: sos.latitude, longitude: sos.longitude, color: '#E13438', label: 'You are here' },
              ...shelters.map((s) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, color: '#4C9A6A', label: `${s.name} · ${s.distanceKm}km` })),
            ]}
          />
          <div className="rounded-lg border border-ink-border bg-ink-surface divide-y divide-ink-border">
            {shelters.slice(0, 3).map((s) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-3 font-body text-sm">
                <div>
                  <div className="text-mist">{s.name}</div>
                  <div className="text-fog text-xs uppercase">{s.type.replace('_', ' ')}</div>
                </div>
                <div className="text-right font-mono text-xs text-fog">
                  {s.distanceKm}km · ~{s.etaMinutes} min
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div>
      <div className="font-body text-xs text-fog uppercase tracking-wide">{label}</div>
      <div className="font-display text-2xl text-mist mt-1">{value}</div>
    </div>
  );
}
