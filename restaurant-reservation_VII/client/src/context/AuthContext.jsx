import { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { registerUser, loginUser, getCurrentUser, logoutUser } from '@services/auth.service';

const AuthContext = createContext(undefined);

/**
 * Global auth state provider.
 *
 * The JWT itself lives in an httpOnly cookie the browser manages
 * automatically (see axiosInstance.js) — this context never touches
 * the token directly. On mount, it asks the server "who am I?" via
 * GET /auth/me; if the cookie is present and valid, the session is
 * restored without the user needing to log in again on refresh.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true); // true until the initial /me check resolves

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      try {
        const { data } = await getCurrentUser();
        if (!cancelled) setUser(data.user);
      } catch {
        // No valid session cookie — that's fine, just stay logged out.
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await loginUser(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await registerUser(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return ctx;
};
