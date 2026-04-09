import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, type ApiUser } from "@/lib/api";

export type UserRole = "rider" | "driver";

export interface User {
  id: number;
  name: string;
  email: string | null;
  phone: string;
  role: UserRole;
  roleConfirmed: boolean;
  sessionToken: string;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<UserRole>;
  signup: (
    name: string,
    email: string,
    phone: string,
    password: string,
    role?: UserRole
  ) => Promise<UserRole>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  updateRole: (role: UserRole) => Promise<void>;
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
    roleConfirmed: apiUser.roleConfirmed,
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
          if (parsed.roleConfirmed === undefined) parsed.roleConfirmed = true;
          if (!parsed.sessionToken) parsed.sessionToken = "";
          setUser(parsed);
        } catch { setUser(null); }
      }
      setIsLoading(false);
    });
  }, []);

  const login = useCallback(async (phone: string, password: string): Promise<UserRole> => {
    const { user: apiUser, sessionToken } = await api.auth.login({ phone, password });
    const u = buildUser(apiUser, sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return apiUser.role;
  }, []);

  const signup = useCallback(async (
    name: string,
    email: string,
    phone: string,
    password: string,
    role: UserRole = "rider"
  ): Promise<UserRole> => {
    const { user: apiUser, sessionToken } = await api.auth.signup({ name, email, phone, password, role });
    const u = buildUser(apiUser, sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return apiUser.role;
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

  const updateRole = useCallback(async (role: UserRole) => {
    if (!user || !user.sessionToken) throw new Error("Not authenticated");
    const { user: apiUser } = await api.auth.updateRole({
      sessionToken: user.sessionToken,
      role,
    });
    const updated = buildUser(apiUser, user.sessionToken);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
    setUser(updated);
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
