"use client";

import { useState, useEffect, useRef } from "react";
import { Bot, Save, RotateCcw, Volume2, Info, ChevronDown, Wifi, WifiOff, AlertCircle } from "lucide-react";
import { getRobotPersona, saveRobotPersona, RobotPersonaConfig } from "@/lib/robotApi";
import { getCached, setCached } from "@/lib/apiCache";

type ConversationStyle = "formal" | "natural" | "concise" | "friendly" | "professional";

type PersonaConfig = {
  // Basic Information
  robotName: string;
  robotIdentity: string;
  enterpriseIntro: string;
  additionalInfo: string;

  // Behavior Settings
  conversationStyles: ConversationStyle[];
  transitionScriptEnabled: boolean;
  followUpScriptEnabled: boolean;
  queryClarificationEnabled: boolean;
  taskReconfirmationEnabled: boolean;

  // Legacy fields (kept for compatibility)
  greeting: string;
  farewell: string;
  idleMessage: string;
  personality: string;
  language: string;
  voiceId: string;
  speakSpeed: number;
  autoChatEnabled: boolean;
  autoChatInterval: number;
  promoteModeEnabled: boolean;
};

const defaultPersona: PersonaConfig = {
  robotName: "Nova",
  robotIdentity: "Un asistente de servicio al cliente amigable y conocedor que ayuda a los visitantes con informacion y orientacion.",
  enterpriseIntro: "Somos una empresa dedicada a brindar la mejor experiencia al cliente. Nuestro equipo esta comprometido con la innovacion y la excelencia en el servicio.",
  additionalInfo: "",
  conversationStyles: ["natural", "friendly"],
  transitionScriptEnabled: true,
  followUpScriptEnabled: true,
  queryClarificationEnabled: true,
  taskReconfirmationEnabled: false,
  greeting: "Hola! Soy Nova, tu asistente. En que puedo ayudarte hoy?",
  farewell: "Gracias por visitarnos! Que tengas un excelente dia.",
  idleMessage: "Necesitas ayuda? Acercate y preguntame lo que quieras.",
  personality: "friendly",
  language: "es-MX",
  voiceId: "es-mx-x-efg-local",
  speakSpeed: 1.0,
  autoChatEnabled: true,
  autoChatInterval: 30,
  promoteModeEnabled: false,
};

const conversationStyleOptions: { value: ConversationStyle; label: string }[] = [
  { value: "formal", label: "Formal" },
  { value: "natural", label: "Natural" },
  { value: "concise", label: "Conciso" },
  { value: "friendly", label: "Amigable" },
  { value: "professional", label: "Profesional" },
];

const languages = [
  { value: "es-MX", label: "Espanol (Mexico)" },
  { value: "es-ES", label: "Espanol (Espana)" },
  { value: "en-US", label: "English (US)" },
];

const voices = [
  { value: "es-mx-x-efg-local", label: "Ximena (Latam, Femenina)" },
  { value: "es-mx-x-efb-local", label: "Tristan (Latam, Masculina)" },
  { value: "es-es-x-eef-local", label: "Carmen (Espana, Femenina)" },
  { value: "es-es-x-eeb-local", label: "Pablo (Espana, Masculina)" },
];

export default function PersonaPage() {
  const [config, setConfig] = useState<PersonaConfig>(() => getCached<PersonaConfig>("persona_config") || defaultPersona);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasData = useRef(!!getCached("persona_config"));
  const [loading, setLoading] = useState(!hasData.current);
  const [connected, setConnected] = useState(hasData.current);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    behavior: true,
    messages: false,
    voice: false,
  });

  // Load persona from robot
  useEffect(() => {
    const loadPersona = async () => {
      if (!hasData.current) setLoading(true);
      setError(null);
      try {
        const robotPersona = await getRobotPersona();
        setConnected(true);
        const merged = { 
          ...config, 
          ...robotPersona,
          conversationStyles: (robotPersona.conversationStyles || []) as ConversationStyle[]
        };
        setConfig(merged);
        setCached("persona_config", merged);
        hasData.current = true;
      } catch (err) {
        // Only show error if we have no data at all
        if (!hasData.current) {
          setConnected(false);
          setError(err instanceof Error ? err.message : "Error connecting to robot");
        }
      } finally {
        setLoading(false);
      }
    };
    loadPersona();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveRobotPersona(config as any);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
      console.error("Failed to save persona:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => setConfig(defaultPersona);

  const update = <K extends keyof PersonaConfig>(key: K, value: PersonaConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const toggleStyle = (style: ConversationStyle) => {
    const current = config.conversationStyles || [];
    const newStyles = current.includes(style)
      ? current.filter((s) => s !== style)
      : [...current, style];
    update("conversationStyles", newStyles);
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <Bot size={48} className="mx-auto text-blue-600 animate-pulse mb-4" />
        <p className="text-gray-500">Loading persona from robot...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Bot className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Robot Persona</h1>
          <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
            connected ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
          }`}>
            {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
            {connected ? "Connected" : "Disconnected"}
          </span>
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
            disabled={saving || !connected}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm transition-colors ${
              saved
                ? "bg-green-600 text-white"
                : "bg-pink-600 text-white hover:bg-pink-700"
            } disabled:opacity-50`}
          >
            <Save size={14} /> {saving ? "Saving..." : saved ? "Saved!" : "Save to Robot"}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5" size={20} />
            <div>
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <p className="text-xs text-red-600 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Basic Information Section */}
      <CollapsibleSection
        title="Basic Information"
        expanded={expandedSections.basic}
        onToggle={() => toggleSection("basic")}
      >
        {/* Robot Name */}
        <Field
          label="Robot Name"
          hint="This is the robot's public display name, recommended to be concise and memorable."
          charCount={config.robotName.length}
          maxChars={30}
        >
          <input
            className="input-field"
            value={config.robotName}
            onChange={(e) => update("robotName", e.target.value.slice(0, 30))}
            placeholder="Enter robot name"
          />
        </Field>

        {/* Robot Identity */}
        <Field
          label="Robot Identity"
          hint="A one-sentence description of what the robot does and what role it plays."
          charCount={config.robotIdentity?.length || 0}
          maxChars={2000}
        >
          <textarea
            className="input-field"
            rows={3}
            value={config.robotIdentity || ""}
            onChange={(e) => update("robotIdentity", e.target.value.slice(0, 2000))}
            placeholder="Describe the robot's role and purpose..."
          />
        </Field>

        {/* Enterprise Introduction */}
        <Field
          label="Service Enterprise Introduction"
          hint="Objectively introduce information about the venue/enterprise that the robot serves. Used to answer 'Who are you / Tell me about yourselves'."
          charCount={config.enterpriseIntro?.length || 0}
          maxChars={900}
        >
          <textarea
            className="input-field"
            rows={4}
            value={config.enterpriseIntro || ""}
            onChange={(e) => update("enterpriseIntro", e.target.value.slice(0, 900))}
            placeholder="Describe the company or venue the robot serves..."
          />
        </Field>

        {/* Additional Information */}
        <Field
          label="Additional Information (Optional)"
          hint="Important knowledge-based supplementary information that helps the robot provide better responses."
          charCount={config.additionalInfo?.length || 0}
          maxChars={8000}
        >
          <textarea
            className="input-field"
            rows={4}
            value={config.additionalInfo || ""}
            onChange={(e) => update("additionalInfo", e.target.value.slice(0, 8000))}
            placeholder="Add any additional context or knowledge..."
          />
        </Field>

        {/* Language */}
        <Field label="Language">
          <select
            className="input-field"
            value={config.language}
            onChange={(e) => update("language", e.target.value)}
          >
            {languages.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </Field>
      </CollapsibleSection>

      {/* Behavior Settings Section */}
      <CollapsibleSection
        title="Behavior Settings"
        expanded={expandedSections.behavior}
        onToggle={() => toggleSection("behavior")}
      >
        {/* Conversation Style */}
        <Field
          label="Conversation Style"
          hint="Select one or more styles that define how the robot communicates."
        >
          <div className="flex flex-wrap gap-2">
            {conversationStyleOptions.map((style) => (
              <button
                key={style.value}
                onClick={() => toggleStyle(style.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  config.conversationStyles?.includes(style.value)
                    ? "bg-pink-600 text-white"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </Field>

        {/* Toggles */}
        <div className="space-y-1 mt-4">
          <ToggleField
            label="Transition Script"
            description="Transition scripts will be played before executing certain skills to make communication more natural and smooth."
            checked={config.transitionScriptEnabled ?? true}
            onChange={(v) => update("transitionScriptEnabled", v)}
          />

          <ToggleField
            label="Follow-up Script"
            description="The robot can automatically add contextual recommendations to guide users to continue conversations."
            checked={config.followUpScriptEnabled ?? true}
            onChange={(v) => update("followUpScriptEnabled", v)}
          />

          <ToggleField
            label="Query Clarification"
            description="When user expressions are unclear or insufficient, the robot will ask appropriate questions to clarify."
            checked={config.queryClarificationEnabled ?? true}
            onChange={(v) => update("queryClarificationEnabled", v)}
          />

          <ToggleField
            label="Task Reconfirmation for Interactive Tasks"
            description="For tasks like dancing and tour guide, secondary confirmation will be required before execution."
            checked={config.taskReconfirmationEnabled ?? false}
            onChange={(v) => update("taskReconfirmationEnabled", v)}
          />

          <ToggleField
            label="Auto Chat"
            description="Robot speaks idle messages automatically to attract attention."
            checked={config.autoChatEnabled}
            onChange={(v) => update("autoChatEnabled", v)}
          />

          {config.autoChatEnabled && (
            <div className="ml-6 mt-2">
              <Field label={`Auto Chat Interval: ${config.autoChatInterval}s`}>
                <input
                  type="range"
                  min="10"
                  max="120"
                  step="5"
                  value={config.autoChatInterval}
                  onChange={(e) => update("autoChatInterval", parseInt(e.target.value))}
                  className="w-full accent-pink-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>10s</span>
                  <span>60s</span>
                  <span>120s</span>
                </div>
              </Field>
            </div>
          )}

          <ToggleField
            label="Promote Mode"
            description="Actively approach and engage nearby people."
            checked={config.promoteModeEnabled}
            onChange={(v) => update("promoteModeEnabled", v)}
          />
        </div>
      </CollapsibleSection>

      {/* Messages Section (Collapsible) */}
      <CollapsibleSection
        title="Messages"
        expanded={expandedSections.messages}
        onToggle={() => toggleSection("messages")}
      >
        <Field label="Greeting (when person approaches)">
          <textarea
            className="input-field"
            rows={2}
            value={config.greeting}
            onChange={(e) => update("greeting", e.target.value)}
            placeholder="Hello! How can I help you today?"
          />
        </Field>
        <Field label="Farewell (when person leaves)">
          <textarea
            className="input-field"
            rows={2}
            value={config.farewell}
            onChange={(e) => update("farewell", e.target.value)}
            placeholder="Thank you for visiting! Have a great day."
          />
        </Field>
        <Field label="Idle Message (attract attention)">
          <textarea
            className="input-field"
            rows={2}
            value={config.idleMessage}
            onChange={(e) => update("idleMessage", e.target.value)}
            placeholder="Need help? Come closer and ask me anything."
          />
        </Field>
      </CollapsibleSection>

      {/* Voice Settings Section (Collapsible) */}
      <CollapsibleSection
        title="Voice Settings"
        expanded={expandedSections.voice}
        onToggle={() => toggleSection("voice")}
      >
        <Field label="Voice">
          <div className="flex items-center gap-2">
            <select
              className="input-field flex-1"
              value={config.voiceId}
              onChange={(e) => update("voiceId", e.target.value)}
            >
              {voices.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
            <button className="p-2 text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-900/30 rounded transition-colors">
              <Volume2 size={18} />
            </button>
          </div>
        </Field>
        <Field label={`Speed: ${config.speakSpeed.toFixed(1)}x`}>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={config.speakSpeed}
            onChange={(e) => update("speakSpeed", parseFloat(e.target.value))}
            className="w-full accent-pink-600"
          />
          <div className="flex justify-between text-xs text-slate-400 mt-1">
            <span>0.5x</span>
            <span>1.0x</span>
            <span>2.0x</span>
          </div>
        </Field>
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
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 mb-4 overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
      >
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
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
