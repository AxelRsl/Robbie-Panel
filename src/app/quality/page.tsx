"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Bot,
  Settings,
  ArrowRight,
  Wifi,
  WifiOff,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { useRobotConnection } from "@/lib/useRobotApi";

export default function QualityPage() {
  const { connected, checking, check: checkConnection } = useRobotConnection();
  const [robotUrl, setRobotUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = typeof window !== "undefined" ? localStorage.getItem("robotApiUrl") : null;
    setRobotUrl(url);
  }, []);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-900 dark:text-white tracking-tight mb-1">
            Robot QA Overview
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Monitor status and manage core functionalities.
          </p>
        </div>
        <button
          onClick={() => checkConnection()}
          disabled={checking}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700 rounded-lg transition-colors glass-panel"
        >
          {checking ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Refresh
        </button>
      </div>

      {/* Main Status Banner */}
      <div className="glass-panel rounded-xl p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-l-4 border-l-[#e91e63] relative overflow-hidden mb-8">
        {/* Subtle background glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-[rgba(233,30,99,0.05)] to-transparent pointer-events-none" />
        
        <div className="flex items-center gap-6 relative z-10">
          <div className="w-20 h-20 rounded-full bg-white/80 dark:bg-slate-800/80 border border-pink-200/50 dark:border-slate-600 flex items-center justify-center relative backdrop-blur-sm">
            <Bot size={36} className="text-slate-600 dark:text-slate-300" />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm border border-pink-200/30 dark:border-slate-700">
              <div className={`w-4 h-4 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-red-500 animate-pulse"}`} />
            </div>
          </div>
          <div>
            <h3 className="font-heading text-2xl font-bold text-slate-900 dark:text-white mb-2">
              R.O.B.B.I.E MODELO I
            </h3>
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border ${
              connected
                ? "bg-green-500/10 border-green-500/20"
                : "bg-red-500/10 border-red-500/20"
            }`}>
              <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`} />
              <span className={`font-semibold text-sm ${connected ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                {connected ? "Robot Conectado" : "Robot Desconectado"}
              </span>
            </div>
          </div>
        </div>

        <div className="relative z-10">
          <button
            onClick={() => checkConnection()}
            disabled={checking}
            className="px-6 py-3 bg-[#e91e63] hover:bg-pink-600 text-white font-semibold rounded-lg shadow-[0_0_15px_rgba(233,30,99,0.2)] transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
          >
            {checking ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
            Intentar Reconexión
          </button>
        </div>
      </div>

      {/* Action Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Action Card 1 */}
        <Link
          href="/settings/robot"
          className="glass-card glow-corner rounded-xl p-8 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-pink-200/30 dark:border-slate-600 flex items-center justify-center mb-6 group-hover:border-[#e91e63]/50 transition-colors backdrop-blur-sm">
            <Bot size={28} className="text-slate-400 group-hover:text-[#e91e63] transition-colors" />
          </div>
          <h4 className="font-heading text-xl font-bold text-slate-900 dark:text-white mb-3">
            Configurar Robot
          </h4>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed max-w-[80%]">
            Ajustar parámetros operativos, calibración de sensores y rutinas de inicio.
          </p>
          <div className="mt-6 flex items-center text-[#e91e63] dark:text-pink-400 font-semibold text-sm group-hover:translate-x-2 transition-transform">
            Acceder configuración <ArrowRight size={16} className="ml-1" />
          </div>
        </Link>

        {/* Action Card 2 */}
        <Link
          href="/retail"
          className="glass-card glow-corner rounded-xl p-8 group cursor-pointer"
        >
          <div className="w-14 h-14 rounded-lg bg-white/80 dark:bg-slate-800/80 border border-pink-200/30 dark:border-slate-600 flex items-center justify-center mb-6 group-hover:border-blue-400/50 transition-colors backdrop-blur-sm">
            <Settings size={28} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
          </div>
          <h4 className="font-heading text-xl font-bold text-slate-900 dark:text-white mb-3">
            Gestionar Productos
          </h4>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed max-w-[80%]">
            Administrar inventario asociado, puntos de entrega y rutas de distribución.
          </p>
          <div className="mt-6 flex items-center text-blue-500 dark:text-blue-400 font-semibold text-sm group-hover:translate-x-2 transition-transform">
            Abrir gestor <ArrowRight size={16} className="ml-1" />
          </div>
        </Link>
      </div>
    </div>
  );
}
