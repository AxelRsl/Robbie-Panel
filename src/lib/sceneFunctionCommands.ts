export type SceneFunctionCommandType = "screen" | "tts" | "action";

export type SceneFunctionCommandOption = {
  value: string;
  label: string;
};

export type ParsedSceneFunctionCommand = {
  type: SceneFunctionCommandType;
  mode: string;
  ttsText: string;
  actionName: string;
  raw: string;
};

export const SCENE_FUNCTION_SCREEN_OPTIONS: SceneFunctionCommandOption[] = [
  { value: "retail", label: "Productos" },
  { value: "promo", label: "Promociones" },
  { value: "navigating", label: "Navegar" },
  { value: "config", label: "Configuracion" },
  { value: "tour", label: "Tour / Video" },
  { value: "menu", label: "Menu" },
];

export const SCENE_FUNCTION_NATIVE_ACTION_OPTIONS: SceneFunctionCommandOption[] = [
  { value: "com.robbie.action.GO_CHARGE", label: "Ir a cargar" }
];

export const SCENE_FUNCTION_COMMAND_OPTIONS: SceneFunctionCommandOption[] = [
  { value: "screen", label: "Pantalla / Modo" },
  { value: "tts", label: "TTS (Hablar)" },
  { value: "action", label: "Action nativa" },
];

const SCREEN_LABELS = new Map(
  SCENE_FUNCTION_SCREEN_OPTIONS.map((option) => [option.value, option.label]),
);

const ACTION_LABELS = new Map(
  SCENE_FUNCTION_NATIVE_ACTION_OPTIONS.map((option) => [option.value, option.label]),
);

export function parseSceneFunctionCommand(command: string): ParsedSceneFunctionCommand {
  if (command.startsWith("tts:")) {
    return {
      type: "tts",
      mode: "",
      ttsText: command.slice(4),
      actionName: "",
      raw: command,
    };
  }

  if (command.startsWith("action:")) {
    return {
      type: "action",
      mode: "",
      ttsText: "",
      actionName: command.slice(7),
      raw: command,
    };
  }

  return {
    type: "screen",
    mode: command,
    ttsText: "",
    actionName: "",
    raw: command,
  };
}

export function buildSceneFunctionCommand(input: {
  type: SceneFunctionCommandType;
  mode?: string;
  ttsText?: string;
  actionName?: string;
}): string {
  if (input.type === "tts") {
    return `tts:${input.ttsText || ""}`;
  }

  if (input.type === "action") {
    return `action:${input.actionName || ""}`;
  }

  return input.mode || "retail";
}

export function getSceneFunctionCommandSummary(command: string): string {
  const parsed = parseSceneFunctionCommand(command);

  if (parsed.type === "tts") {
    return parsed.ttsText ? `TTS: ${parsed.ttsText}` : "TTS";
  }

  if (parsed.type === "action") {
    return ACTION_LABELS.get(parsed.actionName) || `Action: ${parsed.actionName}`;
  }

  return SCREEN_LABELS.get(parsed.mode) || parsed.mode;
}
