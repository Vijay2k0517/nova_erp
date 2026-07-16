"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import apiClient from "@/services/api-client";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Validate session client tokens on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // Simple route guarding depending on paths
  useEffect(() => {
    if (!loading) {
      const token = localStorage.getItem("nova_access_token");
      const isAuthPage = pathname === "/login";

      if (!token && !isAuthPage) {
        router.push("/login");
      } else if (token && isAuthPage) {
        router.push("/");
      }
    }
  }, [user, loading, pathname]);

  const checkAuth = async () => {
    setLoading(true);
    const token = localStorage.getItem("nova_access_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    
    try {
      const response = await apiClient.get("/users/me");
      if (response.data) {
        setUser({
          id: response.data.id,
          email: response.data.email,
          name: `${response.data.first_name} ${response.data.last_name}`,
          role: response.data.role
        });
        
        // Update storage settings
        localStorage.setItem("nova_user_role", response.data.role);
        localStorage.setItem("nova_user_name", `${response.data.first_name} ${response.data.last_name}`);
      }
    } catch (error) {
      localStorage.removeItem("nova_access_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await apiClient.post("/auth/login", { email, password });
      const { access_token, role, user_name, user_id } = response.data;
      
      localStorage.setItem("nova_access_token", access_token);
      localStorage.setItem("nova_user_role", role);
      localStorage.setItem("nova_user_name", user_name);
      localStorage.setItem("nova_user_email", email);
      
      setUser({
        id: user_id,
        email: email,
        name: user_name,
        role: role
      });
      
      router.push("/");
      return response.data;
    } catch (error: any) {
      throw error.response?.data?.error || error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch (e) {
      // Ignore if session client clearing fails
    } finally {
      localStorage.removeItem("nova_access_token");
      localStorage.removeItem("nova_user_role");
      localStorage.removeItem("nova_user_name");
      localStorage.removeItem("nova_user_email");
      setUser(null);
      router.push("/login");
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be called inside AuthProvider");
  }
  return context;
}
