'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Siren, Bell, Search, User, ChevronDown, LogOut, Shield, AlertTriangle, Radio
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDisaster } from '../../context/DisasterContext';
import { SEVERITY_COLORS, formatTime } from '../../lib/api';

export default function TopNav() {
  const { user, logout, isAdmin } = useAuth();
  const { activeDisaster, statistics, alerts, lastUpdated } = useDisaster();
  const [showProfile, setShowProfile] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);

  const unreadAlerts = alerts?.filter(a => !a.is_read)?.length || 0;

  return (
    <header className="sticky top-0 z-20 bg-[#0a1628]/95 backdrop-blur-xl border-b border-[#1a2d45]">
      {/* Emergency banner */}
      {activeDisaster && (
        <div className="bg-gradient-to-r from-red-600/90 to-orange-600/90 text-white text-xs font-medium text-center py-1.5 px-4 flex items-center justify-center gap-2">
          <AlertTriangle size={12} className="animate-pulse" />
          <span>ACTIVE: {activeDisaster.name} — {activeDisaster.severity?.toUpperCase()} — {activeDisaster.district}, {activeDisaster.state}</span>
          <span className="opacity-70">|</span>
          <span>In a real emergency, call <strong>112</strong></span>
        </div>
      )}

      <div className="flex items-center justify-between px-4 py-2.5">
        {/* Left: Logo + Search */}
        <div className="flex items-center gap-4 flex-1">
          <Link href="/dashboard" className="flex items-center gap-2 font-display text-lg tracking-wide text-white lg:hidden">
            <Siren size={20} className="text-amber-400" />
            DisasterSOS
          </Link>

          <div className="hidden md:flex items-center gap-2 bg-[#111d33] border border-[#1a2d45] rounded-lg px-3 py-1.5 flex-1 max-w-md">
            <Search size={14} className="text-slate-500" />
            <input
              type="text"
              placeholder="Search incidents, requests, teams..."
              className="bg-transparent text-sm text-white placeholder:text-slate-500 outline-none w-full"
            />
          </div>
        </div>

        {/* Right: Status + Alerts + Profile */}
        <div className="flex items-center gap-3">
          {/* Connection indicator */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400">
            <Radio size={10} className="animate-pulse" />
            <span className="font-mono">LIVE</span>
          </div>

          {/* Last updated */}
          {lastUpdated && (
            <span className="hidden lg:block text-[10px] text-slate-500 font-mono">
              Updated: {formatTime(lastUpdated)}
            </span>
          )}

          {/* Alerts bell */}
          <div className="relative">
            <button
              onClick={() => setShowAlerts(!showAlerts)}
              className="relative p-2 rounded-lg hover:bg-white/5 transition-colors"
              aria-label="Notifications"
            >
              <Bell size={18} className="text-slate-400" />
              {unreadAlerts > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                  {unreadAlerts > 99 ? '99+' : unreadAlerts}
                </span>
              )}
            </button>

            {showAlerts && (
              <div className="absolute right-0 mt-1 w-80 bg-[#111d33] border border-[#1a2d45] rounded-xl shadow-2xl shadow-black/50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1a2d45] flex justify-between items-center">
                  <span className="text-sm font-medium text-white">Alerts</span>
                  <span className="text-xs text-slate-500">{unreadAlerts} unread</span>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {alerts?.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="px-4 py-3 border-b border-[#1a2d45]/50 hover:bg-white/[0.02]">
                      <div className="flex items-start gap-2">
                        <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                          style={{ background: SEVERITY_COLORS[alert.severity] || '#F5A623' }} />
                        <div className="min-w-0">
                          <p className="text-sm text-white truncate">{alert.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{alert.message}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!alerts || alerts.length === 0) && (
                    <div className="px-4 py-6 text-center text-sm text-slate-500">No alerts</div>
                  )}
                </div>
                <Link href="/alerts" className="block text-center py-2.5 text-xs text-amber-400 hover:bg-white/[0.02] border-t border-[#1a2d45]"
                  onClick={() => setShowAlerts(false)}>
                  View all alerts →
                </Link>
              </div>
            )}
          </div>

          {/* User profile */}
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-amber-500/20 flex items-center justify-center">
                <User size={14} className="text-amber-400" />
              </div>
              <span className="hidden md:block text-sm text-slate-300 max-w-[100px] truncate">
                {user?.name || user?.role || 'Guest'}
              </span>
              <ChevronDown size={12} className="text-slate-500 hidden md:block" />
            </button>

            {showProfile && (
              <div className="absolute right-0 mt-1 w-48 bg-[#111d33] border border-[#1a2d45] rounded-xl shadow-2xl shadow-black/50 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1a2d45]">
                  <p className="text-sm text-white">{user?.name || 'User'}</p>
                  <p className="text-xs text-slate-500">{user?.role?.replace('_', ' ') || 'Guest'}</p>
                </div>
                {isAdmin && (
                  <Link href="/gov/dashboard" className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-400 hover:text-white hover:bg-white/5"
                    onClick={() => setShowProfile(false)}>
                    <Shield size={14} /> Gov Dashboard
                  </Link>
                )}
                <button
                  onClick={() => { logout(); setShowProfile(false); }}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-slate-400 hover:text-red-400 hover:bg-white/5"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
