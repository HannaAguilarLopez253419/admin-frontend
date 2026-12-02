const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(/\/+$/, '');
const TOKEN_KEY = 'cms_admin_token';

let unauthorizedCallback = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedCallback = fn;
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignorar si storage no está disponible
  }
}

function parseErrorDetail(data, status) {
  if (!data) return `Error del servidor (${status})`;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail
      .map((item) => {
        if (typeof item === 'string') return item;
        const loc = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : '';
        return loc ? `${loc}: ${item.msg}` : item.msg || 'Dato inválido';
      })
      .join(' · ');
  }
  return `Error del servidor (${status})`;
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifica que la API esté en línea y CORS configurado.');
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);

  if (res.status === 401) {
    if (token) {
      setToken('');
      if (unauthorizedCallback) {
        unauthorizedCallback('Tu sesión expiró. Inicia sesión nuevamente.');
      }
    }
    throw new Error(parseErrorDetail(data, res.status));
  }

  if (!res.ok) {
    throw new Error(parseErrorDetail(data, res.status));
  }

  return data;
}

export const api = {
  apiBase: API_BASE,

  async login(email, password) {
    const form = new URLSearchParams();
    form.append('username', email.trim());
    form.append('password', password);

    let res;
    try {
      res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form,
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor. Verifica que la API esté en línea y CORS configurado.');
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(parseErrorDetail(data, res.status));
    }
    setToken(data.access_token);
    return data;
  },

  me: () => request('/auth/me'),

  // Sitios
  listSites: () => request('/sites'),
  updateSite: (siteId, payload) =>
    request(`/sites/${siteId}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Publicaciones / Entradas
  listPublications: ({ siteId = '', status = '' } = {}) => {
    const params = new URLSearchParams();
    if (siteId) params.set('site_id', siteId);
    if (status) params.set('status', status);
    const qs = params.toString();
    return request(`/publications${qs ? `?${qs}` : ''}`);
  },
  getPublication: (pubId) => request(`/publications/${pubId}`),
  createPublication: (payload) =>
    request('/publications', { method: 'POST', body: JSON.stringify(payload) }),
  updatePublication: (pubId, payload) =>
    request(`/publications/${pubId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deletePublication: (pubId) => request(`/publications/${pubId}`, { method: 'DELETE' }),
  publishPublication: (pubId) =>
    request(`/publications/${pubId}/publish`, { method: 'POST', body: JSON.stringify({}) }),

  // Medios
  listMedia: (siteId = '') =>
    request(`/media${siteId ? `?site_id=${encodeURIComponent(siteId)}` : ''}`),
  uploadMedia: (file, { siteId = '', syncToGithub = false, githubFolder = 'img' } = {}) => {
    const form = new FormData();
    form.append('file', file);
    if (siteId) form.append('site_id', siteId);
    form.append('sync_to_github', String(syncToGithub));
    form.append('github_folder', githubFolder);
    return request('/media/upload', { method: 'POST', body: form });
  },
  deleteMedia: (mediaId) => request(`/media/${mediaId}`, { method: 'DELETE' }),

  // Métricas
  getSiteMetricsSummary: (siteId) => request(`/sites/${siteId}/metrics/summary`),
  getPublicationMetrics: (pubId, refresh = false) =>
    request(`/publications/${pubId}/metrics?refresh=${refresh}`),
};
