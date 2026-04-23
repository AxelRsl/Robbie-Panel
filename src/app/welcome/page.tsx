"use client";

import { useState, useEffect, useRef } from "react";
import {
  Users,
  Save,
  Plus,
  Trash2,
  Wifi,
  WifiOff,
  AlertCircle,
  RefreshCw,
  MessageSquare,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { getModuleConfigs, updateModuleConfig, ModuleConfig } from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

type WelcomeEntry = {
  text: string;
};

type WelcomeConfig = {
  title?: string;
  welcome_content?: WelcomeEntry[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
};

type LoadedConfig = {
  configId: string;
  data: WelcomeConfig;
  dirty: boolean;
};

export default function WelcomePage() {
  const [configs, setConfigs] = useState<LoadedConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [expandedConfig, setExpandedConfig] = useState<string | null>(null);
  const hasData = useRef(false);

  useEffect(() => {
    loadWelcome();
  }, []);

  const loadWelcome = async () => {
    if (!hasData.current) setLoading(true);
    setError(null);
    try {
      const res = await getModuleConfigs("module_welcome");
      setConnected(true);
      if (res.configs && res.configs.length > 0) {
        const loaded: LoadedConfig[] = res.configs.map((c: ModuleConfig) => ({
          configId: c.configId,
          data: c.data as WelcomeConfig,
          dirty: false,
        }));
        setConfigs(loaded);
        setCached("welcome_configs", loaded);
        hasData.current = true;
        if (!expandedConfig && loaded.length > 0) {
          setExpandedConfig(loaded[0].configId);
        }
      }
    } catch (err) {
      if (!hasData.current) {
        setConnected(false);
        setError(err instanceof Error ? err.message : "Error al conectar con el robot");
      }
    } finally {
      setLoading(false);
    }
  };

  const updateConfigData = (configId: string, updater: (data: WelcomeConfig) => WelcomeConfig) => {
    setConfigs((prev) =>
      prev.map((c) =>
        c.configId === configId ? { ...c, data: updater(c.data), dirty: true } : c
      )
    );
    setSaved(null);
  };

  const addGreeting = (configId: string) => {
    updateConfigData(configId, (data) => ({
      ...data,
      welcome_content: [...(data.welcome_content || []), { text: "" }],
    }));
  };

  const removeGreeting = (configId: string, index: number) => {
    updateConfigData(configId, (data) => ({
      ...data,
      welcome_content: (data.welcome_content || []).filter((_, i) => i !== index),
    }));
  };

  const updateGreeting = (configId: string, index: number, text: string) => {
    updateConfigData(configId, (data) => ({
      ...data,
      welcome_content: (data.welcome_content || []).map((w, i) =>
        i === index ? { ...w, text } : w
      ),
    }));
  };

  const handleSave = async (configId: string) => {
    const cfg = configs.find((c) => c.configId === configId);
    if (!cfg) return;
    setSaving(configId);
    setError(null);
    try {
      await updateModuleConfig("module_welcome", configId, cfg.data);
      setConfigs((prev) =>
        prev.map((c) => (c.configId === configId ? { ...c, dirty: false } : c))
      );
      setSaved(configId);
      setTimeout(() => setSaved(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <Users size={48} className="mx-auto text-pink-600 animate-pulse mb-4" />
        <p className="text-gray-500">Cargando saludos del robot...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">
            Saludos de Bienvenida
          </h1>
          <span
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
              connected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? "Conectado" : "Desconectado"}
          </span>
        </div>
        <button
          onClick={loadWelcome}
          className="flex items-center gap-1.5 px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md text-sm transition-colors"
        >
          <RefreshCw size={14} /> Recargar
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5" size={20} />
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {configs.length === 0 ? (
        <div className="glass-panel rounded-xl p-12 text-center">
          <MessageSquare size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No se encontraron configuraciones de bienvenida en el robot.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {configs.map((cfg) => {
            const isExpanded = expandedConfig === cfg.configId;
            const greetings = cfg.data.welcome_content || [];

            return (
              <div key={cfg.configId} className="glass-panel rounded-xl overflow-hidden">
                {/* Config header */}
                <button
                  onClick={() => setExpandedConfig(isExpanded ? null : cfg.configId)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <MessageSquare size={18} className="text-pink-600 dark:text-pink-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {cfg.data.title || cfg.configId}
                    </p>
                    <p className="text-xs text-slate-400">
                      {greetings.length} saludo{greetings.length !== 1 ? "s" : ""}{" "}
                      {cfg.dirty && <span className="text-amber-500">(sin guardar)</span>}
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{cfg.configId.slice(0, 8)}</span>
                  {isExpanded ? (
                    <ChevronDown size={16} className="text-slate-400" />
                  ) : (
                    <ChevronRight size={16} className="text-slate-400" />
                  )}
                </button>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-700 px-4 pb-4 pt-3 space-y-3">
                    {/* Title */}
                    <div>
                      <label className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1 block">
                        Titulo
                      </label>
                      <input
                        className="input-field"
                        value={cfg.data.title || ""}
                        onChange={(e) =>
                          updateConfigData(cfg.configId, (d) => ({ ...d, title: e.target.value }))
                        }
                        placeholder="Ej: Bienvenida general"
                      />
                    </div>

                    {/* Greetings list */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                          Mensajes de bienvenida
                        </label>
                        <button
                          onClick={() => addGreeting(cfg.configId)}
                          className="flex items-center gap-1 text-xs text-pink-600 hover:text-pink-700"
                        >
                          <Plus size={12} /> Agregar
                        </button>
                      </div>

                      {greetings.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">
                          Sin mensajes. Haz clic en &quot;Agregar&quot; para crear uno.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {greetings.map((w, i) => (
                            <div key={i} className="flex items-start gap-2">
                              <span className="text-xs text-slate-400 mt-2.5 w-5 text-right flex-shrink-0">
                                {i + 1}.
                              </span>
                              <textarea
                                className="input-field flex-1 text-sm"
                                rows={2}
                                value={w.text}
                                onChange={(e) => updateGreeting(cfg.configId, i, e.target.value)}
                                placeholder="Texto de bienvenida..."
                              />
                              <button
                                onClick={() => removeGreeting(cfg.configId, i)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded mt-1 flex-shrink-0"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Save button */}
                    <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
                      <button
                        onClick={() => handleSave(cfg.configId)}
                        disabled={!cfg.dirty || saving === cfg.configId}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm transition-colors ${
                          saved === cfg.configId
                            ? "bg-green-600 text-white"
                            : "bg-pink-600 text-white hover:bg-pink-700"
                        } disabled:opacity-50`}
                      >
                        <Save size={14} />
                        {saving === cfg.configId
                          ? "Guardando..."
                          : saved === cfg.configId
                          ? "Guardado!"
                          : "Guardar en Robot"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
