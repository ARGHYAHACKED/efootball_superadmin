"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ROLE_RANK, type AuthTokens, type AuthUser, type Role } from "@kickoff/shared";
import { get, onTokenRefresh, post, refreshSession, setAccessToken } from "./api";

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the initial silent refresh finishes. */
  initializing: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  register: (data: { email: string; username: string; password: string; fullName?: string }) => Promise<AuthUser>;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (role: Role) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function homeFor(user: AuthUser | null) {
  if (!user) return "/login";
  // This console is for super admins only; anyone else is sent back to the login screen.
  return user.role === "super_admin" ? "/super-admin/dashboard" : "/login?denied=1";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const off = onTokenRefresh((t) => setUser(t?.user ?? null));
    refreshSession().finally(() => setInitializing(false));
    return () => {
      off();
    };
  }, []);

  const accept = useCallback((t: AuthTokens) => {
    setAccessToken(t.accessToken);
    setUser(t.user);
    return t.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      login: async (identifier, password) => accept(await post<AuthTokens>("/auth/login", { identifier, password })),
      register: async (data) => accept(await post<AuthTokens>("/auth/register", data)),
      loginWithGoogle: async (idToken) => accept(await post<AuthTokens>("/auth/google", { idToken })),
      logout: async () => {
        try {
          await post("/auth/logout");
        } finally {
          setAccessToken(null);
          setUser(null);
          router.push("/login");
        }
      },
      refreshUser: async () => {
        // Re-issue tokens so role changes (e.g. organizer approval) are reflected.
        const t = await refreshSession();
        if (t) setUser(t.user);
        else setUser(await get<AuthUser>("/auth/me"));
      },
      hasRole: (role) => Boolean(user && ROLE_RANK[user.role] >= ROLE_RANK[role]),
    }),
    [user, initializing, accept, router],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
