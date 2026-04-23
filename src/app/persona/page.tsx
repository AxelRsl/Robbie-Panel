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

export default function PersonaPage() {
  const [profile, setProfile] = useState<CharacterProfile>(
    () => getCached<CharacterProfile>("character_profile") || defaultProfile
  );
  const [configId, setConfigId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasData = useRef(!!getCached("character_profile"));
  const [loading, setLoading] = useState(!hasData.current);
  const [connected, setConnected] = useState(hasData.current);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string>("");
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    behavior: true,
  });

  // Load from module_robot_character_profile
  useEffect(() => {
    const load = async () => {
      if (!hasData.current) setLoading(true);
      setError(null);
      try {
        const res = await getModuleConfigs("module_robot_character_profile");
        setConnected(true);
        if (res.configs && res.configs.length > 0) {
          const cfg = res.configs[0];
          setConfigId(cfg.configId);
          const data = cfg.data as CharacterProfile;
          setProfile(data);
          setCached("character_profile", data);
          setSource("moduledata/" + cfg.configId);
          hasData.current = true;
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
    load();
  }, []);

  const handleSave = async () => {
    if (!configId) {
      setError("No se encontro el configId del perfil");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateModuleConfig("module_robot_character_profile", configId, profile);
      setCached("character_profile", profile);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => setProfile(defaultProfile);

  const update = <K extends keyof CharacterProfile>(key: K, value: CharacterProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const getStyles = (): string[] => {
    if (!profile.language_style) return [];
    return profile.language_style.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  };

  const toggleStyle = (style: string) => {
    const current = getStyles();
    const newStyles = current.includes(style)
      ? current.filter((s) => s !== style)
      : [...current, style];
    update("language_style", newStyles.join(","));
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
            disabled={saving || !connected || !configId}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm transition-colors ${
              saved
                ? "bg-green-600 text-white"
                : "bg-pink-600 text-white hover:bg-pink-700"
            } disabled:opacity-50`}
          >
            <Save size={14} /> {saving ? "Guardando..." : saved ? "Guardado!" : "Guardar en Robot"}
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

      {/* Basic Information */}
      <CollapsibleSection
        title="Informacion Basica"
        expanded={expandedSections.basic}
        onToggle={() => toggleSection("basic")}
      >
        <Field
          label="Nombre del Robot (nickname)"
          hint="Nombre publico del robot, recomendado corto y memorable."
          charCount={profile.nickname?.length || 0}
          maxChars={30}
        >
          <input
            className="input-field"
            value={profile.nickname || ""}
            onChange={(e) => update("nickname", e.target.value.slice(0, 30))}
            placeholder="Ej: ROBBIE, Nova, Luna..."
          />
        </Field>

        <Field
          label="Identidad / Rol (role)"
          hint="Descripcion de lo que hace el robot y que rol cumple. Se envia al agente como parte de la persona."
          charCount={profile.role?.length || 0}
          maxChars={2000}
        >
          <textarea
            className="input-field"
            rows={3}
            value={profile.role || ""}
            onChange={(e) => update("role", e.target.value.slice(0, 2000))}
            placeholder="Describe el rol y proposito del robot..."
          />
        </Field>

        <Field
          label="Perfil de Empresa (company_profile)"
          hint="Informacion sobre la empresa o lugar donde opera el robot. Se usa para responder 'quienes son' o 'cuentame de ustedes'."
          charCount={profile.company_profile?.length || 0}
          maxChars={900}
        >
          <textarea
            className="input-field"
            rows={4}
            value={profile.company_profile || ""}
            onChange={(e) => update("company_profile", e.target.value.slice(0, 900))}
            placeholder="Describe la empresa o venue que el robot representa..."
          />
        </Field>

        <Field
          label="Informacion Adicional (extra_info)"
          hint="Conocimiento complementario importante para dar mejores respuestas (horarios, ubicaciones, reglas, etc)."
          charCount={profile.extra_info?.length || 0}
          maxChars={8000}
        >
          <textarea
            className="input-field"
            rows={4}
            value={profile.extra_info || ""}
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
            value={profile.agent_mode || "turbo"}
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
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  getStyles().includes(style.value)
                    ? "bg-pink-600 text-white"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2 font-mono">
            {profile.language_style || "(sin estilos)"}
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
