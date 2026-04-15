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
    <aside className="w-56 bg-[#2962ff] text-white flex flex-col h-screen overflow-hidden">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-white/20">
        <h1 className="text-lg font-bold tracking-wide">LIDDAI</h1>
        <p className="text-xs text-white/70">Robot Platform</p>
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
                  className={`w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/10 transition-colors ${
                    childActive ? "bg-white/15" : ""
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
                        className={`flex items-center gap-2 px-4 py-2 text-xs hover:bg-white/10 transition-colors ${
                          pathname === child.href
                            ? "bg-white/20 font-semibold"
                            : "text-white/80"
                        }`}
                      >
                        <span className="w-1 h-1 rounded-full bg-white/60" />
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
              className={`flex items-center gap-2 px-4 py-2.5 hover:bg-white/10 transition-colors ${
                isActive(item.href) ? "bg-white/20 font-semibold" : ""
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
