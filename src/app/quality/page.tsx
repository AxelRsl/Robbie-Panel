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
import { checkHealth } from "@/lib/robotApi";

export default function QualityPage() {
  const [connected, setConnected] = useState(false);
  const [checking, setChecking] = useState(true);
  const [robotUrl, setRobotUrl] = useState<string | null>(null);

  useEffect(() => {
    const url = typeof window !== "undefined" ? localStorage.getItem("robotApiUrl") : null;
    setRobotUrl(url);
    checkConnection(url);
  }, []);

  const checkConnection = async (url: string | null) => {
    setChecking(true);
    try {
      if (url) {
        const health = await checkHealth();
        setConnected(health.status === "ok");
      } else {
        setConnected(false);
      }
    } catch {
      setConnected(false);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Robot Quality Assurance</h1>
        </div>
        <button
          onClick={() => checkConnection(robotUrl)}
          disabled={checking}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          {checking ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          Refresh
        </button>
      </div>

      {/* Connection Status Card */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
              connected 
                ? "bg-green-100 dark:bg-green-900/30" 
                : "bg-red-100 dark:bg-red-900/30"
            }`}>
              {connected ? (
                <Wifi size={28} className="text-green-600 dark:text-green-400" />
              ) : (
                <WifiOff size={28} className="text-red-600 dark:text-red-400" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                {connected ? "Robot Conectado" : "Robot Desconectado"}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {robotUrl || "No configurado"}
              </p>
            </div>
          </div>
          <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
            connected 
              ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" 
              : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
          }`}>
            <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
            {connected ? "Online" : "Offline"}
          </span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-4">Acciones rápidas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link 
            href="/settings/robot"
            className="flex items-center gap-4 p-4 bg-pink-50 dark:bg-pink-900/20 hover:bg-pink-100 dark:hover:bg-pink-900/30 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 bg-pink-600 rounded-lg flex items-center justify-center">
              <Bot size={24} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-800 dark:text-slate-100">Configurar Robot</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Conectar al robot por IP local</p>
            </div>
            <ArrowRight size={20} className="text-pink-600 dark:text-pink-400 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link 
            href="/retail"
            className="flex items-center gap-4 p-4 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 rounded-lg transition-colors group"
          >
            <div className="w-12 h-12 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Settings size={24} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-800 dark:text-slate-100">Gestionar Productos</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Editar catálogo del robot</p>
            </div>
            <ArrowRight size={20} className="text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
}
