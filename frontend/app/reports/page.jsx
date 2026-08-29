'use client';
import { useState, useEffect } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { api, SEVERITY_COLORS } from '../../lib/api';
import { FileBarChart, BarChart, Users, Package, Clock } from 'lucide-react';

export default function ReportsPage() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState('incidents');
  const [incidentReport, setIncidentReport] = useState(null);
  const [resourceReport, setResourceReport] = useState(null);
  const [teamReport, setTeamReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReports() {
      try {
        const [ir, rr, tr] = await Promise.all([
          api.incidentSummary({}, token).catch(() => null),
          api.resourceUtilization(token).catch(() => null),
          api.teamPerformance(token).catch(() => null),
        ]);
        setIncidentReport(ir);
        setResourceReport(rr);
        setTeamReport(tr);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, [token]);

  const tabs = [
    { key: 'incidents', label: 'Incidents', icon: BarChart },
    { key: 'resources', label: 'Resources', icon: Package },
    { key: 'teams', label: 'Teams', icon: Users },
  ];

  return (
    <AppLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-display text-white flex items-center gap-2">
          <FileBarChart size={22} className="text-amber-400" /> Reports & Analytics
        </h1>

        {/* Tabs */}
        <div className="flex gap-2">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                activeTab === tab.key
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-[#111d33] text-slate-400 border border-[#1a2d45] hover:text-white'
              }`}>
              <tab.icon size={14} /> {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {/* Incidents report */}
            {activeTab === 'incidents' && incidentReport && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ReportCard title="By Type">
                  {incidentReport.byType?.map(row => (
                    <BarRow key={row.type} label={row.type?.replace('_',' ')} value={Number(row.count)}
                      max={Math.max(...incidentReport.byType.map(r => Number(r.count)))} color="#f59e0b" />
                  ))}
                </ReportCard>
                <ReportCard title="By Severity">
                  {incidentReport.bySeverity?.map(row => (
                    <BarRow key={row.severity} label={row.severity} value={Number(row.count)}
                      max={Math.max(...incidentReport.bySeverity.map(r => Number(r.count)))}
                      color={SEVERITY_COLORS[row.severity] || '#f59e0b'} />
                  ))}
                </ReportCard>
                <ReportCard title="By Status">
                  {incidentReport.byStatus?.map(row => (
                    <BarRow key={row.status} label={row.status?.replace('_',' ')} value={Number(row.count)}
                      max={Math.max(...incidentReport.byStatus.map(r => Number(r.count)))} color="#3b82f6" />
                  ))}
                </ReportCard>
                <ReportCard title="Timeline (last 7 days)">
                  {incidentReport.timeline?.map(row => (
                    <BarRow key={row.date} label={new Date(row.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}
                      value={Number(row.count)} max={Math.max(...incidentReport.timeline.map(r => Number(r.count)))} color="#06b6d4" />
                  ))}
                </ReportCard>
              </div>
            )}

            {/* Resources report */}
            {activeTab === 'resources' && resourceReport && (
              <div className="space-y-4">
                <ReportCard title="Utilization by Category">
                  {resourceReport.byCategory?.map(row => (
                    <div key={row.category} className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">{row.category?.replace('_',' ')}</span>
                        <span className="text-slate-500">{row.utilization_pct}% utilized ({Number(row.allocated)}/{Number(row.total)})</span>
                      </div>
                      <div className="h-2 bg-[#0a1628] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width: `${row.utilization_pct}%`, background: row.utilization_pct > 80 ? '#ef4444' : row.utilization_pct > 50 ? '#f59e0b' : '#10b981' }} />
                      </div>
                    </div>
                  ))}
                </ReportCard>
                {resourceReport.shortages?.length > 0 && (
                  <ReportCard title="Current Shortages">
                    {resourceReport.shortages.map(r => (
                      <div key={r.id} className="flex justify-between items-center py-1.5 text-sm">
                        <span className="text-white">{r.name}</span>
                        <span className="text-xs text-red-400 font-mono">{r.status?.replace('_',' ')?.toUpperCase()} — {r.available}/{r.quantity}</span>
                      </div>
                    ))}
                  </ReportCard>
                )}
              </div>
            )}

            {/* Teams report */}
            {activeTab === 'teams' && teamReport && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ReportCard title="Status Summary">
                  {Object.entries(teamReport.statusSummary || {}).map(([status, count]) => (
                    <BarRow key={status} label={status?.replace('_',' ')} value={count}
                      max={Math.max(...Object.values(teamReport.statusSummary))} color="#3b82f6" />
                  ))}
                  <div className="mt-3 pt-3 border-t border-[#1a2d45] text-xs text-slate-500">
                    Total members deployed: {teamReport.totalMembers}
                  </div>
                </ReportCard>
                <ReportCard title="Teams">
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {teamReport.teams?.map(t => (
                      <div key={t.id} className="flex justify-between items-center text-sm py-1">
                        <div>
                          <span className="text-white">{t.name}</span>
                          <span className="text-[10px] text-slate-500 ml-2">{t.team_type}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{t.status?.replace('_',' ')}</span>
                      </div>
                    ))}
                  </div>
                </ReportCard>
              </div>
            )}

            {/* Fallback if no data */}
            {activeTab === 'incidents' && !incidentReport && <NoData />}
            {activeTab === 'resources' && !resourceReport && <NoData />}
            {activeTab === 'teams' && !teamReport && <NoData />}
          </>
        )}
      </div>
    </AppLayout>
  );
}

function ReportCard({ title, children }) {
  return (
    <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-4 backdrop-blur">
      <h3 className="text-sm font-medium text-white mb-3">{title}</h3>
      {children}
    </div>
  );
}

function BarRow({ label, value, max, color = '#f59e0b' }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="text-xs text-slate-400 w-24 truncate">{label}</span>
      <div className="flex-1 h-2 bg-[#0a1628] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs text-slate-500 w-8 text-right font-mono">{value}</span>
    </div>
  );
}

function NoData() {
  return (
    <div className="bg-[#111d33]/80 border border-[#1a2d45] rounded-xl p-12 text-center">
      <FileBarChart size={32} className="text-slate-600 mx-auto mb-3" />
      <p className="text-sm text-slate-500">No report data available. Connect to the API to see analytics.</p>
    </div>
  );
}
