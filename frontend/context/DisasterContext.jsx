'use client';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';

const DisasterContext = createContext(null);

export function DisasterProvider({ children }) {
  const { token } = useAuth();
  const [activeDisaster, setActiveDisaster] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [teams, setTeams] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [resources, setResources] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [aiSummary, setAiSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [realtimeEvents, setRealtimeEvents] = useState([]);

  // Socket reference — imported lazily to avoid SSR issues
  const socketRef = useRef(null);
  const toastRef = useRef(null); // Set by ToastBridge

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

  // Allow ToastNotification to register its addToast function
  const registerToast = useCallback((addToastFn) => {
    toastRef.current = addToastFn;
  }, []);

  const showToast = useCallback((message, type = 'info', options = {}) => {
    if (toastRef.current) {
      toastRef.current(message, type, options);
    }
  }, []);

  const fetchData = useCallback(async (path) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}${path}`, { headers });
    if (!res.ok) return null;
    return res.json();
  }, [token, API_BASE]);

  const refreshAll = useCallback(async () => {
    try {
      const [disastersRes, incidentsRes, requestsRes, teamsRes, alertsRes, resourcesRes, sheltersRes] = await Promise.all([
        fetchData('/disasters?status=active&limit=1'),
        fetchData('/incidents?limit=50'),
        fetchData('/requests?limit=50'),
        fetchData('/teams?limit=50'),
        fetchData('/alerts?is_active=true&limit=50'),
        fetchData('/resources?limit=50'),
        fetchData('/shelters'),
      ]);

      if (disastersRes?.data?.[0]) setActiveDisaster(disastersRes.data[0]);
      if (incidentsRes?.data) setIncidents(incidentsRes.data);
      if (requestsRes?.data) setRequests(requestsRes.data);
      if (teamsRes?.data) setTeams(teamsRes.data);
      if (alertsRes?.data) setAlerts(alertsRes.data);
      if (resourcesRes?.data) setResources(resourcesRes.data);
      if (sheltersRes?.shelters) setShelters(sheltersRes.shelters);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.warn('Failed to refresh disaster data:', err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  // Initial load
  useEffect(() => {
    refreshAll();
    // Socket handles real-time; poll every 60s as fallback
    const interval = setInterval(refreshAll, 60000);
    return () => clearInterval(interval);
  }, [refreshAll]);

  // ─── Socket.IO real-time bridge ─────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let socket;
    try {
      const { io } = require('socket.io-client');
      const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

      socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: Infinity,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        console.log('[socket] Connected:', socket.id);
        socket.emit('join-room:disaster', 'global');
        // Join active disaster room if available
        if (activeDisaster?.id) {
          socket.emit('join-room:disaster', activeDisaster.id);
        }
      });

      // ── Incident events ──
      socket.on('incident:created', (data) => {
        const inc = data.incident || data;
        setIncidents(prev => {
          if (prev.some(i => i.id === inc.id)) return prev;
          return [inc, ...prev];
        });
        setLastUpdated(data.timestamp || new Date().toISOString());
        addRealtimeEvent('incident:created', inc.title || 'New incident reported');
        if (['critical', 'extreme'].includes(inc.severity)) {
          showToast(`${inc.title || 'New critical incident'} — ${inc.address || inc.district || ''}`, 'critical', { title: '🚨 Critical Incident' });
        } else {
          showToast(inc.title || 'New incident reported', 'incident', { title: 'New Incident' });
        }
      });

      socket.on('incident:updated', (data) => {
        const inc = data.incident || data;
        setIncidents(prev => prev.map(i => i.id === inc.id ? { ...i, ...inc } : i));
        setLastUpdated(data.timestamp || new Date().toISOString());
        addRealtimeEvent('incident:updated', `${inc.title || 'Incident'} updated`);
      });

      socket.on('incident:critical', (data) => {
        const inc = data.incident || data;
        showToast(`CRITICAL: ${inc.title || 'Incident escalated'}`, 'critical', { title: '⚠️ Critical Alert' });
      });

      // ── Request events ──
      socket.on('request:created', (data) => {
        const req = data.request || data;
        setRequests(prev => {
          if (prev.some(r => r.id === req.id)) return prev;
          return [req, ...prev];
        });
        setLastUpdated(data.timestamp || new Date().toISOString());
        addRealtimeEvent('request:created', req.title || 'New emergency request');
        showToast(req.title || 'New emergency request', 'warning', { title: 'Emergency Request' });
      });

      socket.on('request:assigned', (data) => {
        const req = data.request || data;
        setRequests(prev => prev.map(r => r.id === req.id ? { ...r, ...req } : r));
        addRealtimeEvent('request:assigned', `${req.title || 'Request'} assigned`);
      });

      socket.on('request:completed', (data) => {
        const req = data.request || data;
        setRequests(prev => prev.map(r => r.id === req.id ? { ...r, ...req, status: 'completed' } : r));
        addRealtimeEvent('request:completed', `${req.title || 'Request'} completed`);
        showToast(req.title || 'Request completed', 'success');
      });

      // ── Team events ──
      socket.on('team:location-update', (data) => {
        setTeams(prev => prev.map(t => {
          if (t.id === data.teamId) {
            return {
              ...t,
              current_latitude: data.latitude,
              current_longitude: data.longitude,
              last_location_update: data.timestamp,
            };
          }
          return t;
        }));
      });

      socket.on('team:status-change', (data) => {
        const team = data.team || data;
        setTeams(prev => prev.map(t => t.id === team.id ? { ...t, ...team } : t));
        addRealtimeEvent('team:status', `${team.name || 'Team'} → ${team.status?.replace('_', ' ')}`);
      });

      // ── Resource events ──
      socket.on('resource:allocated', (data) => {
        addRealtimeEvent('resource:allocated', 'Resource allocated');
      });

      socket.on('resource:shortage', (data) => {
        const resource = data.resource || data;
        showToast(`${resource.name || 'Resource'} critically low`, 'critical', { title: '⚠️ Resource Shortage' });
        addRealtimeEvent('resource:shortage', `${resource.name || 'Resource'} shortage`);
      });

      // ── Shelter events ──
      socket.on('shelter:capacity-warning', (data) => {
        const shelter = data.shelter || data;
        showToast(`${shelter.name || 'Shelter'} nearing capacity`, 'warning', { title: 'Shelter Capacity Warning' });
      });

      // ── Alert events ──
      socket.on('alert:new', (data) => {
        const alert = data.alert || data;
        setAlerts(prev => {
          if (prev.some(a => a.id === alert.id)) return prev;
          return [alert, ...prev];
        });
        setLastUpdated(data.timestamp || new Date().toISOString());
        showToast(alert.message || alert.title || 'New alert', alert.severity === 'critical' ? 'critical' : 'alert', { title: alert.title || '🔔 New Alert' });
        addRealtimeEvent('alert:new', alert.title || 'New alert');
      });

      // ── Disaster events ──
      socket.on('disaster:status-update', (data) => {
        const disaster = data.disaster || data;
        setActiveDisaster(prev => prev?.id === disaster.id ? { ...prev, ...disaster } : prev);
        addRealtimeEvent('disaster:update', `${disaster.name || 'Disaster'} status updated`);
      });

      // ── Statistics events ──
      socket.on('statistics:update', (data) => {
        // Statistics from backend
        setLastUpdated(data.timestamp || new Date().toISOString());
      });

      // ── AI events ──
      socket.on('ai:summary-update', (data) => {
        const summary = data.summary || data;
        setAiSummary(summary);
        addRealtimeEvent('ai:summary', 'AI situation summary updated');
      });

      socket.on('disconnect', () => {
        console.log('[socket] Disconnected');
      });

    } catch (err) {
      console.warn('[socket] Socket.IO initialization failed:', err.message);
    }

    return () => {
      if (socket) {
        socket.disconnect();
        socketRef.current = null;
      }
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Helper: add event to the real-time activity feed
  function addRealtimeEvent(type, message) {
    setRealtimeEvents(prev => [
      { id: Date.now(), type, message, timestamp: new Date().toISOString() },
      ...prev.slice(0, 49), // Keep last 50
    ]);
  }

  // Compute stats
  const stats = {
    totalIncidents: incidents.length,
    criticalIncidents: incidents.filter(i => ['critical', 'extreme'].includes(i.severity)).length,
    activeRequests: requests.filter(r => ['open', 'assigned', 'in_progress'].includes(r.status)).length,
    activeTeams: teams.filter(t => ['on_mission', 'dispatched'].includes(t.status)).length,
    availableTeams: teams.filter(t => t.status === 'available').length,
    totalAffected: activeDisaster?.affected_people || incidents.reduce((s, i) => s + (i.affected_count || 0), 0),
    activeAlerts: alerts.filter(a => a.is_active).length,
    shelterCapacity: shelters.reduce((s, sh) => s + (sh.capacity || 0), 0),
    shelterOccupancy: shelters.reduce((s, sh) => s + (sh.current_occupancy || 0), 0),
    resourceShortages: resources.filter(r => ['critical', 'depleted'].includes(r.status)).length,
  };

  return (
    <DisasterContext.Provider value={{
      activeDisaster, statistics: stats, incidents, requests, teams, alerts, resources, shelters,
      aiSummary, setAiSummary, loading, lastUpdated, refreshAll, realtimeEvents,
      setIncidents, setRequests, setTeams, setAlerts, setResources,
      registerToast, showToast, socketRef,
    }}>
      {children}
    </DisasterContext.Provider>
  );
}

export function useDisaster() {
  const ctx = useContext(DisasterContext);
  if (!ctx) throw new Error('useDisaster must be used within DisasterProvider');
  return ctx;
}
