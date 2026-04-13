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
        <Icon className="text-pink-600" size={24} />
        <h1 className="text-xl font-semibold text-slate-800">{title}</h1>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <p className="text-slate-500 text-sm">{description}</p>
        <div className="mt-6 text-center text-slate-400 py-12 border-2 border-dashed border-slate-200 rounded-xl">
          {comingSoon || "Coming soon"}
        </div>
      </div>
    </div>
  );
}
