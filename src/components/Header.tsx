"use client";

import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="h-14 glass-panel border-b border-white/30 dark:border-slate-700/40 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        {/* Left side intentionally minimal */}
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />

        <div className="h-6 w-px bg-pink-200/40 dark:bg-slate-700 mx-1" />

        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-100 to-pink-200 dark:from-pink-900/40 dark:to-pink-800/40 text-[#e91e63] dark:text-pink-400 flex items-center justify-center text-xs font-bold border border-pink-200/50 dark:border-pink-700/30">
            {(user?.email?.split("@")[0] || "U").charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-slate-700 dark:text-slate-200 hidden md:inline">
            {user?.email?.split("@")[0] || "User"}
          </span>
        </div>

        <button
          onClick={signOut}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50/50 dark:hover:bg-red-900/10"
          title="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
