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
        <Icon className="text-blue-600" size={24} />
        <h1 className="text-xl font-semibold text-gray-800">{title}</h1>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <p className="text-gray-500 text-sm">{description}</p>
        <div className="mt-6 text-center text-gray-400 py-12 border-2 border-dashed border-gray-200 rounded-lg">
          {comingSoon || "Coming soon"}
        </div>
      </div>
    </div>
  );
}
