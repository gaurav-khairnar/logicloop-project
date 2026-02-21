import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { clearAllSolverDraftsForProfile, getUserScope } from "../utils/persistence";

const AuthContext = createContext(null);
const AUTH_META_KEY = "logicloop_auth_meta";

const getStoredSession = () => {
  const token = localStorage.getItem("token");
  if (!token) return { token: null, profile: null, streak: 0 };

  try {
    const meta = JSON.parse(localStorage.getItem(AUTH_META_KEY) || "{}");
    return {
      token,
      profile: meta.profile || null,
      streak: typeof meta.streak === "number" ? meta.streak : 3
    };
  } catch {
    return { token, profile: null, streak: 3 };
  }
};

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(getStoredSession);

  const setAuthSession = useCallback(({ token, profile, streak = 3 }) => {
    localStorage.setItem("token", token);
    localStorage.setItem(
      AUTH_META_KEY,
      JSON.stringify({
        profile: profile || null,
        streak
      })
    );
    setSession({ token, profile: profile || null, streak });
  }, []);

  const logout = useCallback(() => {
    // Keep stable progress/history data per profile, but clear volatile in-progress solver drafts.
    setSession((prev) => {
      clearAllSolverDraftsForProfile(prev.profile);
      return { token: null, profile: null, streak: 0 };
    });
    localStorage.removeItem("token");
    localStorage.removeItem(AUTH_META_KEY);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(session.token),
      token: session.token,
      profile: session.profile,
      userScope: getUserScope(session.profile),
      streak: session.streak,
      setAuthSession,
      logout
    }),
    [session, setAuthSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
