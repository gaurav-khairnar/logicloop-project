import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { clearAllSolverDraftsForProfile, getUserScope } from "../utils/persistence";

const AuthContext = createContext(null);
const AUTH_META_KEY = "logicloop_auth_meta";

const getStoredSession = () => {
  const token = localStorage.getItem("token");
  if (!token) return { token: null, profile: null, streak: 0, streakSolvedToday: false };

  try {
    const meta = JSON.parse(localStorage.getItem(AUTH_META_KEY) || "{}");
    return {
      token,
      profile: meta.profile || null,
      streak: typeof meta.streak === "number" ? meta.streak : 0,
      streakSolvedToday: Boolean(meta.streakSolvedToday)
    };
  } catch {
    return { token, profile: null, streak: 0, streakSolvedToday: false };
  }
};

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(getStoredSession);

  const setAuthSession = useCallback(({ token, profile, streak = 0, streakSolvedToday = false }) => {
    localStorage.setItem("token", token);
    localStorage.setItem(
      AUTH_META_KEY,
      JSON.stringify({
        profile: profile || null,
        streak,
        streakSolvedToday
      })
    );
    setSession({ token, profile: profile || null, streak, streakSolvedToday });
  }, []);

  const updateStreak = useCallback((streak, streakSolvedToday) => {
    setSession(prev => {
      const newState = { ...prev, streak, streakSolvedToday };
      localStorage.setItem(AUTH_META_KEY, JSON.stringify({
        profile: newState.profile,
        streak: newState.streak,
        streakSolvedToday: newState.streakSolvedToday
      }));
      return newState;
    });
  }, []);

  const logout = useCallback(() => {
    setSession((prev) => {
      clearAllSolverDraftsForProfile(prev.profile);
      return { token: null, profile: null, streak: 0, streakSolvedToday: false };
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
      streakSolvedToday: session.streakSolvedToday,
      setAuthSession,
      updateStreak,
      logout
    }),
    [session, setAuthSession, updateStreak, logout]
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
