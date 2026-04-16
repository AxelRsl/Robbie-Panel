"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

/**
 * Sistema de autenticación simple sin Firebase.
 * 
 * Para producción, puedes:
 * 1. Implementar autenticación en el robot y validar tokens
 * 2. Usar un servicio de auth externo (Auth0, Clerk, etc.)
 * 3. Mantener este sistema simple si el panel solo se usa en red local
 */

type User = {
  email: string;
  name: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
});

// Usuarios permitidos (en producción, esto vendría del robot o un servicio)
const ALLOWED_USERS: Record<string, { password: string; name: string }> = {
  "admin@liddai.com": { password: "admin123", name: "Admin LIDDAI" },
  "axel@liddai.com": { password: "axel123", name: "Axel Cabrera" },
  "hector@liddai.com": { password: "hector123", name: "Hector Martinez" },
};

const AUTH_STORAGE_KEY = "liddai_panel_auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restaurar sesión al cargar
  useEffect(() => {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const normalizedEmail = email.toLowerCase().trim();
    const allowedUser = ALLOWED_USERS[normalizedEmail];

    if (!allowedUser) {
      throw { code: "auth/user-not-found", message: "Usuario no encontrado" };
    }

    if (allowedUser.password !== password) {
      throw { code: "auth/wrong-password", message: "Contraseña incorrecta" };
    }

    const newUser: User = {
      email: normalizedEmail,
      name: allowedUser.name,
    };

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(newUser));
    setUser(newUser);
  };

  const signOut = async () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
