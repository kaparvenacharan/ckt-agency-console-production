const BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const developerToken = localStorage.getItem('ckt_developer_token') || '';
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(developerToken ? { 'X-Developer-Token': developerToken } : {}),
      ...opts?.headers,
    },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let msg = `HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text);
      msg = parsed?.message || parsed?.detail || msg;
    } catch {}
    throw new Error(msg);
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text() as unknown as T;
}

export const api = {
  health: () => request<any>('/health'),
  setupStatus: () => request<any>('/api/setup/status'),

  // Config
  getConfig: () => request<any>('/api/config'),
  saveConfig: (data: any) => request<any>('/api/config', { method: 'POST', body: JSON.stringify(data) }),

  // Stats
  getStats: () => request<any>('/api/stats'),

  // Billing
  billingSettings: () => request<any>('/api/billing/settings'),
  billingBalance: (customer_phone?: string) => {
    const q = new URLSearchParams(customer_phone ? { customer_phone } : undefined).toString();
    return request<any>(`/api/billing/balance${q ? '?' + q : ''}`);
  },
  createRazorpayOrder: (data: any) => request<any>('/api/billing/razorpay/order', { method: 'POST', body: JSON.stringify(data) }),
  verifyRazorpayPayment: (data: any) => request<any>('/api/billing/razorpay/verify', { method: 'POST', body: JSON.stringify(data) }),

  // Logs
  getLogs: (params?: Record<string, any>) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any>(`/api/logs${q ? '?' + q : ''}`);
  },
  getTranscript: (id: string) => request<string>(`/api/logs/${id}/transcript`),

  // Contacts
  getContacts: (params?: Record<string, any>) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any>(`/api/contacts${q ? '?' + q : ''}`);
  },

  // Appointments
  getAppointments: (params?: Record<string, any>) => {
    const q = new URLSearchParams(params as any).toString();
    return request<any>(`/api/appointments${q ? '?' + q : ''}`);
  },
  createAppointment: (data: any) => request<any>('/api/appointments', { method: 'POST', body: JSON.stringify(data) }),
  updateAppointment: (id: string, data: any) => request<any>(`/api/appointments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  cancelAppointment: (id: string, reason?: string) => request<any>(`/api/appointments/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // KB
  kbStatus: () => request<any>('/api/kb/status'),
  kbSources: () => request<any>('/api/kb/sources'),
  createKbSource: (data: any) => request<any>('/api/kb/sources', { method: 'POST', body: JSON.stringify(data) }),
  updateKbSource: (id: string, data: any) => request<any>(`/api/kb/sources/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteKbSource: (id: string) => request<any>(`/api/kb/sources/${id}`, { method: 'DELETE' }),
  syncKbSource: (id: string) => request<any>(`/api/kb/sources/${id}/sync`, { method: 'POST' }),
  kbJobs: () => request<any>('/api/kb/jobs'),
  kbSearch: (q: string, top_k?: number) => request<any>('/api/kb/search', { method: 'POST', body: JSON.stringify({ query: q, top_k: top_k ?? 5 }) }),
  uploadKb: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const developerToken = localStorage.getItem('ckt_developer_token') || '';
    const res = await fetch(`${BASE}/api/kb/upload`, {
      method: 'POST',
      headers: {
        ...(developerToken ? { 'X-Developer-Token': developerToken } : {}),
      },
      body: fd,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        msg = parsed?.message || parsed?.detail || msg;
      } catch {}
      throw new Error(msg);
    }
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) return res.json();
    return res.text();
  },

  // Outbound calls
  callSingle: (data: any) => request<any>('/api/call/single', { method: 'POST', body: JSON.stringify(data) }),
  callBulk: (data: any) => request<any>('/api/call/bulk', { method: 'POST', body: JSON.stringify(data) }),
};
