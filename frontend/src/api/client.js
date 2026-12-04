/**
 * FoodShare API Client
 * Wraps all REST endpoints conforming to the Master Specification
 */

const configuredApiBase = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE ||
  ''
).replace(/\/+$/, '');

const API_BASE = configuredApiBase
  ? configuredApiBase.endsWith('/api/v1')
    ? configuredApiBase
    : `${configuredApiBase}/api/v1`
  : '/api/v1';

function formatErrorDetail(rawDetail) {
  if (typeof rawDetail === 'string') {
    return rawDetail;
  }
  if (Array.isArray(rawDetail)) {
    const formatted = rawDetail
      .map((item) => {
        const parts = Array.isArray(item?.loc)
          ? item.loc.filter((part) => part !== 'body')
          : [];
        const field = parts.length > 0 ? String(parts[parts.length - 1]) : 'field';
        const msg = item?.msg || 'Invalid value';
        return `${field}: ${msg}`;
      })
      .join('; ');
    return formatted || 'Something went wrong. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('foodshare_token');
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login') {
      localStorage.removeItem('foodshare_token');
      window.dispatchEvent(new CustomEvent('foodshare:unauthorized'));
    }
    const rawDetail = data?.detail;
    const message = formatErrorDetail(rawDetail);
    const error = new Error(message);
    error.status = response.status;
    error.code = data?.code || 'ERROR';
    error.detail = message;
    if (Array.isArray(rawDetail)) {
      error.errors = rawDetail;
    }
    throw error;
  }

  return data;
}

export const api = {
  // Auth endpoints
  auth: {
    login: (credentials) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    register: (payload) =>
      request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  // User profile
  users: {
    getMe: () => request('/users/me'),
    updateMe: (payload) =>
      request('/users/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },

  // Donor endpoints
  donor: {
    createDonation: (payload) =>
      request('/donations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    getMyDonations: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/donations/mine${q ? `?${q}` : ''}`);
    },
    updateDonation: (id, payload) =>
      request(`/donations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    cancelDonation: (id) =>
      request(`/donations/${id}/cancel`, {
        method: 'POST',
      }),
  },

  // NGO & Shared Donation endpoints
  donations: {
    browse: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/donations${q ? `?${q}` : ''}`);
    },
    getDetail: (id) => request(`/donations/${id}`),
    accept: (id) =>
      request(`/donations/${id}/accept`, {
        method: 'POST',
      }),
    pickup: (id, payloadOrUrl) => {
      const payload =
        typeof payloadOrUrl === 'string'
          ? { image_url: payloadOrUrl }
          : payloadOrUrl;
      return request(`/donations/${id}/pickup`, {
        method: 'POST',
        ...(payload ? { body: JSON.stringify(payload) } : {}),
      });
    },
    distribute: (id, imageUrl) =>
      request(`/donations/${id}/distribute`, {
        method: 'POST',
        ...(imageUrl ? { body: JSON.stringify({ image_url: imageUrl }) } : {}),
      }),
    complete: (id, imageUrl) =>
      request(`/donations/${id}/complete`, {
        method: 'POST',
        ...(imageUrl ? { body: JSON.stringify({ image_url: imageUrl }) } : {}),
      }),
  },

  uploads: {
    uploadImage: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return request('/uploads/image', {
        method: 'POST',
        body: formData,
      });
    },
  },

  // NGO specific
  ngo: {
    getMyDonations: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/ngo/donations${q ? `?${q}` : ''}`);
    },
  },

  // Admin endpoints
  admin: {
    getStats: () => request('/admin/stats'),
    getUsers: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/admin/users${q ? `?${q}` : ''}`);
    },
    setUserStatus: (id, isActive) =>
      request(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      }),
    getPendingNgos: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/admin/ngos/pending${q ? `?${q}` : ''}`);
    },
    verifyNgo: (id, approve) =>
      request(`/admin/ngos/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ approve }),
      }),
    getDonations: (params = {}) => {
      const q = new URLSearchParams(params).toString();
      return request(`/admin/donations${q ? `?${q}` : ''}`);
    },
  },
};
