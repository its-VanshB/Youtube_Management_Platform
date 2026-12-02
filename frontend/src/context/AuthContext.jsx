import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearAuthTokens } from "../api";

const AuthContext = createContext(null);

function getInitialTheme() {
  try {
    const saved = localStorage.getItem("streamly-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore storage errors
  }
  return "dark";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscriptions, setSubscriptions] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("streamly-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const notify = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshSubscriptions = useCallback(async () => {
    try {
      const channels = await api("/subscriptions/channels");
      setSubscriptions(channels || []);
    } catch {
      setSubscriptions([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api("/users/me");
      setUser(me);
      if (me) {
        api("/subscriptions/channels")
          .then((channels) => setSubscriptions(channels || []))
          .catch(() => setSubscriptions([]));
      }
      return me;
    } catch {
      setUser(null);
      setSubscriptions([]);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await api("/users/logout", { method: "POST", body: "{}" });
    } catch {
      // Clear local session even if request fails
    }
    clearAuthTokens();
    setUser(null);
    setSubscriptions([]);
    notify("Signed out", "info");
  }, [notify]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        refreshUser,
        subscriptions,
        refreshSubscriptions,
        logout,
        toasts,
        notify,
        dismissToast,
        theme,
        toggleTheme
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
