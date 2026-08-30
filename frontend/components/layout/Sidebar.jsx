'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Map, AlertTriangle, HandHelping, Users, Package, Home,
  Bell, BrainCircuit, FileBarChart, Settings, ChevronLeft, ChevronRight,
  Shield, Siren, Radio, Menu, X
} from 'lucide-react';
import { useDisaster } from '../../context/DisasterContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/map', label: 'Live Map', icon: Map },
  { href: '/incidents', label: 'Incidents', icon: AlertTriangle, badge: 'incidents' },
  { href: '/requests', label: 'Emergency Requests', icon: HandHelping, badge: 'requests' },
  { href: '/teams', label: 'Rescue Teams', icon: Users, badge: 'teams' },
  { href: '/resources', label: 'Resources', icon: Package, badge: 'resources' },
  { href: '/shelters', label: 'Shelters', icon: Home },
  { href: '/alerts', label: 'Alerts', icon: Bell, badge: 'alerts' },
  { href: '/ai', label: 'AI Assistant', icon: BrainCircuit },
  { href: '/reports', label: 'Reports', icon: FileBarChart },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { statistics } = useDisaster();

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Close mobile sidebar on resize to desktop
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getBadgeCount = (key) => {
    if (!statistics) return 0;
    switch (key) {
      case 'incidents': return statistics.criticalIncidents;
      case 'requests': return statistics.activeRequests;
      case 'teams': return statistics.activeTeams;
      case 'resources': return statistics.resourceShortages;
      case 'alerts': return statistics.activeAlerts;
      default: return 0;
    }
  };

  const sidebarContent = (isMobile = false) => (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-4 border-b border-[#1a2d45]">
        <Siren size={22} className="text-amber-400 flex-shrink-0" />
        {(!collapsed || isMobile) && (
          <span className="font-display text-lg tracking-wide text-white truncate">
            DisasterSOS
          </span>
        )}
        {isMobile && (
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto p-1 rounded hover:bg-white/10 text-slate-400"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Connection status */}
      <div className={`flex items-center gap-2 px-4 py-2 border-b border-[#1a2d45] ${collapsed && !isMobile ? 'justify-center' : ''}`}>
        <Radio size={12} className="text-emerald-400 animate-pulse" />
        {(!collapsed || isMobile) && <span className="text-xs text-emerald-400 font-mono">LIVE</span>}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-2 scrollbar-thin">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          const Icon = item.icon;
          const badgeCount = item.badge ? getBadgeCount(item.badge) : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              className={`flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm transition-all group relative ${
                isActive
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon size={18} className="flex-shrink-0" />
              {(!collapsed || isMobile) && (
                <>
                  <span className="truncate">{item.label}</span>
                  {badgeCount > 0 && (
                    <span className={`ml-auto min-w-[20px] h-5 flex items-center justify-center rounded-full text-[10px] font-bold px-1.5 ${
                      item.badge === 'alerts' || item.badge === 'incidents'
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {badgeCount}
                    </span>
                  )}
                </>
              )}
              {collapsed && !isMobile && badgeCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-bold">
                  {badgeCount > 9 ? '9+' : badgeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse toggle — desktop only */}
      {!isMobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center py-3 border-t border-[#1a2d45] text-slate-500 hover:text-white transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      )}
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-3 left-3 z-50 lg:hidden p-2 bg-[#0a1628]/90 backdrop-blur border border-[#1a2d45] rounded-lg text-slate-400 hover:text-white transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile sidebar — slide-over */}
      <aside
        className={`fixed left-0 top-0 h-screen w-72 bg-[#0a1628] border-r border-[#1a2d45] z-50 flex flex-col transition-transform duration-300 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent(true)}
      </aside>

      {/* Desktop sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-[#0a1628] border-r border-[#1a2d45] z-30 flex-col transition-all duration-300 hidden lg:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent(false)}
      </aside>
    </>
  );
}
