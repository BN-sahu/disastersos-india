const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  // Auth
  requestOtp: (phone) => request('/auth/otp/request', { method: 'POST', body: { phone } }),
  verifyOtp: (phone, otp, name) => request('/auth/otp/verify', { method: 'POST', body: { phone, otp, name } }),
  guestLogin: () => request('/auth/guest', { method: 'POST' }),
  adminLogin: (email, password) => request('/auth/admin/login', { method: 'POST', body: { email, password } }),
  getMe: (token) => request('/auth/me', { token }),

  // SOS (legacy)
  createSOS: (payload, token) => request('/sos', { method: 'POST', body: payload, token }),
  getSOS: (id) => request(`/sos/${id}`),
  listSOS: (params = {}, token) => request(`/sos?${new URLSearchParams(params)}`, { token }),
  overrideStatus: (id, status, reason, token) => request(`/sos/${id}/status`, { method: 'PATCH', body: { status, reason }, token }),
  reverify: (id, token) => request(`/sos/${id}/reverify`, { method: 'POST', token }),

  // Disasters
  listDisasters: (params = {}, token) => request(`/disasters?${new URLSearchParams(params)}`, { token }),
  getDisaster: (id, token) => request(`/disasters/${id}`, { token }),
  createDisaster: (payload, token) => request('/disasters', { method: 'POST', body: payload, token }),
  updateDisaster: (id, payload, token) => request(`/disasters/${id}`, { method: 'PUT', body: payload, token }),
  getDisasterStats: (id, token) => request(`/disasters/${id}/statistics`, { token }),

  // Incidents
  listIncidents: (params = {}, token) => request(`/incidents?${new URLSearchParams(params)}`, { token }),
  getIncident: (id, token) => request(`/incidents/${id}`, { token }),
  createIncident: (payload, token) => request('/incidents', { method: 'POST', body: payload, token }),
  updateIncident: (id, payload, token) => request(`/incidents/${id}`, { method: 'PUT', body: payload, token }),
  deleteIncident: (id, token) => request(`/incidents/${id}`, { method: 'DELETE', token }),

  // Emergency Requests
  listRequests: (params = {}, token) => request(`/requests?${new URLSearchParams(params)}`, { token }),
  getRequest: (id, token) => request(`/requests/${id}`, { token }),
  createRequest: (payload, token) => request('/requests', { method: 'POST', body: payload, token }),
  assignRequest: (id, payload, token) => request(`/requests/${id}/assign`, { method: 'PUT', body: payload, token }),
  updateRequestStatus: (id, payload, token) => request(`/requests/${id}/status`, { method: 'PUT', body: payload, token }),

  // Resources
  listResources: (params = {}, token) => request(`/resources?${new URLSearchParams(params)}`, { token }),
  createResource: (payload, token) => request('/resources', { method: 'POST', body: payload, token }),
  updateResource: (id, payload, token) => request(`/resources/${id}`, { method: 'PUT', body: payload, token }),
  getAllocRecommendations: (params = {}, token) => request(`/resources/allocate?${new URLSearchParams(params)}`, { token }),
  allocateResource: (id, payload, token) => request(`/resources/${id}/allocate`, { method: 'POST', body: payload, token }),

  // Rescue Teams
  listTeams: (params = {}, token) => request(`/teams?${new URLSearchParams(params)}`, { token }),
  getTeamLocation: (id, token) => request(`/teams/${id}/location`, { token }),
  updateTeamStatus: (id, payload, token) => request(`/teams/${id}/status`, { method: 'PUT', body: payload, token }),
  assignTeamIncident: (id, payload, token) => request(`/teams/${id}/assign-incident`, { method: 'POST', body: payload, token }),
  getTeamRoute: (id, params = {}, token) => request(`/teams/${id}/route?${new URLSearchParams(params)}`, { token }),

  // Shelters
  listShelters: (params = {}, token) => request(`/shelters?${new URLSearchParams(params)}`, { token }),
  nearestShelters: (lat, lng, disasterType) => request(`/shelters/nearest?${new URLSearchParams({ lat, lng, disasterType })}`),
  createShelter: (payload, token) => request('/shelters', { method: 'POST', body: payload, token }),

  // Alerts
  listAlerts: (params = {}, token) => request(`/alerts?${new URLSearchParams(params)}`, { token }),
  createAlert: (payload, token) => request('/alerts', { method: 'POST', body: payload, token }),
  markAlertRead: (id, token) => request(`/alerts/${id}/read`, { method: 'PUT', token }),
  deleteAlert: (id, token) => request(`/alerts/${id}`, { method: 'DELETE', token }),

  // AI
  analyzeIncident: (payload, token) => request('/ai/analyze-incident', { method: 'POST', body: payload, token }),
  classifySeverity: (description, token) => request('/ai/classify-severity', { method: 'POST', body: { description }, token }),
  getSituationSummary: (disaster_id, token) => request('/ai/summarize', { method: 'POST', body: { disaster_id }, token }),
  prioritizeRequests: (payload, token) => request('/ai/prioritize-requests', { method: 'POST', body: payload, token }),
  detectDuplicates: (incident_id, token) => request('/ai/detect-duplicates', { method: 'POST', body: { incident_id }, token }),
  aiAssistant: (message, context, token) => request('/ai/assistant', { method: 'POST', body: { message, context }, token }),

  // Reports
  incidentSummary: (params = {}, token) => request(`/reports/incident-summary?${new URLSearchParams(params)}`, { token }),
  resourceUtilization: (token) => request('/reports/resource-utilization', { token }),
  teamPerformance: (token) => request('/reports/team-performance', { token }),
  timeline: (params = {}, token) => request(`/reports/timeline?${new URLSearchParams(params)}`, { token }),

  // Admin
  dashboard: (token) => request('/admin/dashboard', { token }),
  heatmap: (token) => request('/admin/heatmap', { token }),
  clusters: (token) => request('/admin/clusters', { token }),
};

export const DISASTER_TYPES = [
  { value: 'earthquake', label: 'Earthquake', icon: '🌍' },
  { value: 'flood', label: 'Flood', icon: '🌊' },
  { value: 'heavy_rain', label: 'Heavy Rain', icon: '🌧️' },
  { value: 'cyclone', label: 'Cyclone', icon: '🌀' },
  { value: 'tsunami', label: 'Tsunami', icon: '🌊' },
  { value: 'landslide', label: 'Landslide', icon: '⛰️' },
  { value: 'fire', label: 'Fire', icon: '🔥' },
  { value: 'building_collapse', label: 'Building Collapse', icon: '🏚️' },
  { value: 'wildfire', label: 'Wildfire', icon: '🔥' },
  { value: 'other', label: 'Other', icon: '⚠️' },
];

export const SEVERITY_COLORS = {
  very_low: '#4C9A6A', low: '#8FBF6B', medium: '#F5A623', high: '#EF7B2E', critical: '#E13438', extreme: '#8E1F2B',
};

export const SEVERITY_LABELS = {
  low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical', extreme: 'Extreme',
};

export const STATUS_COLORS = {
  reported: '#9FB0C0', confirmed: '#F5A623', in_progress: '#3B82F6', resolved: '#4C9A6A',
  false_alarm: '#6B7280', duplicate: '#6B7280', archived: '#374151',
  open: '#F5A623', assigned: '#3B82F6', completed: '#4C9A6A', cancelled: '#6B7280',
  available: '#4C9A6A', dispatched: '#3B82F6', on_mission: '#EF7B2E', returning: '#8FBF6B', offline: '#6B7280',
};

export function formatTimeAgo(dateStr) {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now - date;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
