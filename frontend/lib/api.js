const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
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

  // SOS
  createSOS: (payload, token) => request('/sos', { method: 'POST', body: payload, token }),
  getSOS: (id) => request(`/sos/${id}`),
  listSOS: (params = {}, token) => request(`/sos?${new URLSearchParams(params)}`, { token }),
  overrideStatus: (id, status, reason, token) =>
    request(`/sos/${id}/status`, { method: 'PATCH', body: { status, reason }, token }),
  reverify: (id, token) => request(`/sos/${id}/reverify`, { method: 'POST', token }),

  // Shelters
  nearestShelters: (lat, lng, disasterType) =>
    request(`/shelters/nearest?${new URLSearchParams({ lat, lng, disasterType })}`),

  // Admin
  dashboard: (token) => request('/admin/dashboard', { token }),
  heatmap: (token) => request('/admin/heatmap', { token }),
  clusters: (token) => request('/admin/clusters', { token }),
};

export const DISASTER_TYPES = [
  { value: 'earthquake', label: 'Earthquake' },
  { value: 'flood', label: 'Flood' },
  { value: 'heavy_rain', label: 'Heavy Rain' },
  { value: 'cyclone', label: 'Cyclone' },
  { value: 'tsunami', label: 'Tsunami' },
  { value: 'landslide', label: 'Landslide' },
  { value: 'fire', label: 'Fire' },
  { value: 'building_collapse', label: 'Building Collapse' },
  { value: 'other', label: 'Other' },
];

export const SEVERITY_COLORS = {
  very_low: '#4C9A6A',
  low: '#8FBF6B',
  medium: '#F5A623',
  high: '#EF7B2E',
  critical: '#E13438',
  extreme: '#8E1F2B',
};
