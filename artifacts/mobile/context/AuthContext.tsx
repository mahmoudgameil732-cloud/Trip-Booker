import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, type ApiDriver, type ApiUser } from "@/lib/api";

export type UserRole = "rider" | "driver";

export interface User {
  id: number;
  name: string;
  email: string | null;
  phone: string;
  role: UserRole | null;
  sessionToken: string;
  avatar?: string;
}

export interface AuthLoginResult {
  role: UserRole | null;
  user: ApiUser;
  driver: ApiDriver | null;
}

export interface AuthUpdateRoleResult {
  user: ApiUser;
  driver: ApiDriver | null;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<AuthLoginResult>;
  signup: (name: string, email: string, phone: string, password: string, role: UserRole) => Promise<{ role: UserRole; driver: ApiDriver | null }>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  updateRole: (role: UserRole) => Promise<AuthUpdateRoleResult>;
}

const AuthContext = createContext<AuthContextType | null>(null);
const USER_KEY = "@muasla_user_v2";

function buildUser(apiUser: ApiUser, sessionToken: string): User {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    phone: apiUser.phone,
    role: apiUser.role,
    sessionToken,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(USER_KEY).then((val) => {
      if (val) {
        try {
          const parsed = JSON.parse(val);
          if (parsed.sessionToken === undefined) parsed.sessionToken = "";
          setUser(parsed);
        } catch { setUser(null); }
      }
      setIsLoading(false);
    });
  }, []);

  const login = useCallback(async (phone: string, password: string): Promise<AuthLoginResult> => {
    const { user: apiUser, sessionToken, driver } = await api.auth.login({ phone, password });
    const u = buildUser(apiUser, sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return { role: apiUser.role, user: apiUser, driver };
  }, []);

  const signup = useCallback(async (
    name: string,
    email: string,
    phone: string,
    password: string,
    role: UserRole,
  ): Promise<{ role: UserRole; driver: ApiDriver | null }> => {
    const { user: apiUser, sessionToken, driver } = await api.auth.signup({ name, email, phone, password, role });
    const u = buildUser(apiUser, sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return { role: apiUser.role as UserRole, driver };
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
    setUser(updated);
  }, [user]);

  const updateRole = useCallback(async (role: UserRole): Promise<AuthUpdateRoleResult> => {
    if (!user || !user.sessionToken) throw new Error("Not authenticated");
    const { user: apiUser, driver } = await api.auth.updateRole({
      sessionToken: user.sessionToken,
      role,
    });
    const updated = buildUser(apiUser, user.sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
    setUser(updated);
    return { user: apiUser, driver };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, updateUser, updateRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
