"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { DotHoverEffect } from "./DotHoverEffect";
import { Loader2 } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (!loading && !user && !isLoginPage) {
      router.replace("/login");
    }
    // Don't auto-redirect from login page - let the login page handle navigation
    // This prevents redirect race conditions during Google sign-in validation
  }, [user, loading, isLoginPage, router]);

  // Loading state
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center app-bg">
        <Loader2 size={32} className="animate-spin text-pink-600 dark:text-pink-400" />
      </div>
    );
  }

  // Login page — no sidebar/header
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Not authenticated — show nothing while redirecting
  if (!user) {
    return null;
  }

  // Authenticated — full layout with glassmorphism background
  return (
    <div className="flex h-screen overflow-hidden app-bg">
      <DotHoverEffect />
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden relative z-10">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
