"use client";

import { useState, useEffect, useRef } from "react";
import { Bot, Save, RotateCcw, Info, ChevronDown, Wifi, WifiOff, AlertCircle } from "lucide-react";
import { getModuleConfigs, updateModuleConfig } from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

// Matches OrionBase module_robot_character_profile JSON structure
type CharacterProfile = {
  nickname: string;
  role: string;
  company_profile: string;
  extra_info: string;
  language_style: string;
  transition_script_enabled: number; // 0 or 1
  followup_enabled: number;
  agent_mode: string;
  query_clarification_enabled: number;
  task_reconfirmation_enabled: number;
};

const defaultProfile: CharacterProfile = {
  nickname: "Nova",
  role: "Un asistente de servicio al cliente amigable.",
  company_profile: "",
  extra_info: "",
  language_style: "natural,friendly",
  transition_script_enabled: 1,
  followup_enabled: 1,
  agent_mode: "turbo",
  query_clarification_enabled: 1,
  task_reconfirmation_enabled: 0,
};

const STYLE_OPTIONS = [
  { value: "formal", label: "Formal" },
  { value: "natural", label: "Natural" },
  { value: "concise", label: "Conciso" },
  { value: "friendly", label: "Amigable" },
  { value: "professional", label: "Profesional" },
  { value: "humorous", label: "Con humor" },
];

const AGENT_MODES = [
  { value: "turbo", label: "Turbo (respuestas rapidas)" },
  { value: "standard", label: "Estandar" },
];

const DEFAULT_NOVA_PROFILE_KEY = "__default_nova__";
const AUXILIARY_PERSONA_FILES = new Set([
  "voice_reports.json",
  "lexicon.json",
  "documents.json",
  "leveldb_qa.json",
]);

type LoadedProfile = {
  profileKey: string;
  configId: string;
  fileName: string;
  data: CharacterProfile;
  dirty: boolean;
  isVirtual?: boolean;
};

function buildProfileKey(configId: string, fileName?: string): string {
  return `${configId}::${fileName || "default"}`;
}

function isAuxiliaryPersonaFile(fileName?: string): boolean {
  return !!fileName && AUXILIARY_PERSONA_FILES.has(fileName.toLowerCase());
}

function createDefaultNovaProfile(configId: string): LoadedProfile {
  return {
    profileKey: DEFAULT_NOVA_PROFILE_KEY,
    configId,
    fileName: "",
    data: { ...defaultProfile },
    dirty: false,
    isVirtual: true,
  };
}

function normalizeLoadedProfiles(items: Array<Partial<LoadedProfile> & { configId?: string; fileName?: string; data?: unknown }>): LoadedProfile[] {
  const realProfiles = items
    .filter((item) => typeof item.configId === "string" && item.configId.length > 0 && !isAuxiliaryPersonaFile(item.fileName))
    .map((item) => ({
      profileKey: buildProfileKey(item.configId!, typeof item.fileName === "string" ? item.fileName : ""),
      configId: item.configId!,
      fileName: typeof item.fileName === "string" ? item.fileName : "",
      data: normalizeCharacterProfile(item.data),
      dirty: item.dirty === true,
      isVirtual: item.isVirtual === true,
    }));

  if (realProfiles.some((profile) => profile.profileKey === DEFAULT_NOVA_PROFILE_KEY)) {
    return realProfiles;
  }

  const defaultConfigId = realProfiles[0]?.configId || "";
  return [createDefaultNovaProfile(defaultConfigId), ...realProfiles];
}

function getPreferredProfileKey(profiles: LoadedProfile[], preferredKey?: string | null): string | null {
  if (preferredKey && profiles.some((profile) => profile.profileKey === preferredKey)) {
    return preferredKey;
  }

  const robbieProfile = profiles.find((profile) => !profile.isVirtual && profile.data.nickname.trim().toLowerCase() === "robbie");
  if (robbieProfile) {
    return robbieProfile.profileKey;
  }

  const firstRealProfile = profiles.find((profile) => !profile.isVirtual);
  if (firstRealProfile) {
    return firstRealProfile.profileKey;
  }

  return profiles[0]?.profileKey || null;
}

function getCachedProfiles(): LoadedProfile[] {
  return normalizeLoadedProfiles(getCached<LoadedProfile[]>("character_profiles") || []);
}

function normalizeCharacterProfile(data: unknown): CharacterProfile {
  if (!data || typeof data !== "object") {
    return { ...defaultProfile };
  }

  const profile = data as Partial<CharacterProfile>;

  return {
    nickname: typeof profile.nickname === "string" ? profile.nickname : defaultProfile.nickname,
    role: typeof profile.role === "string" ? profile.role : defaultProfile.role,
    company_profile: typeof profile.company_profile === "string" ? profile.company_profile : defaultProfile.company_profile,
    extra_info: typeof profile.extra_info === "string" ? profile.extra_info : defaultProfile.extra_info,
    language_style: typeof profile.language_style === "string" ? profile.language_style : defaultProfile.language_style,
    transition_script_enabled: profile.transition_script_enabled === 0 ? 0 : 1,
    followup_enabled: profile.followup_enabled === 0 ? 0 : 1,
    agent_mode: typeof profile.agent_mode === "string" ? profile.agent_mode : defaultProfile.agent_mode,
    query_clarification_enabled: profile.query_clarification_enabled === 0 ? 0 : 1,
    task_reconfirmation_enabled: profile.task_reconfirmation_enabled === 1 ? 1 : 0,
  };
}

export default function PersonaPage() {
  const [profiles, setProfiles] = useState<LoadedProfile[]>(
    () => getCachedProfiles()
  );
  const [activeProfileKey, setActiveProfileKey] = useState<string | null>(
    () => getPreferredProfileKey(getCachedProfiles(), getCached<string>("character_profiles_active_key"))
  );
  const [savedProfileKey, setSavedProfileKey] = useState<string | null>(null);
  const [savingProfileKey, setSavingProfileKey] = useState<string | null>(null);
  const hasData = useRef(getCachedProfiles().length > 0);
  const [loading, setLoading] = useState(!hasData.current);
  const [connected, setConnected] = useState(hasData.current);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string>("moduledata/module_robot_character_profile");
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    behavior: true,
  });

  const activeProfile = profiles.find((profile) => profile.profileKey === activeProfileKey);
  const profile = activeProfile?.data || defaultProfile;
  const realProfilesCount = profiles.filter((profile) => !profile.isVirtual).length;

  useEffect(() => {
    if (activeProfileKey) {
      setCached("character_profiles_active_key", activeProfileKey);
    }
  }, [activeProfileKey]);

  // Load from module_robot_character_profile
  useEffect(() => {
    const load = async () => {
      if (!hasData.current) setLoading(true);
      setError(null);
      try {
        const res = await getModuleConfigs("module_robot_character_profile");
        setConnected(true);
        const loadedProfiles = normalizeLoadedProfiles(Array.isArray(res.configs) ? res.configs : []);
        setProfiles(loadedProfiles);
        setCached("character_profiles", loadedProfiles);
        if (loadedProfiles.length > 0) {
          setActiveProfileKey((prev) => getPreferredProfileKey(loadedProfiles, prev || getCached<string>("character_profiles_active_key")));
        } else {
          setActiveProfileKey(null);
        }
        hasData.current = true;
      } catch (err) {
        if (!hasData.current) {
          setConnected(false);
          setError(err instanceof Error ? err.message : "Error al conectar con el robot");
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    if (!activeProfile) {
      setError("No se encontro el perfil seleccionado");
      return;
    }
    if (activeProfile.isVirtual) {
      setError("Nova default es una plantilla. Selecciona un perfil real para guardarlo en el robot.");
      return;
    }
    if (!activeProfile.configId) {
      setError("No se encontro un configId real para guardar esta personalidad");
      return;
    }
    setSavingProfileKey(activeProfile.profileKey);
    setError(null);
    try {
      await updateModuleConfig("module_robot_character_profile", activeProfile.configId, activeProfile.data);
      setProfiles((prev) => {
        const next = prev.map((profile) =>
          profile.profileKey === activeProfile.profileKey ? { ...profile, dirty: false } : profile
        );
        setCached("character_profiles", next);
        return next;
      });
      setSavedProfileKey(activeProfile.profileKey);
      setTimeout(() => setSavedProfileKey(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingProfileKey(null);
    }
  };

  const handleReset = () => {
    if (activeProfile) {
      setProfiles((prev) => {
        const next = prev.map((profile) =>
          profile.profileKey === activeProfile.profileKey
            ? { ...profile, data: { ...defaultProfile }, dirty: true }
            : profile
        );
        setCached("character_profiles", next);
        return next;
      });
      setSavedProfileKey(null);
    }
  };

  const update = <K extends keyof CharacterProfile>(key: K, value: CharacterProfile[K]) => {
    if (activeProfile) {
      setProfiles((prev) => {
        const next = prev.map((profile) =>
          profile.profileKey === activeProfile.profileKey ? { ...profile, data: { ...profile.data, [key]: value }, dirty: true } : profile
        );
        setCached("character_profiles", next);
        return next;
      });
      setSavedProfileKey(null);
    }
  };

  const getStyles = (): string[] => {
    if (!activeProfile) return [];
    return activeProfile.data.language_style.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  };

  const toggleStyle = (style: string) => {
    if (activeProfile) {
      const current = getStyles();
      const newStyles = current.includes(style)
        ? current.filter((s) => s !== style)
        : [...current, style];
      update("language_style", newStyles.join(","));
    }
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <Bot size={48} className="mx-auto text-blue-600 animate-pulse mb-4" />
        <p className="text-gray-500">Cargando personalidad del robot...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Bot className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">Robot Persona</h1>
          <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
            connected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}>
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? "Conectado" : "Desconectado"}
          </span>
          {source && (
            <span className="text-xs text-slate-400 font-mono">{source}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded-md text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button
            onClick={handleSave}
            disabled={!!savingProfileKey || !connected || !activeProfile || activeProfile.isVirtual}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm transition-colors ${
              savedProfileKey === activeProfileKey
                ? "bg-green-600 text-white"
                : "bg-pink-600 text-white hover:bg-pink-700"
            } disabled:opacity-50`}
          >
            <Save size={14} /> {savingProfileKey === activeProfileKey ? "Guardando..." : savedProfileKey === activeProfileKey ? "Guardado!" : "Guardar en Robot"}
          </button>
        </div>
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

      {profiles.length > 0 && (
        <div className="glass-panel rounded-xl mb-4 p-4">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5 block">
                Perfil de personalidad
              </label>
              <select
                className="input-field"
                value={activeProfileKey || ""}
                onChange={(e) => setActiveProfileKey(e.target.value || null)}
              >
                {profiles.map((cfg) => (
                  <option key={cfg.profileKey} value={cfg.profileKey}>
                    {cfg.isVirtual
                      ? "Nova · default"
                      : (cfg.data.nickname || "Sin nombre") + " · " + cfg.configId + (cfg.fileName ? " · " + cfg.fileName : "")}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-400 md:text-right">
              {realProfilesCount} personalidade{realProfilesCount !== 1 ? "s" : ""} real{realProfilesCount !== 1 ? "es" : ""} en module_data
            </p>
          </div>
        </div>
      )}

      {profiles.length === 0 && (
        <div className="glass-panel rounded-xl p-12 text-center mb-4">
          <Bot size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            No se encontraron perfiles en `module_robot_character_profile`.
          </p>
        </div>
      )}

      {/* Basic Information */}
      <CollapsibleSection
        title="Informacion Basica"
        expanded={expandedSections.basic}
        onToggle={() => toggleSection("basic")}
      >
        <Field
          label="Nombre del Robot (nickname)"
          hint="Nombre publico del robot, recomendado corto y memorable."
          charCount={activeProfile?.data.nickname?.length || 0}
          maxChars={30}
        >
          <input
            className="input-field"
            value={activeProfile?.data.nickname || ""}
            disabled={!activeProfile}
            onChange={(e) => update("nickname", e.target.value.slice(0, 30))}
            placeholder="Ej: ROBBIE, Nova, Luna..."
          />
        </Field>

        <Field
          label="Identidad / Rol (role)"
          hint="Descripcion de lo que hace el robot y que rol cumple. Se envia al agente como parte de la persona."
          charCount={activeProfile?.data.role?.length || 0}
          maxChars={2000}
        >
          <textarea
            className="input-field"
            rows={3}
            value={activeProfile?.data.role || ""}
            disabled={!activeProfile}
            onChange={(e) => update("role", e.target.value.slice(0, 2000))}
            placeholder="Describe el rol y proposito del robot..."
          />
        </Field>

        <Field
          label="Perfil de Empresa (company_profile)"
          hint="Informacion sobre la empresa o lugar donde opera el robot. Se usa para responder 'quienes son' o 'cuentame de ustedes'."
          charCount={activeProfile?.data.company_profile?.length || 0}
          maxChars={900}
        >
          <textarea
            className="input-field"
            rows={4}
            value={activeProfile?.data.company_profile || ""}
            disabled={!activeProfile}
            onChange={(e) => update("company_profile", e.target.value.slice(0, 900))}
            placeholder="Describe la empresa o venue que el robot representa..."
          />
        </Field>

        <Field
          label="Informacion Adicional (extra_info)"
          hint="Conocimiento complementario importante para dar mejores respuestas (horarios, ubicaciones, reglas, etc)."
          charCount={activeProfile?.data.extra_info?.length || 0}
          maxChars={8000}
        >
          <textarea
            className="input-field"
            rows={4}
            value={activeProfile?.data.extra_info || ""}
            disabled={!activeProfile}
            onChange={(e) => update("extra_info", e.target.value.slice(0, 8000))}
            placeholder="Informacion extra relevante..."
          />
        </Field>

        <Field
          label="Modo del Agente (agent_mode)"
          hint="Turbo = respuestas mas rapidas, Estandar = respuestas mas detalladas."
        >
          <select
            className="input-field"
            value={activeProfile?.data.agent_mode || "turbo"}
            disabled={!activeProfile}
            onChange={(e) => update("agent_mode", e.target.value)}
          >
            {AGENT_MODES.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </Field>
      </CollapsibleSection>

      {/* Behavior Settings */}
      <CollapsibleSection
        title="Comportamiento"
        expanded={expandedSections.behavior}
        onToggle={() => toggleSection("behavior")}
      >
        <Field
          label="Estilo de Conversacion (language_style)"
          hint="Selecciona uno o mas estilos que definen como se comunica el robot."
        >
          <div className="flex flex-wrap gap-2">
            {STYLE_OPTIONS.map((style) => (
              <button
                key={style.value}
                onClick={() => toggleStyle(style.value)}
                disabled={!activeProfile}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  getStyles().includes(style.value)
                    ? "bg-pink-600 text-white"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                } disabled:opacity-50`}
              >
                {style.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2 font-mono">
            {activeProfile?.data.language_style || "(sin estilos)"}
          </p>
        </Field>

        <div className="space-y-1 mt-4">
          <ToggleField
            label="Transition Script"
            description="Se reproducen scripts de transicion antes de ejecutar ciertas habilidades para que la comunicacion sea mas natural."
            checked={profile.transition_script_enabled === 1}
            onChange={(v) => update("transition_script_enabled", v ? 1 : 0)}
          />

          <ToggleField
            label="Follow-up Script"
            description="El robot puede agregar automaticamente recomendaciones contextuales para guiar la conversacion."
            checked={profile.followup_enabled === 1}
            onChange={(v) => update("followup_enabled", v ? 1 : 0)}
          />

          <ToggleField
            label="Clarificacion de Consultas"
            description="Cuando las expresiones del usuario son poco claras, el robot preguntara para clarificar."
            checked={profile.query_clarification_enabled === 1}
            onChange={(v) => update("query_clarification_enabled", v ? 1 : 0)}
          />

          <ToggleField
            label="Reconfirmacion de Tareas"
            description="Para tareas como bailar o tour, se pedira confirmacion secundaria antes de ejecutar."
            checked={profile.task_reconfirmation_enabled === 1}
            onChange={(v) => update("task_reconfirmation_enabled", v ? 1 : 0)}
          />
        </div>
      </CollapsibleSection>
    </div>
  );
}

// --- Components ---

function CollapsibleSection({
  title,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-panel rounded-xl mb-4 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-white/40 dark:hover:bg-slate-700/50 transition-colors"
      >
        <h2 className="text-base font-heading font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
        <ChevronDown
          size={18}
          className={`text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`}
        />
      </button>
      {expanded && <div className="px-6 pb-6 space-y-4">{children}</div>}
    </div>
  );
}

function Field({
  label,
  hint,
  charCount,
  maxChars,
  children,
}: {
  label: string;
  hint?: string;
  charCount?: number;
  maxChars?: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</label>
        {charCount !== undefined && maxChars !== undefined && (
          <span className="text-xs text-slate-400">
            {charCount}/{maxChars}
          </span>
        )}
      </div>
      {hint && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-start gap-1">
          <Info size={12} className="mt-0.5 flex-shrink-0" />
          {hint}
        </p>
      )}
      {children}
    </div>
  );
}

function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="flex-1 pr-4">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors flex-shrink-0 ${
        checked ? "bg-pink-600" : "bg-slate-300 dark:bg-slate-600"
      }`}
    >
      <span
        className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}
