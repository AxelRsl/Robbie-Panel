"use client";

import { Bot, ChevronDown, User, LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span>Logged into <strong className="text-slate-700">Lidd_Greeting bot</strong></span>
        <span className="text-slate-400">·</span>
        <span className="text-slate-400">
          Remember to logout after your operation
        </span>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1.5 text-sm text-pink-600 cursor-pointer hover:text-pink-700 transition-colors">
          <Bot size={16} />
          <span className="font-medium">AgentOS: Nova & Minibot</span>
          <ChevronDown size={14} />
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <div className="w-7 h-7 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs font-bold">
            {(user?.email?.split("@")[0] || "U").charAt(0).toUpperCase()}
          </div>
          <span className="font-medium">{user?.email?.split("@")[0] || "User"}</span>
        </div>

        <button
          onClick={signOut}
          className="flex items-center gap-1 text-sm text-slate-400 hover:text-red-500 transition-colors"
          title="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
