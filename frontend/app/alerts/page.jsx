'use client';
import AppLayout from '../../components/layout/AppLayout';
import { useDisaster } from '../../context/DisasterContext';
import { SEVERITY_COLORS, formatTimeAgo } from '../../lib/api';
import { Bell, AlertTriangle, MapPin, Clock, Shield, Radio, CloudRain, Construction, Package, Info } from 'lucide-react';

const ALERT_TYPE_ICONS = {
  disaster_warning: AlertTriangle,
  evacuation_order: Shield,
  weather_threat: CloudRain,
  road_closure: Construction,
  shelter_capacity: Package,
  resource_shortage: Package,
  critical_incident: AlertTriangle,
  all_clear: Shield,
  info: Info,
  custom: Bell,
};

export default function AlertsPage() {
  const { alerts } = useDisaster();

  return (
    <AppLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <Bell size={22} className="text-red-400" /> Alerts & Warnings
          <span className="text-sm font-mono text-slate-500 ml-2">{alerts.length} active</span>
        </h1>

        <div className="space-y-3">
          {alerts.map(alert => {
            const Icon = ALERT_TYPE_ICONS[alert.type] || Bell;
            const isExtreme = ['extreme', 'critical'].includes(alert.severity);
            return (
              <div key={alert.id} className={`bg-[#111d33]/80 border rounded-xl p-4 backdrop-blur transition-colors ${
                isExtreme ? 'border-red-500/30' : 'border-[#1a2d45]'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isExtreme ? 'bg-red-500/10' : 'bg-amber-500/10'
                  }`}>
                    <Icon size={18} className={isExtreme ? 'text-red-400' : 'text-amber-400'} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">{alert.title}</span>
                      {isExtreme && <Radio size={12} className="text-red-400 animate-pulse" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{alert.message}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                        style={{ background: `${SEVERITY_COLORS[alert.severity] || '#F5A623'}15`, color: SEVERITY_COLORS[alert.severity] || '#F5A623' }}>
                        {alert.severity?.toUpperCase()}
                      </span>
                      <span className="text-[10px] text-slate-500">{alert.type?.replace('_', ' ')}</span>
                      {alert.target_area && (
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <MapPin size={9} /> {alert.target_area}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-600 flex items-center gap-1 ml-auto">
                        <Clock size={9} /> {formatTimeAgo(alert.created_at)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {alerts.length === 0 && (
            <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-12 text-center">
              <Bell size={32} className="text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500">No active alerts</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
