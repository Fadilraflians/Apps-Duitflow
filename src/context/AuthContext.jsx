import { createContext, useCallback, useEffect, useState } from 'react';
import { apiFetch, loadSession, saveSession } from '../utils/api';

export const AuthContext = createContext();

const EXPIRED_NOTICE = 'Demi keamanan, silakan masuk lagi.';

export const AuthProvider = ({ children }) => {
  // Read the saved session synchronously so the first render already knows
  // whether someone is signed in (avoids a flash of the landing page).
  // Sessions saved before tokens existed must sign in again.
  const [user, setUser] = useState(() => {
    const stored = loadSession();
    return stored?.token ? stored : null;
  });
  const [notice, setNotice] = useState(() => {
    const stored = loadSession();
    return stored && !stored.token ? EXPIRED_NOTICE : '';
  });

  const login = (userData) => {
    saveSession(userData);
    setNotice('');
    setUser(userData);
  };

  const endSession = useCallback((message = '') => {
    saveSession(null);
    setNotice(message);
    setUser(null);
  }, []);

  const logout = () => {
    // The request reads the token before the session is cleared.
    apiFetch('/logout', { method: 'POST' }).catch(() => {});
    endSession();
  };

  useEffect(() => {
    const onExpired = () => endSession(EXPIRED_NOTICE);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [endSession]);

  const updateUserLimit = async (newLimit) => {
    if (!user) return;
    try {
      const response = await apiFetch(`/users/${user.id}/limit`, {
        method: 'PUT',
        body: { monthly_limit: newLimit }
      });
      if (response.ok) {
        const updatedUser = { ...user, monthly_limit: parseFloat(newLimit) };
        setUser(updatedUser);
        saveSession(updatedUser);
      }
    } catch (err) {
      console.error("Failed to update limit", err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, notice, login, logout, updateUserLimit }}>
      {children}
    </AuthContext.Provider>
  );
};
