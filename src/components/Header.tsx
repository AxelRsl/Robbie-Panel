"use client";

import { Bot, ChevronDown, User, LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export function Header() {
  const { user, signOut } = useAuth();

  return (
    <header className="h-12 bg-[#f0f4ff] border-b border-gray-200 flex items-center justify-between px-4">
      <div className="flex items-center gap-2 text-sm text-red-600">
        <span>Logged into <strong>Lidd_Greeting bot</strong>.</span>
        <span className="text-gray-500">
          Remember to logout after your operation.
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1 text-sm text-blue-600 cursor-pointer hover:underline">
          <Bot size={16} />
          <span>AgentOS: Nova & Minibot</span>
          <ChevronDown size={14} />
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-700">
          <User size={16} />
          <span>{user?.email?.split("@")[0] || "User"}</span>
        </div>

        <button
          onClick={signOut}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition-colors"
          title="Sign out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  );
}
