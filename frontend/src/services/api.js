let inMemoryToken = null;

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function clearAuthToken() {
  inMemoryToken = null;
}

async function request(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(inMemoryToken ? { Authorization: `Bearer ${inMemoryToken}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'same-origin'
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getMeta: () => request('/api/meta'),
  getSettings: () => request('/api/settings'),
  updateSettings: (payload) =>
    request('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  resetSettings: () =>
    request('/api/settings/reset', {
      method: 'POST'
    }),

  restoreSession: () => request('/api/auth/me'),
  login: (employeeId, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ employeeId, password })
    }),
  registerStaff: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  openAdminPortal: () =>
    request('/api/auth/admin-portal', {
      method: 'POST'
    }),
  logout: () =>
    request('/api/auth/logout', {
      method: 'POST'
    }),
  updateProfile: (payload) =>
    request('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),

  // Tickets
  listTickets: () => request('/api/tickets'),
  createTicket: (payload) =>
    request('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  hodDecision: (id, payload) =>
    request(`/api/tickets/${encodeURIComponent(id)}/hod-decision`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  principalDecision: (id, payload) =>
    request(`/api/tickets/${encodeURIComponent(id)}/principal-decision`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  facilityStatus: (id, payload) =>
    request(`/api/tickets/${encodeURIComponent(id)}/facility-status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  deleteTicket: (id) =>
    request(`/api/tickets/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    }),

  // Admin Users & Analytics
  getAnalytics: () => request('/api/analytics'),
  listUsers: () => request('/api/admin/users'),
  createUser: (payload) =>
    request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateUser: (employeeId, payload) =>
    request(`/api/admin/users/${encodeURIComponent(employeeId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  deleteUser: (employeeId) =>
    request(`/api/admin/users/${encodeURIComponent(employeeId)}`, {
      method: 'DELETE'
    })
};
