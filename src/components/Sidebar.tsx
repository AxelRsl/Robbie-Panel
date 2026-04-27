"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ShieldCheck,
  Bot,
  MessageSquareText,
  Map,
  Sparkles,
  Wrench,
  CalendarClock,
  LayoutDashboard,
  ShoppingCart,
  Image,
  Wifi,
  Mic,
  Code,
  Settings,
  Users,
  ChevronDown,
  ChevronRight,
  Layers,
  Clapperboard,
  MessageSquare,
  Navigation,
} from "lucide-react";

type MenuItem = {
  label: string;
  href?: string;
  icon: React.ReactNode;
  children?: { label: string; href: string }[];
};

const menuItems: MenuItem[] = [
  {
    label: "Robot QA",
    href: "/quality",
    icon: <ShieldCheck size={18} />,
  },
  {
    label: "Robot Persona",
    href: "/persona",
    icon: <Bot size={18} />,
  },
  {
    label: "Saludos",
    href: "/welcome",
    icon: <MessageSquare size={18} />,
  },
  {
    label: "Modulos del Robot",
    href: "/animations",
    icon: <Clapperboard size={18} />,
  },
  {
    label: "Knowledge Q&A",
    icon: <MessageSquareText size={18} />,
    children: [
      { label: "Knowledge Documents", href: "/knowledge/documents" },
      { label: "Q&A Database", href: "/knowledge/database" },
      { label: "Custom Lexicon", href: "/knowledge/lexicon" },
      { label: "URL & Third-Party APK", href: "/knowledge/url-apk" },
    ],
  },
  {
    label: "Tour Guide",
    href: "/tour-guide",
    icon: <Map size={18} />,
  },
  {
    label: "Robot Maps",
    href: "/robot-maps",
    icon: <Layers size={18} />,
  },
  {
    label: "Skill Center",
    href: "/skills",
    icon: <Sparkles size={18} />,
  },
  {
    label: "Skill Management",
    href: "/skill-management",
    icon: <Wrench size={18} />,
  },
  {
    label: "Schedule Management",
    href: "/schedule",
    icon: <CalendarClock size={18} />,
  },
  {
    label: "Home Settings",
    href: "/home-settings",
    icon: <LayoutDashboard size={18} />,
  },
  {
    label: "Retail Mode",
    href: "/retail",
    icon: <ShoppingCart size={18} />,
  },
  {
    label: "Exhibits Menu",
    href: "/exhibits",
    icon: <Image size={18} />,
  },
  {
    label: "IoT Center",
    href: "/iot",
    icon: <Wifi size={18} />,
  },
  {
    label: "Voice Report",
    href: "/voice-report",
    icon: <Mic size={18} />,
  },
  {
    label: "Agent App Dev",
    href: "/agent-dev",
    icon: <Code size={18} />,
  },
  {
    label: "Settings",
    icon: <Settings size={18} />,
    children: [
      { label: "Corporate Info", href: "/settings/corporate" },
      { label: "Access Management", href: "/settings/access" },
    ],
  },
  {
    label: "User Management",
    href: "/users",
    icon: <Users size={18} />,
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    Settings: true,
    "Knowledge Q&A": true,
  });

  const toggleExpand = (label: string) => {
    setExpanded((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const isActive = (href?: string) => href && pathname === href;

  return (
    <aside className="w-64 glass-panel h-screen overflow-hidden flex flex-col border-r border-white/30 dark:border-slate-700/40 z-50">
      {/* Logo Header */}
      <div className="px-6 py-6 border-b border-black/5 dark:border-white/5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center shadow-lg shadow-pink-500/20">
            <Bot size={20} className="text-white" />
          </div>
          <h1 className="font-heading font-bold text-slate-900 dark:text-white text-lg tracking-tight">
            Ikal Robotics
          </h1>
        </div>
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 ml-12">
          Control Center
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 text-sm">
        {menuItems.map((item) => {
          if (item.children) {
            const isOpen = expanded[item.label];
            const childActive = item.children.some((c) => pathname === c.href);
            return (
              <div key={item.label}>
                <button
                  onClick={() => toggleExpand(item.label)}
                  className={`w-full flex items-center gap-2.5 px-5 py-2.5 transition-all duration-200 ${
                    childActive
                      ? "text-[#e91e63] dark:text-pink-400 font-semibold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="flex-1 text-left font-heading font-semibold text-[13px]">
                    {item.label}
                  </span>
                  {isOpen ? (
                    <ChevronDown size={14} className="opacity-50" />
                  ) : (
                    <ChevronRight size={14} className="opacity-50" />
                  )}
                </button>
                {isOpen && (
                  <div className="ml-7 border-l border-pink-200/40 dark:border-slate-700">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`flex items-center gap-2 px-4 py-2 text-xs transition-all duration-200 ${
                          pathname === child.href
                            ? "text-[#e91e63] dark:text-pink-400 font-semibold bg-pink-50/50 dark:bg-pink-900/20"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          pathname === child.href ? "bg-[#e91e63] dark:bg-pink-400" : "bg-slate-300 dark:bg-slate-600"
                        }`} />
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href!}
              className={`flex items-center gap-2.5 px-5 py-2.5 transition-all duration-200 relative ${
                isActive(item.href)
                  ? "text-[#e91e63] dark:text-pink-400 font-semibold bg-pink-50/60 dark:bg-pink-900/20 border-l-[3px] border-l-[#e91e63] dark:border-l-pink-400"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-white/5 border-l-[3px] border-l-transparent"
              }`}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              <span className="font-heading font-semibold text-[13px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
