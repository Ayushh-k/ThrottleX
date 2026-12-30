import { Capacitor } from '@capacitor/core';

// On native Android app, point to production Vercel API; on web, use relative '/api'
const API_BASE = (
  Capacitor.isNativePlatform()
    ? (import.meta.env.VITE_API_URL || 'https://throttlex-nine.vercel.app/api')
    : '/api'
).replace(/\/+$/, '');

// In-memory Fast API Cache for GET requests (instant navigation, deduped, selective invalidation)
const requestCache = new Map();
const inFlightRequests = new Map();
const CACHE_TTL_MS = 45 * 1000; // 45 seconds fresh window

// Endpoints that must always hit the server for live accuracy
const NO_CACHE_PREFIXES = ['/notifications', '/rentals/check-availability', '/search'];

// Selective invalidation map so mutations keep unrelated tabs warm
const INVALIDATION_MAP = [
  ['/rentals', ['/rentals', '/dashboard', '/bikes', '/customers', '/ledger', '/reports', '/partners', '/settlements', '/notifications']],
  ['/expenses', ['/expenses', '/dashboard', '/bikes', '/ledger', '/reports', '/partners', '/settlements']],
  ['/fuel', ['/fuel', '/expenses', '/dashboard', '/bikes', '/ledger', '/reports', '/partners', '/settlements']],
  ['/maintenance', ['/maintenance', '/expenses', '/dashboard', '/bikes', '/ledger', '/reports', '/partners', '/settlements', '/notifications']],
  ['/bikes', ['/bikes', '/dashboard', '/rentals', '/reports', '/partners']],
  ['/customers', ['/customers', '/rentals', '/dashboard']],
  ['/partners', ['/partners', '/capital', '/settlements', '/dashboard', '/ledger', '/reports', '/notifications']],
  ['/capital', ['/capital', '/partners', '/settlements', '/dashboard', '/ledger', '/reports']],
  ['/settlements', ['/settlements', '/partners', '/dashboard', '/ledger', '/reports', '/notifications']],
  ['/settings', ['/settings', '/dashboard']],
  ['/notifications', ['/notifications']],
  ['/auth', ['/auth']]
];

function shouldBypassCache(endpoint) {
  return NO_CACHE_PREFIXES.some((prefix) => endpoint.startsWith(prefix));
}

function invalidateCacheForMutation(endpoint) {
  const match = INVALIDATION_MAP.find(([prefix]) => endpoint.startsWith(prefix));
  if (!match) {
    requestCache.clear();
    return;
  }
  const prefixes = match[1];
  for (const key of requestCache.keys()) {
    const path = key.slice(API_BASE.length);
    if (prefixes.some((p) => path.startsWith(p))) {
      requestCache.delete(key);
    }
  }
}

export function clearApiCache() {
  requestCache.clear();
  inFlightRequests.clear();
}

function getAuthHeader() {
  const token = localStorage.getItem('throttlex_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const isGet = !options.method || options.method.toUpperCase() === 'GET';
  const bypass = options.skipCache || shouldBypassCache(endpoint);

  // Return instantly from in-memory cache if fresh
  if (isGet && !bypass) {
    const cached = requestCache.get(url);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
      return cached.data;
    }
  }

  // Deduplicate identical concurrent GET requests
  if (isGet && inFlightRequests.has(url)) {
    return inFlightRequests.get(url);
  }

  const execFetch = (async () => {
    const headers = {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...options.headers
    };

    let response;
    try {
      response = await fetch(url, { ...options, headers });
    } catch (netErr) {
      throw new Error('Unable to connect to the backend server. Please verify your connection.');
    }

    let data = {};
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json().catch(() => ({}));
    } else {
      const rawText = await response.text().catch(() => '');
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          if (response.status === 500) {
            data = {
              message: 'Server error (500). If deployed on Vercel, please verify MONGODB_URI in Vercel Environment Variables and MongoDB Atlas IP access (0.0.0.0/0).'
            };
          } else {
            data = { message: `Request failed (${response.status})` };
          }
        }
      }
    }

    if (!response.ok) {
      const errorMsg =
        data.message ||
        (response.status === 500
          ? 'Server error (500). Please check your database connection or MONGODB_URI.'
          : `Request failed with status ${response.status}`);
      throw new Error(errorMsg);
    }

    // Cache GET responses; selectively invalidate affected groups on mutations
    if (isGet && !bypass) {
      requestCache.set(url, { data, timestamp: Date.now() });
    } else if (!isGet) {
      invalidateCacheForMutation(endpoint);
    }

    return data;
  })();

  if (isGet) {
    inFlightRequests.set(url, execFetch);
    execFetch.finally(() => {
      inFlightRequests.delete(url);
    });
  }

  return execFetch;
}

export const api = {
  clearCache: clearApiCache,
  // Auth
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Dashboard
  getDashboardData: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/dashboard${q ? `?${q}` : ''}`);
  },

  // Bikes
  getBikes: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/bikes${q ? `?${q}` : ''}`);
  },
  getBikeById: (id) => request(`/bikes/${id}`),
  createBike: (payload) => request('/bikes', { method: 'POST', body: JSON.stringify(payload) }),
  updateBike: (id, payload) => request(`/bikes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBike: (id) => request(`/bikes/${id}`, { method: 'DELETE' }),

  // Rentals
  checkAvailability: (params) => {
    const q = new URLSearchParams(params).toString();
    return request(`/rentals/check-availability?${q}`);
  },
  getRentals: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/rentals${q ? `?${q}` : ''}`);
  },
  getRentalById: (id) => request(`/rentals/${id}`),
  getRentalAgreement: (id) => request(`/rentals/${id}/agreement`),
  createRental: (payload) => request('/rentals', { method: 'POST', body: JSON.stringify(payload) }),
  recordHandoverInspection: (id, payload) => request(`/rentals/${id}/handover`, { method: 'POST', body: JSON.stringify(payload) }),
  recordReturnInspection: (id, payload) => request(`/rentals/${id}/return-inspection`, { method: 'POST', body: JSON.stringify(payload) }),
  returnBike: (id, payload) => request(`/rentals/${id}/return`, { method: 'POST', body: JSON.stringify(payload) }),
  recordRentalPayment: (id, payload) => request(`/rentals/${id}/payment`, { method: 'POST', body: JSON.stringify(payload) }),
  addExtraCharge: (id, payload) => request(`/rentals/${id}/extra-charge`, { method: 'POST', body: JSON.stringify(payload) }),
  reopenRental: (id) => request(`/rentals/${id}/reopen`, { method: 'POST' }),
  cancelRental: (id) => request(`/rentals/${id}/cancel`, { method: 'POST' }),

  // Customers
  getCustomers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/customers${q ? `?${q}` : ''}`);
  },
  getCustomerById: (id) => request(`/customers/${id}`),
  createCustomer: (payload) => request('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomer: (id, payload) => request(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCustomer: (id) => request(`/customers/${id}`, { method: 'DELETE' }),

  // Expenses
  getExpenses: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/expenses${q ? `?${q}` : ''}`);
  },
  createExpense: (payload) => request('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  // Fuel & Maintenance
  getFuelEntries: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/fuel${q ? `?${q}` : ''}`);
  },
  addFuelEntry: (payload) => request('/fuel', { method: 'POST', body: JSON.stringify(payload) }),
  getMaintenance: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/maintenance${q ? `?${q}` : ''}`);
  },
  addMaintenance: (payload) => request('/maintenance', { method: 'POST', body: JSON.stringify(payload) }),

  // Partners & Settlements
  getPartners: () => request('/partners'),
  getPartnerById: (id) => request(`/partners/${id}`),
  getPartnerWallet: (id) => request(`/partners/${id}/wallet`),
  createPartner: (payload) => request('/partners', { method: 'POST', body: JSON.stringify(payload) }),
  updatePartner: (id, payload) => request(`/partners/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deactivatePartner: (id) => request(`/partners/${id}/deactivate`, { method: 'POST' }),
  setPartnerLoginAccess: (id, payload) => request(`/partners/${id}/login-access`, { method: 'POST', body: JSON.stringify(payload) }),

  // Capital & Investment Tracking
  getCapital: () => request('/capital'),
  createInvestment: (payload) => request('/capital', { method: 'POST', body: JSON.stringify(payload) }),
  syncOwnershipToShare: () => request('/capital/sync-ownership', { method: 'POST' }),
  deleteInvestment: (id) => request(`/capital/${id}`, { method: 'DELETE' }),

  getSettlements: () => request('/settlements'),
  recordSettlement: (payload) => request('/settlements', { method: 'POST', body: JSON.stringify(payload) }),

  // Ledger
  getTransactions: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/ledger${q ? `?${q}` : ''}`);
  },
  getAuditLogs: () => request('/ledger/audit-logs'),

  // Reports
  getReports: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/reports${q ? `?${q}` : ''}`);
  },

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload) => request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),

  // Notifications
  getNotifications: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/notifications${qs ? `?${qs}` : ''}`);
  },
  getUnreadCount: () => request('/notifications/unread-count'),
  markAsRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllAsRead: () => request('/notifications/mark-all-read', { method: 'PATCH' }),
  dismissNotification: (id) => request(`/notifications/${id}/dismiss`, { method: 'PATCH' }),
  clearAllNotifications: () => request('/notifications/clear-all', { method: 'PATCH' }),

  // Global Search
  globalSearch: (q) => request(`/search?q=${encodeURIComponent(q)}`)
};
