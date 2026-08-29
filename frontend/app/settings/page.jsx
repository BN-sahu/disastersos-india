'use client';
import { useState, useEffect } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useDisaster } from '../../context/DisasterContext';
import {
  Settings, User, Bell, Monitor, Radio, Shield, Info,
  RefreshCw, Check, Moon, Globe
} from 'lucide-react';

export default function SettingsPage() {
  const { user, token, isAdmin, isResponder } = useAuth();
  const { socketRef, lastUpdated, refreshAll } = useDisaster();
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [notifications, setNotifications] = useState({
    criticalIncidents: true,
    newAlerts: true,
    teamUpdates: true,
    resourceShortages: true,
    shelterWarnings: true,
    aiSummaries: false,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const socket = socketRef?.current;
    if (socket) {
      const update = () => setSocketStatus(socket.connected ? 'connected' : 'disconnected');
      update();
      socket.on('connect', update);
      socket.on('disconnect', update);
      return () => {
        socket.off('connect', update);
        socket.off('disconnect', update);
      };
    }
  }, [socketRef]);

  const handleNotificationToggle = (key) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
    setSaved(false);
  };

  const savePreferences = () => {
    // In production, save to backend
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('disastersos_notification_prefs', JSON.stringify(notifications));
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <Settings size={22} className="text-amber-400" /> Settings
        </h1>

        {/* Profile Section */}
        <Section icon={User} title="Profile" color="text-blue-400">
          <div className="space-y-3">
            <InfoRow label="Name" value={user?.name || 'Not set'} />
            <InfoRow label="Role" value={user?.role?.replace('_', ' ') || 'Guest'} />
            <InfoRow label="Phone" value={user?.phone || 'Not set'} />
            <InfoRow label="Email" value={user?.email || 'Not set'} />
            {isAdmin && (
              <div className="flex items-center gap-2 mt-2">
                <Shield size={12} className="text-amber-400" />
                <span className="text-xs text-amber-400">Admin access enabled</span>
              </div>
            )}
          </div>
        </Section>

        {/* Connection Status */}
        <Section icon={Radio} title="Connection" color="text-emerald-400">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${
                  socketStatus === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                }`} />
                <span className="text-sm text-white">WebSocket</span>
              </div>
              <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                socketStatus === 'connected'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-red-500/20 text-red-400'
              }`}>
                {socketStatus.toUpperCase()}
              </span>
            </div>
            <InfoRow label="Last Data Refresh" value={lastUpdated ? new Date(lastUpdated).toLocaleTimeString('en-IN') : 'Never'} />
            <InfoRow label="Auto-Refresh Interval" value="60 seconds" />
            <InfoRow label="Socket URL" value={process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000'} mono />
            <button
              onClick={refreshAll}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 text-amber-400 rounded-lg text-xs hover:bg-amber-500/30 transition-colors border border-amber-500/20"
            >
              <RefreshCw size={12} /> Force Refresh Data
            </button>
          </div>
        </Section>

        {/* Notification Preferences */}
        <Section icon={Bell} title="Notification Preferences" color="text-orange-400">
          <div className="space-y-2">
            {[
              { key: 'criticalIncidents', label: 'Critical Incidents', desc: 'Get notified for critical and extreme severity incidents' },
              { key: 'newAlerts', label: 'New Alerts', desc: 'Disaster warnings, evacuation orders, weather threats' },
              { key: 'teamUpdates', label: 'Team Status Changes', desc: 'When rescue teams change status or location' },
              { key: 'resourceShortages', label: 'Resource Shortages', desc: 'When resources reach critical or depleted levels' },
              { key: 'shelterWarnings', label: 'Shelter Capacity Warnings', desc: 'When shelters approach full capacity' },
              { key: 'aiSummaries', label: 'AI Summary Updates', desc: 'When AI generates a new situation summary' },
            ].map(pref => (
              <div key={pref.key} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/[0.02]">
                <div>
                  <p className="text-sm text-white">{pref.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{pref.desc}</p>
                </div>
                <button
                  onClick={() => handleNotificationToggle(pref.key)}
                  className={`w-10 h-5 rounded-full transition-colors relative ${
                    notifications[pref.key] ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    notifications[pref.key] ? 'left-[22px]' : 'left-0.5'
                  }`} />
                </button>
              </div>
            ))}
            <button
              onClick={savePreferences}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs transition-colors border mt-3 ${
                saved
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/20 text-amber-400 border-amber-500/20 hover:bg-amber-500/30'
              }`}
            >
              {saved ? <Check size={12} /> : <Bell size={12} />}
              {saved ? 'Saved!' : 'Save Preferences'}
            </button>
          </div>
        </Section>

        {/* System Info */}
        <Section icon={Info} title="System Information" color="text-slate-400">
          <div className="space-y-2">
            <InfoRow label="Platform" value="DisasterSOS India" />
            <InfoRow label="Version" value="0.2.0" />
            <InfoRow label="API Endpoint" value={process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'} mono />
            <InfoRow label="Frontend" value="Next.js 15 + React 19" />
            <InfoRow label="Theme" value="Emergency Command Center (Dark)" />
            <div className="mt-3 px-3 py-2 bg-red-500/5 border border-red-500/10 rounded-lg">
              <p className="text-[10px] text-red-400 flex items-center gap-1.5">
                <Info size={10} />
                In a real life-threatening emergency, call <strong>112</strong>
              </p>
            </div>
          </div>
        </Section>
      </div>
    </AppLayout>
  );
}

function Section({ icon: Icon, title, color = 'text-amber-400', children }) {
  return (
    <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl backdrop-blur overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1a2d45]">
        <Icon size={16} className={color} />
        <span className="text-sm font-medium text-white">{title}</span>
      </div>
      <div className="px-4 py-4">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-xs ${mono ? 'font-mono text-slate-400' : 'text-white'}`}>{value}</span>
    </div>
  );
}
