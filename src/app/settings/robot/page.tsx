"use client";

import { useState, useEffect } from "react";
import { Bot, Wifi, WifiOff, RefreshCw, Check, AlertCircle } from "lucide-react";
import { getRobotApiUrl, setRobotApiUrl } from "@/lib/robotApi";
import { setConnectionState } from "@/lib/useRobotApi";

export default function RobotSettingsPage() {
  const [robotUrl, setRobotUrl] = useState("");
  const [status, setStatus] = useState<"checking" | "connected" | "disconnected">("checking");
  const [robotInfo, setRobotInfo] = useState<{ server: string; version: string; productCount: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setRobotUrl(getRobotApiUrl());
    checkConnection();
  }, []);

  const quickHealthCheck = async (url: string) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`${url}/api/health`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const data = await res.json();
      return data;
    } finally {
      clearTimeout(timeout);
    }
  };

  const checkConnection = async () => {
    setStatus("checking");
    try {
      const url = getRobotApiUrl();
      const health = await quickHealthCheck(url);
      if (health.status === "ok") {
        const info = {
          server: health.server,
          version: health.version,
          productCount: health.productCount,
        };
        setStatus("connected");
        setRobotInfo(info);
        setConnectionState(true, info);
      } else {
        setStatus("disconnected");
        setRobotInfo(null);
        setConnectionState(false, null);
      }
    } catch (err) {
      console.warn("Health check failed:", err);
      setStatus("disconnected");
      setRobotInfo(null);
      setConnectionState(false, null);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    
    // Normalize URL - add port if missing
    let normalizedUrl = robotUrl.trim();
    if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
      normalizedUrl = "http://" + normalizedUrl;
    }
    
    // Add default port 8080 if no port specified
    try {
      const urlObj = new URL(normalizedUrl);
      if (!urlObj.port) {
        urlObj.port = "8080";
      }
      normalizedUrl = urlObj.origin;
    } catch {
      setMessage("URL inválida. Usa el formato http://ip:puerto");
      setSaving(false);
      return;
    }

    setRobotUrl(normalizedUrl);
    setRobotApiUrl(normalizedUrl);
    
    // Test connection with new URL
    try {
      const health = await quickHealthCheck(normalizedUrl);
      if (health.status === "ok") {
        const info = {
          server: health.server,
          version: health.version,
          productCount: health.productCount,
        };
        setStatus("connected");
        setRobotInfo(info);
        setConnectionState(true, info);
        setMessage("Conexión exitosa!");
      } else {
        setStatus("disconnected");
        setConnectionState(false, null);
        setMessage("No se pudo conectar al robot");
      }
    } catch {
      setStatus("disconnected");
      setConnectionState(false, null);
      setMessage("No se pudo conectar al robot. Verifica la IP y que el robot esté encendido.");
    }
    
    setSaving(false);
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Bot className="text-[#e91e63]" size={24} />
        <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">Configuración del Robot</h1>
      </div>

      {/* Connection Status Card */}
      <div className="glass-panel rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-heading font-semibold text-slate-700 dark:text-slate-200">Estado de Conexión</h2>
          <button
            onClick={checkConnection}
            disabled={status === "checking"}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#e91e63] hover:bg-pink-50/60 dark:hover:bg-pink-900/20 rounded-md transition-colors"
          >
            <RefreshCw size={14} className={status === "checking" ? "animate-spin" : ""} />
            Verificar
          </button>
        </div>

        <div className={`flex items-center gap-3 p-4 rounded-lg ${
          status === "connected" 
            ? "bg-green-50 border border-green-200" 
            : status === "disconnected"
            ? "bg-red-50 border border-red-200"
            : "bg-gray-50 border border-gray-200"
        }`}>
          {status === "connected" ? (
            <Wifi className="text-green-600" size={24} />
          ) : status === "disconnected" ? (
            <WifiOff className="text-red-600" size={24} />
          ) : (
            <RefreshCw className="text-gray-400 animate-spin" size={24} />
          )}
          <div>
            <p className={`font-medium ${
              status === "connected" ? "text-green-700" : 
              status === "disconnected" ? "text-red-700" : "text-gray-600"
            }`}>
              {status === "connected" ? "Conectado" : 
               status === "disconnected" ? "Desconectado" : "Verificando..."}
            </p>
            {robotInfo && (
              <p className="text-sm text-green-600">
                {robotInfo.server} v{robotInfo.version} • {robotInfo.productCount} productos
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Robot URL Configuration */}
      <div className="glass-panel rounded-xl p-6">
        <h2 className="text-lg font-heading font-semibold text-slate-700 dark:text-slate-200 mb-4">URL del Robot</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">
              Dirección del servidor API del robot
            </label>
            <input
              type="text"
              value={robotUrl}
              onChange={(e) => setRobotUrl(e.target.value)}
              placeholder="http://192.168.1.100:8080"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Ejemplo: http://192.168.1.100:8080 (la IP del robot en tu red local)
            </p>
          </div>

          {message && (
            <div className={`flex items-center gap-2 p-3 rounded-lg ${
              message.includes("exitosa") 
                ? "bg-green-50 text-green-700" 
                : "bg-red-50 text-red-700"
            }`}>
              {message.includes("exitosa") ? (
                <Check size={16} />
              ) : (
                <AlertCircle size={16} />
              )}
              <span className="text-sm">{message}</span>
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-2.5 bg-[#e91e63] text-white rounded-md text-sm font-medium hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? "Guardando..." : "Guardar y Conectar"}
          </button>
        </div>
      </div>

      {/* Help Section */}
      <div className="mt-6 glass-panel rounded-xl p-4 border-l-4 border-l-[#e91e63]">
        <h3 className="text-sm font-medium text-blue-800 mb-2">¿Cómo encontrar la IP del robot?</h3>
        <ol className="text-xs text-blue-700 space-y-1 list-decimal list-inside">
          <li>Asegúrate de que el robot esté conectado a la misma red WiFi que tu computadora</li>
          <li>En el robot, ve a Configuración → Red → WiFi para ver la IP asignada</li>
          <li>O revisa los logs del robot: <code className="bg-blue-100 px-1 rounded">adb logcat | grep RobbieApiService</code></li>
          <li>El puerto por defecto es 8080</li>
        </ol>
      </div>
    </div>
  );
}
