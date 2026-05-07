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
  Video,
  Loader2,
  Play,
  Square,
  SlidersHorizontal,
} from "lucide-react";
import {
  getModuleList,
  getModuleConfigs,
  updateModuleConfig,
  getAvatarFaceStatus,
  getAvatarFacePresets,
  enableAvatarFaceData,
  disableAvatarFaceData,
  playAvatarFaceAnimation,
  stopAvatarFaceAnimation,
  startFaceDataRecording,
  stopFaceDataRecording,
  ModuleInfo,
  ModuleConfig,
  AvatarFaceStatus,
  AvatarFacePreset,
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

export default function AnimationsPage() {
  const [modules, setModules] = useState<ModuleInfo[]>(
    () => getCached<ModuleInfo[]>("moduledata_list") || []
  );
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [moduleConfigs, setModuleConfigs] = useState<Record<string, ModuleConfig[]>>({});
  const [loadingModule, setLoadingModule] = useState<string | null>(null);
  const [editingConfig, setEditingConfig] = useState<{ module: string; configId: string; json: string } | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState<AvatarFaceStatus | null>(null);
  const [avatarPresets, setAvatarPresets] = useState<AvatarFacePreset[]>([]);
  const [avatarBusy, setAvatarBusy] = useState<string | null>(null);
  const [avatarMessage, setAvatarMessage] = useState<string | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState("happy");
  const [selectedAnimationName, setSelectedAnimationName] = useState("greeting_loop");
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [selectedDuration, setSelectedDuration] = useState(1200);
  const [selectedLoop, setSelectedLoop] = useState(false);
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
      const [data, avatar] = await Promise.all([
        getModuleList(),
        getAvatarFaceStatus().catch(() => null),
      ]);
      const presets = await getAvatarFacePresets().catch(() => null);
      setModules(data.modules);
      setAvatarStatus(avatar);
      setAvatarPresets(presets?.presets || []);
      setCached("moduledata_list", data.modules);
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

  const runAvatarAction = async (action: "enable" | "disable" | "record-start" | "record-stop") => {
    setAvatarBusy(action);
    setAvatarMessage(null);
    try {
      const result =
        action === "enable"
          ? await enableAvatarFaceData()
          : action === "disable"
            ? await disableAvatarFaceData()
            : action === "record-start"
              ? await startFaceDataRecording()
              : await stopFaceDataRecording();

      setAvatarMessage(`${result.action} ejecutado.`);
      const refreshedStatus = await getAvatarFaceStatus().catch(() => null);
      setAvatarStatus(refreshedStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ejecutar la accion de avatar");
    } finally {
      setAvatarBusy(null);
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

  const runCustomAnimation = async () => {
    setAvatarBusy("custom-play");
    setAvatarMessage(null);
    try {
      const result = await playAvatarFaceAnimation({
        type: "animation",
        animationName: selectedAnimationName,
        speed: selectedSpeed,
        loop: selectedLoop,
      });
      setAvatarMessage(`Animación ${result.animationName || selectedAnimationName} ejecutada.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo ejecutar la animacion");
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
  const sortedModules = [...modules].sort((a, b) => {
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
      </div>



          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] mb-6">
            <div className="glass-panel rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-pink-600 dark:text-pink-400" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Presets Procedurales
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Lanza expresiones rápidas desde el motor de HeadService y verifica la respuesta del avatar.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {(avatarPresets.length > 0 ? avatarPresets : (avatarStatus?.supportedEmotions || []).map((emotion) => ({
                  id: emotion,
                  emotion,
                  description: `Expresion ${emotion}`,
                }))).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => runProceduralPreset(preset.emotion)}
                    disabled={!!avatarBusy || !connected}
                    className="group rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/50 p-3 text-left hover:border-pink-300 dark:hover:border-pink-500 hover:shadow-lg transition-all disabled:opacity-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 capitalize">
                        {preset.emotion}
                      </span>
                      <Play size={14} className="text-pink-500 opacity-70 group-hover:opacity-100" />
                    </div>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <SlidersHorizontal size={18} className="text-pink-600 dark:text-pink-400" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Control Manual
                </h3>
              </div>
              <div className="space-y-3">
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Expresion
                  <input
                    value={selectedEmotion}
                    onChange={(e) => setSelectedEmotion(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100"
                    placeholder="happy"
                  />
                </label>
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  Animacion
                  <input
                    value={selectedAnimationName}
                    onChange={(e) => setSelectedAnimationName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100"
                    placeholder="greeting_loop"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs text-slate-500 dark:text-slate-400">
                    Velocidad
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={selectedSpeed}
                      onChange={(e) => setSelectedSpeed(Number(e.target.value) || 1)}
                      className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100"
                    />
                  </label>
                  <label className="block text-xs text-slate-500 dark:text-slate-400">
                    Duracion ms
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={selectedDuration}
                      onChange={(e) => setSelectedDuration(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={selectedLoop}
                    onChange={(e) => setSelectedLoop(e.target.checked)}
                    className="rounded border-slate-300 text-pink-600 focus:ring-pink-500"
                  />
                  Repetir animacion
                </label>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => runProceduralPreset(selectedEmotion)}
                    disabled={!!avatarBusy || !connected}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-blue-600 text-white text-xs hover:bg-blue-700 disabled:opacity-50"
                  >
                    {avatarBusy?.startsWith("preset-") && avatarBusy.endsWith(selectedEmotion) ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    Expresion
                  </button>
                  <button
                    onClick={runCustomAnimation}
                    disabled={!!avatarBusy || !connected}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-pink-600 text-white text-xs hover:bg-pink-700 disabled:opacity-50"
                  >
                    {avatarBusy === "custom-play" ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    Ejecutar
                  </button>
                  <button
                    onClick={runStopAnimation}
                    disabled={!!avatarBusy || !connected}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-700 text-white text-xs hover:bg-slate-800 disabled:opacity-50"
                  >
                    {avatarBusy === "stop" ? <Loader2 size={14} className="animate-spin" /> : <Square size={14} />}
                    Detener
                  </button>
                </div>
              </div>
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
