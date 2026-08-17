'use client';
import Link from 'next/link';
import { Siren, Shield } from 'lucide-react';
import { useLanguage, translations } from '../lib/i18n';

export default function Navbar() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className="sticky top-0 z-20">
      <div className="bg-siren text-white text-xs font-body text-center py-1.5 px-4">
        {t('callEmergency')}
      </div>
      <nav className="bg-ink/95 backdrop-blur border-b border-ink-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-display text-xl tracking-wide text-mist">
            <Siren size={20} className="text-amber-signal" />
            {t('appName')}
          </Link>
          <div className="flex items-center gap-4 font-body text-sm">
            <Link href="/" className="text-fog hover:text-mist transition-colors">{t('home')}</Link>
            <Link href="/sos/new" className="text-fog hover:text-mist transition-colors">{t('sendSOS')}</Link>
            <Link href="/gov/login" className="flex items-center gap-1 text-fog hover:text-mist transition-colors">
              <Shield size={14} /> {t('govPortal')}
            </Link>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="bg-ink-surface border border-ink-border rounded px-2 py-1 text-fog text-xs"
              aria-label="Language"
            >
              {Object.keys(translations).map((code) => (
                <option key={code} value={code}>{code.toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>
      </nav>
    </div>
  );
}
