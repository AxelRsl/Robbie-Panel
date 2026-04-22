"use client";

import { LucideIcon } from "lucide-react";

type Props = {
  icon: LucideIcon;
  title: string;
  description: string;
  comingSoon?: string;
};

export function PlaceholderPage({ icon: Icon, title, description, comingSoon }: Props) {
  return (
    <div className="max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <Icon className="text-[#e91e63] dark:text-pink-400" size={24} />
        <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">{title}</h1>
      </div>
      <div className="glass-panel rounded-xl p-6">
        <p className="text-slate-500 dark:text-slate-400 text-sm">{description}</p>
        <div className="mt-6 text-center text-slate-400 dark:text-slate-500 py-12 border-2 border-dashed border-pink-200/40 dark:border-slate-600 rounded-xl bg-white/30 dark:bg-slate-800/30">
          {comingSoon || "Coming soon"}
        </div>
      </div>
    </div>
  );
}
