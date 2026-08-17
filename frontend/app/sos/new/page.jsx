'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPinned, Loader2, Siren } from 'lucide-react';
import { api, DISASTER_TYPES } from '../../../lib/api';

export default function NewSOS() {
  const router = useRouter();
  const [disasterType, setDisasterType] = useState('');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function useMyLocation() {
    setLocating(true);
    setError(null);
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setError(`Could not get location: ${err.message}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!disasterType) return setError('Choose a disaster type.');
    if (!coords) return setError('Share your location so we can verify and route you.');

    setSubmitting(true);
    setError(null);
    try {
      // Guest token — replace with a real citizen session if the user is logged in.
      const { token } = await api.guestLogin();
      const { sos } = await api.createSOS(
        {
          disasterType,
          description,
          latitude: coords.latitude,
          longitude: coords.longitude,
          deviceInfo: { userAgent: navigator.userAgent },
        },
        token
      );
      router.push(`/sos/${sos.id}`);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <h1 className="font-display text-4xl text-mist flex items-center gap-2">
        <Siren className="text-siren" /> Send SOS
      </h1>
      <p className="font-body text-fog mt-2 text-sm">
        This takes under a minute. Every field except description is required.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div>
          <label className="block font-body text-sm text-fog mb-2">Disaster type</label>
          <div className="grid grid-cols-3 gap-2">
            {DISASTER_TYPES.map((d) => (
              <button
                type="button"
                key={d.value}
                onClick={() => setDisasterType(d.value)}
                className={`rounded-lg border px-3 py-3 text-sm font-body transition ${
                  disasterType === d.value
                    ? 'border-siren bg-siren/10 text-mist'
                    : 'border-ink-border bg-ink-surface text-fog hover:border-amber-signal/50'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-body text-sm text-fog mb-2">Location</label>
          <button
            type="button"
            onClick={useMyLocation}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-ink-border bg-ink-surface px-4 py-3 font-body text-sm text-mist hover:border-amber-signal/50 transition"
          >
            {locating ? <Loader2 size={16} className="animate-spin" /> : <MapPinned size={16} />}
            {coords ? `Location captured: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}` : 'Use my current location'}
          </button>
        </div>

        <div>
          <label className="block font-body text-sm text-fog mb-2">What's happening? (optional but helps verification)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="e.g. Water entering ground floor, still rising"
            className="w-full rounded-lg border border-ink-border bg-ink-surface px-4 py-3 font-body text-sm text-mist placeholder:text-fog/60 focus:border-amber-signal outline-none"
          />
        </div>

        {error && <p className="font-body text-sm text-siren">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-siren px-4 py-4 font-display text-xl tracking-wide text-white shadow-lg shadow-siren/30 disabled:opacity-60"
        >
          {submitting ? <Loader2 size={20} className="animate-spin" /> : <Siren size={20} />}
          {submitting ? 'Verifying…' : 'Send SOS'}
        </button>
      </form>
    </div>
  );
}
