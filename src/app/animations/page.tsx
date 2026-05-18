"use client";

import { useState, useEffect, useRef } from "react";
import {
  Clapperboard,
  Wifi,
  WifiOff,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Bot,
  Map,
  MessageSquare,
  Users,
  Home,
  ShoppingBag,
  Sparkles,
  RefreshCw,
  Loader2,
  Square,
} from "lucide-react";
import {
  getModuleList,
  getModuleConfigs,
  updateModuleConfig,
  playAvatarFaceAnimation,
  stopAvatarFaceAnimation,
  ModuleInfo,
  ModuleConfig,
} from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";
import { RobotFacePreview, RobotEmotion } from "@/components/RobotFacePreview";

const MODULE_META: Record<string, { label: string; desc: string; icon: string }> = {
  module_robot_character_profile: { label: "Personalidad", desc: "Perfil del robot (nombre, rol, empresa)", icon: "bot" },
  module_robot_character_profile_d: { label: "Personalidad (default)", desc: "Perfil default del robot", icon: "bot" },
  module_welcome: { label: "Bienvenida", desc: "Saludos por tipo de visitante", icon: "users" },
  module_exhibit_robot_project: { label: "Exhibicion", desc: "Proyectos de exhibicion con features y animaciones", icon: "sparkles" },
  module_showself_robot_project: { label: "Pantalla Home", desc: "Configuracion de pantalla de inicio", icon: "home" },
  module_showself_corp_product: { label: "Escenas", desc: "Escenas de producto con funciones interactivas", icon: "shopping" },
  module_guide: { label: "Tour Guide", desc: "Rutas de tour con TTS y navegacion", icon: "map" },
  module_3c_retail_robot_project: { label: "Retail 3C", desc: "Proyecto retail con catalogo de productos", icon: "shopping" },
  module_skill_home: { label: "Skill Home", desc: "Pantalla de habilidades por idioma", icon: "home" },
  module_remote_greet: { label: "Saludo Remoto", desc: "Configuracion de saludo remoto", icon: "message" },
  module_cafe_menu: { label: "Menu Cafe", desc: "Configuracion de menu de cafe", icon: "shopping" },
};

function getModuleIcon(iconKey: string) {
  switch (iconKey) {
    case "bot": return <Bot size={18} />;
    case "users": return <Users size={18} />;
    case "sparkles": return <Sparkles size={18} />;
    case "home": return <Home size={18} />;
    case "shopping": return <ShoppingBag size={18} />;
    case "map": return <Map size={18} />;
    case "message": return <MessageSquare size={18} />;
    default: return <Clapperboard size={18} />;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function renderConfigSummary(moduleName: string, data: any) {
  if (!data || typeof data !== "object") return null;

  // Personalidad
  if (moduleName.includes("character_profile")) {
    return (
      <div className="space-y-1">
        {data.nickname && <p className="text-sm"><span className="font-medium">Nombre:</span> {data.nickname}</p>}
        {data.role && <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{data.role}</p>}
        {data.company_profile && <p className="text-xs text-slate-400 line-clamp-2">{data.company_profile}</p>}
        {data.language_style && <p className="text-xs text-pink-500">Estilo: {data.language_style}</p>}
      </div>
    );
  }

  // Exhibicion
  if (moduleName.includes("exhibit")) {
    const info = data.project_info;
    const features = data.more_feature_config?.feature_list;
    return (
      <div className="space-y-2">
        {info && <p className="text-sm font-medium">{info.project_name} - {info.role_name}</p>}
        {info?.character_info && <p className="text-xs text-slate-400 line-clamp-2">{info.character_info}</p>}
        {features && features.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {features.map((f: { id: string; feature_name: string; feature_description: string }) => (
              <span key={f.id} className="px-2 py-0.5 bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400 rounded text-xs">
                {f.feature_name}: {f.feature_description}
              </span>
            ))}
          </div>
        )}
        {data.product_list?.length > 0 && (
          <p className="text-xs text-slate-400">{data.product_list.length} productos vinculados</p>
        )}
      </div>
    );
  }

  // Showself scenes
  if (moduleName.includes("showself_corp")) {
    const bd = data.base_info;
    const contentData = data.content_data;
    return (
      <div className="space-y-2">
        {bd && <p className="text-sm font-medium">{bd.name}</p>}
        {contentData?.map((section: { title: string; type: string; func_list?: { name: string; action: string }[] }, i: number) => (
          <div key={i}>
            <p className="text-xs text-slate-500">{section.title} ({section.type})</p>
            {section.func_list && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {section.func_list.map((fn: { name: string; action: string }, j: number) => (
                  <span key={j} className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded text-xs">
                    {fn.name} → {fn.action}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Welcome
  if (moduleName.includes("welcome")) {
    return (
      <div className="space-y-1">
        {data.title && <p className="text-sm font-medium">{data.title}</p>}
        {data.welcome_content?.map((w: { text: string }, i: number) => (
          <p key={i} className="text-xs text-slate-400">&quot;{w.text}&quot;</p>
        ))}
      </div>
    );
  }

  // Guide
  if (moduleName.includes("guide")) {
    const tc = data.tour_config;
    const intro = tc?.start_point?.line_intro;
    const points = tc?.start_point?.map_explanation?.point_list;
    return (
      <div className="space-y-1">
        {intro && <p className="text-sm font-medium">{intro.name}</p>}
        {intro?.content && <p className="text-xs text-slate-400">{intro.content}</p>}
        {points && <p className="text-xs text-slate-500">Puntos: {points.join(" → ")}</p>}
      </div>
    );
  }

  // Retail 3C
  if (moduleName.includes("3c_retail")) {
    return (
      <div className="space-y-1">
        {data.productInfos?.length > 0 && (
          <p className="text-sm">{data.productInfos.length} productos en catalogo cloud</p>
        )}
      </div>
    );
  }

  // Skill home
  if (moduleName.includes("skill_home")) {
    return null;
  }

  // Generic: show raw JSON keys
  return (
    <p className="text-xs text-slate-400">Keys: {Object.keys(data).join(", ")}</p>
  );
}

function normalizeModuleList(value: unknown): ModuleInfo[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Partial<ModuleInfo> & { name: string } => !!item && typeof item === "object" && typeof (item as ModuleInfo).name === "string")
    .map((item) => ({
      name: item.name,
      configCount: typeof item.configCount === "number" ? item.configCount : Array.isArray(item.configIds) ? item.configIds.length : 0,
      configIds: Array.isArray(item.configIds)
        ? item.configIds.filter((configId): configId is string => typeof configId === "string")
        : [],
    }));
}

export default function AnimationsPage() {
  const [modules, setModules] = useState<ModuleInfo[]>(() => normalizeModuleList(getCached<unknown>("moduledata_list")));
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [moduleConfigs, setModuleConfigs] = useState<Record<string, ModuleConfig[]>>({});
  const [loadingModule, setLoadingModule] = useState<string | null>(null);
  const [editingConfig, setEditingConfig] = useState<{ module: string; configId: string; json: string } | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState("idle");
  const [selectedDuration, setSelectedDuration] = useState(3000);
  const [previewSpeaking, setPreviewSpeaking] = useState(false);
  const [previewTracking, setPreviewTracking] = useState(true);
  const [previewEnergy, setPreviewEnergy] = useState(0.74);
  const hasData = useRef(!!getCached("moduledata_list"));

  useEffect(() => {
    loadModules();
  }, []);

  const loadModules = async () => {
    if (!hasData.current) setLoading(true);
    setError(null);
    try {
      const data = await getModuleList();
      const normalizedModules = normalizeModuleList(data?.modules);
      setModules(normalizedModules);
      setCached("moduledata_list", normalizedModules);
      setConnected(true);
      hasData.current = true;
    } catch (err) {
      if (!hasData.current) {
        setConnected(false);
        setError(err instanceof Error ? err.message : "Error connecting to robot");
      }
    } finally {
      setLoading(false);
    }
  };

  const runProceduralPreset = async (emotion: string) => {
    setAvatarBusy(`preset-${emotion}`);
    setAvatarMessage(null);
    try {
      const result = await playAvatarFaceAnimation({
        type: "expression",
        emotion,
        durationMs: selectedDuration,
      });
      setAvatarMessage(`Animación ${result.emotion || emotion} ejecutada.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ejecutar la animacion procedural");
    } finally {
      setAvatarBusy(null);
    }
  };

  const runStopAnimation = async () => {
    setAvatarBusy("stop");
    setAvatarMessage(null);
    try {
      const result = await stopAvatarFaceAnimation();
      setAvatarMessage(result.message || "Animación detenida.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo detener la animacion");
    } finally {
      setAvatarBusy(null);
    }
  };

  const toggleModule = async (moduleName: string) => {
    if (expandedModule === moduleName) {
      setExpandedModule(null);
      return;
    }
    setExpandedModule(moduleName);

    if (!moduleConfigs[moduleName]) {
      setLoadingModule(moduleName);
      try {
        const data = await getModuleConfigs(moduleName);
        setModuleConfigs((prev) => ({ ...prev, [moduleName]: data.configs }));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load module");
      } finally {
        setLoadingModule(null);
      }
    }
  };

  const startEditing = (moduleName: string, cfg: ModuleConfig) => {
    setEditingConfig({
      module: moduleName,
      configId: cfg.configId,
      json: JSON.stringify(cfg.data, null, 2),
    });
  };

  const handleSaveConfig = async () => {
    if (!editingConfig) return;
    setSavingConfig(true);
    setError(null);
    try {
      const parsed = JSON.parse(editingConfig.json);
      await updateModuleConfig(editingConfig.module, editingConfig.configId, parsed);
      // Refresh module configs
      const data = await getModuleConfigs(editingConfig.module);
      setModuleConfigs((prev) => ({ ...prev, [editingConfig.module]: data.configs }));
      setEditingConfig(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingConfig(false);
    }
  };

  // Sort modules: known ones first, then alphabetical
  const sortedModules = [...normalizeModuleList(modules)].sort((a, b) => {
    const aKnown = MODULE_META[a.name] ? 0 : 1;
    const bKnown = MODULE_META[b.name] ? 0 : 1;
    if (aKnown !== bKnown) return aKnown - bKnown;
    return a.name.localeCompare(b.name);
  });

  if (loading && !hasData.current) {
    return (
      <div className="max-w-5xl mx-auto text-center py-12">
        <Clapperboard size={48} className="mx-auto text-pink-600 animate-pulse mb-4" />
        <p className="text-gray-500">Cargando datos de modulos del robot...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Clapperboard className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">
            Modulos del Robot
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
          onClick={() => { setModuleConfigs({}); loadModules(); }}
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

      <div className="mb-6">
        <RobotFacePreview
          emotion={selectedEmotion}
          energy={previewEnergy}
          speaking={previewSpeaking || selectedEmotion === "speaking"}
          tracking={previewTracking}
          onEmotionChange={(emotion: RobotEmotion) => {
            setSelectedEmotion(emotion);
            setPreviewSpeaking(emotion === "speaking");
          }}
          onSpeakingChange={setPreviewSpeaking}
          onTrackingChange={setPreviewTracking}
        />
        <div className="mt-3 glass-panel rounded-xl p-4">
          <label className="flex flex-col gap-2 text-xs text-slate-500 dark:text-slate-400">
            Energia procedural
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={previewEnergy}
              onChange={(e) => setPreviewEnergy(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>
        </div>
        <div className="mt-3 glass-panel rounded-xl p-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => runProceduralPreset(selectedEmotion)}
              disabled={!!avatarBusy || !connected}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-pink-600 text-white text-sm font-medium hover:bg-pink-700 disabled:opacity-50 transition-colors"
            >
              {avatarBusy && avatarBusy.startsWith('preset') ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Reproducir
            </button>
            <button
              onClick={runStopAnimation}
              disabled={!!avatarBusy || !connected}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-700 text-white text-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {avatarBusy === "stop" ? <Loader2 size={14} className="animate-spin" /> : <Square size={14} />}
              Detener
            </button>
            <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ml-auto">
              Duración (ms)
              <input
                type="number"
                min="500"
                step="500"
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(Number(e.target.value) || 3000)}
                className="w-24 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-sm text-slate-800 dark:text-slate-100"
              />
            </label>
          </div>
          {avatarMessage && (
            <p className="mt-2 text-xs text-green-600 dark:text-green-400">{avatarMessage}</p>
          )}
        </div>
      </div>

      {/* Module list */}
      {sortedModules.length === 0 ? (
        <div className="glass-panel rounded-xl p-12 text-center">
          <Clapperboard size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No se encontraron modulos en el robot.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedModules.map((mod) => {
            const meta = MODULE_META[mod.name];
            const isExpanded = expandedModule === mod.name;
            const configs = moduleConfigs[mod.name];
            const isLoading = loadingModule === mod.name;

            return (
              <div key={mod.name} className="glass-panel rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleModule(mod.name)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <span className="text-pink-600 dark:text-pink-400">
                    {meta ? getModuleIcon(meta.icon) : <Clapperboard size={18} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {meta?.label || mod.name.replace("module_", "").replace(/_/g, " ")}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {meta?.desc || mod.name} &middot; {mod.configCount} config{mod.configCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">{mod.configCount}</span>
                  {isExpanded ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-700 px-4 pb-4">
                    {isLoading ? (
                      <div className="py-6 text-center">
                        <RefreshCw size={20} className="mx-auto text-pink-500 animate-spin mb-2" />
                        <p className="text-xs text-slate-400">Cargando configs...</p>
                      </div>
                    ) : configs && configs.length > 0 ? (
                      <div className="space-y-3 pt-3">
                        {configs.map((cfg, idx) => (
                          <div key={idx} className="bg-slate-50 dark:bg-slate-800/60 rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs font-mono bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                                {cfg.configId}
                              </span>
                            </div>
                            {renderConfigSummary(mod.name, cfg.data)}
                            <button
                              onClick={(e) => { e.stopPropagation(); startEditing(mod.name, cfg); }}
                              className="mt-2 text-xs text-pink-600 hover:text-pink-700 hover:underline"
                            >
                              Editar JSON
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="py-4 text-xs text-slate-400 text-center">
                        Sin configuraciones en este modulo.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {/* JSON Editor Modal */}
      {editingConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="glass-panel rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h2 className="text-sm font-heading font-bold text-slate-800 dark:text-slate-100">
                  Editar Config
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  {editingConfig.module} / {editingConfig.configId}
                </p>
              </div>
              <button
                onClick={() => setEditingConfig(null)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                &times;
              </button>
            </div>
            <textarea
              className="flex-1 p-4 font-mono text-xs bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 resize-none focus:outline-none min-h-[300px]"
              value={editingConfig.json}
              onChange={(e) => setEditingConfig({ ...editingConfig, json: e.target.value })}
              spellCheck={false}
            />
            <div className="flex justify-end gap-3 p-4 border-t border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setEditingConfig(null)}
                className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveConfig}
                disabled={savingConfig}
                className="px-4 py-2 bg-pink-600 text-white text-sm rounded-md hover:bg-pink-700 disabled:opacity-50"
              >
                {savingConfig ? "Guardando..." : "Guardar en Robot"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
