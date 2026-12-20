const API_BASE = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`);

const STORAGE_KEY = 'duitflow_user';

export const loadSession = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
};
export const saveSession = (user) => {
  try {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  } catch { /* Storage may be disabled. */ }
};

/** fetch() for the DuitFlow API: adds the session token and reports expiry. */
export const apiFetch = async (path, { body, ...options } = {}) => {
  const token = loadSession()?.token;
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  // Ignore late replies that belong to a previous session.
  if (response.status === 401 && token && loadSession()?.token === token) {
    window.dispatchEvent(new Event('auth:expired'));
  }
  return response;
};
