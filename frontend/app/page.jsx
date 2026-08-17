'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, CloudRain, Home as HomeIcon, ShieldCheck, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { useLanguage } from '../lib/i18n';

const DEFAULT_CENTER = { latitude: 13.0827, longitude: 80.2707, name: 'Chennai, Tamil Nadu' }; // fallback demo center

export default function CitizenHome() {
  const { t } = useLanguage();
  const [coords, setCoords] = useState(null);
  const [shelters, setShelters] = useState(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => setCoords(DEFAULT_CENTER)
      );
    } else {
      setCoords(DEFAULT_CENTER);
    }
  }, []);

  useEffect(() => {
    if (!coords) return;
    api
      .nearestShelters(coords.latitude, coords.longitude, 'flood')
      .then((d) => setShelters(d.shelters))
      .catch(() => setShelters([]));
  }, [coords]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Hero */}
      <section className="flex flex-col items-center text-center py-10">
        <p className="font-mono text-xs tracking-[0.2em] text-amber-signal uppercase mb-3">India · AI-verified emergency response</p>
        <h1 className="font-display text-5xl sm:text-6xl tracking-wide text-mist max-w-2xl">
          One report. Verified fast. A safe route back.
        </h1>
        <p className="font-body text-fog mt-4 max-w-xl">
          DisasterSOS India checks your report against live weather, news, and historical patterns in
          seconds — so real emergencies get resources, and false alarms don't crowd out the ones that matter.
        </p>

        {/* Signature element: a slow radar sweep behind the primary action */}
        <Link href="/sos/new" className="relative mt-10 group">
          <span
            className="absolute inset-[-24px] rounded-full opacity-70 animate-radar-sweep"
            style={{
              background: 'conic-gradient(from 0deg, transparent 0%, #F5A62355 12%, transparent 24%)',
            }}
            aria-hidden="true"
          />
          <span className="relative flex items-center gap-2 rounded-full bg-siren px-10 py-5 font-display text-2xl tracking-wide text-white shadow-lg shadow-siren/30 group-hover:brightness-110 transition">
            {t('sendSOS')} <ArrowRight size={22} />
          </span>
        </Link>
        <p className="font-mono text-xs text-fog mt-4">{t('callEmergency')}</p>
      </section>

      {/* Quick context row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
        <div className="rounded-lg border border-ink-border bg-ink-surface p-4">
          <div className="flex items-center gap-2 text-fog text-sm"><MapPin size={16} /> {t('location')}</div>
          <div className="mt-2 font-mono text-mist text-sm">
            {coords ? `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}` : 'Locating…'}
          </div>
        </div>
        <div className="rounded-lg border border-ink-border bg-ink-surface p-4">
          <div className="flex items-center gap-2 text-fog text-sm"><HomeIcon size={16} /> Nearby safe points</div>
          <div className="mt-2 font-display text-2xl text-mist">
            {shelters ? shelters.length : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-ink-border bg-ink-surface p-4">
          <div className="flex items-center gap-2 text-fog text-sm"><CloudRain size={16} /> Conditions</div>
          <div className="mt-2 font-body text-sm text-fog">Checked automatically when you send a report</div>
        </div>
      </section>

      {/* How it works — genuinely sequential, so numbering is earned here */}
      <section className="mt-14">
        <h2 className="font-display text-2xl text-mist mb-4 flex items-center gap-2">
          <ShieldCheck size={20} className="text-paddy" /> How verification works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-body text-sm text-fog">
          {[
            ['01', 'You report', 'Type, location, and anything you can attach — takes seconds.'],
            ['02', 'We check', 'Live weather, news, historical patterns, and geography, in parallel.'],
            ['03', 'AI verifies', 'A calibrated verdict with probability, confidence, and severity.'],
            ['04', 'You\u2019re routed', 'The nearest safe point, with a route away from known hazards.'],
          ].map(([n, title, body]) => (
            <div key={n} className="rounded-lg border border-ink-border bg-ink-surface p-4">
              <div className="font-mono text-amber-signal text-xs">{n}</div>
              <div className="font-display text-lg text-mist mt-1">{title}</div>
              <div className="mt-1">{body}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
