const API_BASE = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000/api`);

const STORAGE_KEY = 'duitflow_user';
const HIDDEN_KEY = 'duitflow_hidden_at';
const REFRESH_MS = 5000;

// sessionStorage survives a refresh but is cleared when the app is closed, so
// users sign in each time they open DuitFlow.
export const loadSession = () => {
  try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY)); } catch { return null; }
};
export const saveSession = (user) => {
  try {
    sessionStorage.removeItem(HIDDEN_KEY);
    if (user) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch { /* Storage may be disabled. */ }
};

/** Switching apps or tabs does not close DuitFlow, so leaving is tracked as well. */
export const markHidden = () => {
  try { sessionStorage.setItem(HIDDEN_KEY, String(Date.now())); } catch { /* Storage may be disabled. */ }
};
export const clearHidden = () => {
  try { sessionStorage.removeItem(HIDDEN_KEY); } catch { /* Storage may be disabled. */ }
};

/**
 * Leaving the app, even briefly, means signing in again. A page refresh also
 * hides the page for a moment, so pass `isPageLoad` to allow it.
 */
export const mustSignInAgain = (isPageLoad = false) => {
  try {
    const hiddenAt = Number(sessionStorage.getItem(HIDDEN_KEY));
    return hiddenAt > 0 && (!isPageLoad || Date.now() - hiddenAt > REFRESH_MS);
  } catch { return false; }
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

// Earlier versions kept the session on the device: remove it and end it on the server.
try {
  const token = JSON.parse(localStorage.getItem(STORAGE_KEY))?.token;
  localStorage.removeItem(STORAGE_KEY);
  if (token) {
    fetch(`${API_BASE}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
  }
} catch { /* Storage may be disabled. */ }
