/* eslint-disable react-refresh/only-export-components -- context file intentionally exports both the provider and the `useAuth` hook */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getMyProfile, hasAction, type UserProfile } from "../services/user";
import { getToken } from "../services/api";

type AuthContextValue = {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const p = await getMyProfile();
      setProfile(p);
    } catch (e) {
      setProfile(null);
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value: AuthContextValue = {
    profile,
    loading,
    error,
    isAdmin: hasAction(profile, "usuarios:administrar_permisos"),
    refresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
