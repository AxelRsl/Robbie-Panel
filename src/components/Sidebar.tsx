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
} from "lucide-react";

type MenuItem = {
  label: string;
  href?: string;
  icon: React.ReactNode;
  children?: { label: string; href: string }[];
};

const menuItems: MenuItem[] = [
  {
    label: "Robot Quality Assurance",
    href: "/quality",
    icon: <ShieldCheck size={18} />,
  },
  {
    label: "Robot Persona",
    href: "/persona",
    icon: <Bot size={18} />,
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
    label: "Exhibits Menu Mode",
    href: "/exhibits",
    icon: <Image size={18} />,
  },
  {
    label: "Device IoT Center",
    href: "/iot",
    icon: <Wifi size={18} />,
  },
  {
    label: "Voice Report",
    href: "/voice-report",
    icon: <Mic size={18} />,
  },
  {
    label: "Agent App Development",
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
    <aside className="w-56 bg-gradient-to-b from-[#FDE7F7] via-[#F9D4F4] to-[#F3BFEF] dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 text-[#4C1F54] dark:text-slate-200 flex flex-col h-screen overflow-hidden border-r border-white/60 dark:border-slate-700 shadow-xl">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/60 dark:border-slate-700">
        <h1 className="text-lg font-semibold tracking-wide">Ikal Robotics</h1>
        <p className="text-xs text-[#5E2751]/70 dark:text-slate-400">Robot Platform</p>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto py-2 text-sm">
        {menuItems.map((item) => {
          if (item.children) {
            const isOpen = expanded[item.label];
            const childActive = item.children.some((c) => pathname === c.href);
            return (
              <div key={item.label}>
                <button
                  onClick={() => toggleExpand(item.label)}
                  className={`w-full flex items-center gap-2 px-4 py-2.5 rounded-lg transition-colors ${
                    childActive
                      ? "bg-white/80 dark:bg-pink-600/20 text-[#C3197F] dark:text-pink-300 shadow-inner dark:shadow-none"
                      : "text-[#5E2751]/80 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {item.icon}
                  <span className="flex-1 text-left">{item.label}</span>
                  {isOpen ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronRight size={14} />
                  )}
                </button>
                {isOpen && (
                  <div className="ml-6">
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={`flex items-center gap-2 px-4 py-2 text-xs rounded-lg transition-colors ${
                          pathname === child.href
                            ? "bg-white dark:bg-pink-600/20 text-[#C3197F] dark:text-pink-300 font-semibold shadow-inner dark:shadow-none"
                            : "text-[#5E2751]/70 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-white/10"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E11D74] dark:bg-pink-400" />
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
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg transition-colors relative ${
                isActive(item.href)
                  ? "bg-white dark:bg-pink-600/20 text-[#C3197F] dark:text-pink-300 font-semibold shadow-inner dark:shadow-none before:absolute before:left-1 before:top-1 before:bottom-1 before:w-[3px] before:bg-[#E11D74] dark:before:bg-pink-400 before:rounded-full"
                  : "text-[#5E2751]/80 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
