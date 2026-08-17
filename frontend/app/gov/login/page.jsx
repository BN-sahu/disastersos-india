'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Loader2 } from 'lucide-react';
import { api } from '../../../lib/api';

export default function GovLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token } = await api.adminLogin(email, password);
      sessionStorage.setItem('disastersos_admin_token', token);
      router.push('/gov/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <div className="flex flex-col items-center text-center mb-8">
        <Shield size={32} className="text-amber-signal mb-2" />
        <h1 className="font-display text-3xl text-mist">Government Portal</h1>
        <p className="font-body text-sm text-fog mt-1">Restricted access. Accounts are provisioned by your administrator.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          required
          placeholder="Official email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-ink-border bg-ink-surface px-4 py-3 font-body text-sm text-mist placeholder:text-fog/60 focus:border-amber-signal outline-none"
        />
        <input
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-ink-border bg-ink-surface px-4 py-3 font-body text-sm text-mist placeholder:text-fog/60 focus:border-amber-signal outline-none"
        />
        {error && <p className="font-body text-sm text-siren">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-amber-signal px-4 py-3 font-display text-lg tracking-wide text-ink disabled:opacity-60"
        >
          {loading && <Loader2 size={18} className="animate-spin" />}
          Sign in
        </button>
      </form>
    </div>
  );
}
