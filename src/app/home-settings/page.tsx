"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard,
  Plus,
  Trash2,
  Pencil,
  Navigation,
  MessageSquare,
  Globe,
  ShoppingCart,
  Search,
  Sparkles,
  Settings,
  Camera,
  X,
  Check,
  Save,
  RefreshCw,
  Loader2,
  AlertCircle,
  Layout,
  Grid3X3,
  Rows3,
  SquareStack,
  CircleDot,
  ArrowDownCircle,
  Zap,
  Power,
  Star,
  MapPin,
  Volume2,
  Palette,
  Upload,
  Image as ImageIcon,
} from "lucide-react";
import {
  getSceneProjects,
  getActiveSceneProject,
  createSceneProject,
  updateSceneProject,
  activateSceneProject,
  deleteSceneProject,
  createSceneFunction,
  updateSceneFunction,
  deleteSceneFunction,
  uploadSceneImage,
  deleteSceneImage,
  getSceneImageUrl,
  type SceneProject,
  type SceneFunction,
  type TemplateType,
} from "@/lib/robotApi";
import {
  buildSceneFunctionCommand,
  getSceneFunctionCommandSummary,
  parseSceneFunctionCommand,
  SCENE_FUNCTION_COMMAND_OPTIONS,
  SCENE_FUNCTION_NATIVE_ACTION_OPTIONS,
  SCENE_FUNCTION_SCREEN_OPTIONS,
  type SceneFunctionCommandType,
} from "@/lib/sceneFunctionCommands";

// ─── Icon component map for functions ────────────────────────────────────────
type LucideIcon = typeof ShoppingCart;
const ICON_COMPONENTS: Record<string, LucideIcon> = {
  shoppingCart: ShoppingCart,
  sparkles: Sparkles,
  navigation: Navigation,
  search: Search,
  settings: Settings,
  globe: Globe,
  camera: Camera,
  zap: Zap,
  star: Star,
  mapPin: MapPin,
  messageSquare: MessageSquare,
  volume2: Volume2,
};

const renderIcon = (name: string, size = 20, color?: string) => {
  const Icon = ICON_COMPONENTS[name] || Settings;
  return <Icon size={size} color={color} />;
};

const TEMPLATE_OPTIONS = [
  { code: "FUNCTIONAL_GRID", label: "Functional Grid", icon: <Grid3X3 size={18} />, desc: "Grid of icon buttons" },
  { code: "THREE_CARDS", label: "3 Cards", icon: <Rows3 size={18} />, desc: "Three card layout" },
  { code: "FOUR_CARDS", label: "4 Cards", icon: <SquareStack size={18} />, desc: "Four card layout (2x2)" },
  { code: "FIVE_CARDS", label: "5 Cards", icon: <Layout size={18} />, desc: "Five card layout" },
  { code: "BUBBLE_LEFT", label: "Bubble Left", icon: <CircleDot size={18} />, desc: "Bubble from the left" },
  { code: "BUBBLE_BOTTOM", label: "Bubble Bottom", icon: <ArrowDownCircle size={18} />, desc: "Bubble from the bottom" },
];

const ICON_OPTIONS = [
  "shoppingCart", "sparkles", "navigation", "search", "settings",
  "globe", "camera", "zap", "star", "mapPin", "messageSquare", "volume2",
];

const GRID_LIMITS: Record<TemplateType, number> = {
  THREE_CARDS: 3,
  FOUR_CARDS: 4,
  FIVE_CARDS: 5,
  FUNCTIONAL_GRID: 12,
  BUBBLE_LEFT: 8,
  BUBBLE_BOTTOM: 8,
};

const DEFAULT_PROJECT_ID = "default";

const DEFAULT_COLORS = [
  "#E4027C", "#00BFA5", "#F472B6", "#10B981",
  "#6366F1", "#F59E0B", "#EF4444", "#8B5CF6",
];

export default function HomeSettingsPage() {
  const [projects, setProjects] = useState<SceneProject[]>([]);
  const [activeProject, setActiveProject] = useState<SceneProject | null>(null);
  const [selectedProject, setSelectedProject] = useState<SceneProject | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingFunc, setEditingFunc] = useState<SceneFunction | null>(null);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  // Local title state to avoid API call on every keystroke
  const [localTitleText, setLocalTitleText] = useState("");
  const [localTitleImageUrl, setLocalTitleImageUrl] = useState("");
  const [localBgColor, setLocalBgColor] = useState("#F5F5F5");
  const [uploadingImage, setUploadingImage] = useState<"bg" | "title" | null>(null);
  const bgColorDebounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const titleFileRef = useRef<HTMLInputElement | null>(null);
  const parsedEditingCommand = editingFunc
    ? parseSceneFunctionCommand(editingFunc.activationCommand)
    : null;

  // ─── Ensure default project exists ────────────────────────────────────────
  const ensureDefaultProject = useCallback(async () => {
    try {
      const all = await getSceneProjects();
      const hasDefault = all.some((p) => p.id === DEFAULT_PROJECT_ID);
      if (!hasDefault) {
        await createSceneProject({
          id: DEFAULT_PROJECT_ID,
          name: "Proyecto por Defecto",
          titleType: "TEXT",
          titleText: "",
          templateType: "FUNCTIONAL_GRID",
          backgroundImageUrl: "",
          backgroundColor: "#F5F5F5",
          isActive: all.length === 0,
          functions: [
            { name: "Productos", icon: "shoppingCart", activationCommand: "retail", orderIndex: 0, color: "#E4027C", description: "Catalogo de productos" } as SceneFunction,
            { name: "Promociones", icon: "sparkles", activationCommand: "promo", orderIndex: 1, color: "#00BFA5", description: "Ofertas especiales" } as SceneFunction,
            { name: "Navegar", icon: "navigation", activationCommand: "navigating", orderIndex: 2, color: "#F472B6", description: "Ir a ubicacion" } as SceneFunction,
            { name: "Buscar", icon: "search", activationCommand: "retail", orderIndex: 3, color: "#10B981", description: "Busqueda por voz" } as SceneFunction,
          ],
        } as Partial<SceneProject>);
      }
    } catch {
      // Backend may handle it
    }
  }, []);

  // ─── Load projects ──────────────────────────────────────────────────────
  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await ensureDefaultProject();
      const [all, active] = await Promise.all([
        getSceneProjects(),
        getActiveSceneProject(),
      ]);
      setProjects(all);
      setActiveProject(active);
      // Only set selection on first load (when no project is selected yet)
      setSelectedProject((prev) => {
        if (prev) {
          // Refresh the selected project data from the new list
          const refreshed = all.find((p) => p.id === prev.id);
          return refreshed ? { ...refreshed, functions: prev.functions } : prev;
        }
        return active || (all.length > 0 ? all[0] : null);
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load scene projects");
    } finally {
      setLoading(false);
    }
  }, [ensureDefaultProject]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // Sync local title state when selected project changes
  useEffect(() => {
    if (selectedProject) {
      setLocalTitleText(selectedProject.titleText || "");
      setLocalTitleImageUrl(selectedProject.titleImageUrl || "");
      setLocalBgColor(selectedProject.backgroundColor || "#F5F5F5");
    }
  }, [selectedProject?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveTitleOnBlur = async (field: string, value: string) => {
    if (!selectedProject) return;
    try {
      await updateSceneProject(selectedProject.id, { [field]: value });
      setSelectedProject((prev) => prev ? { ...prev, [field]: value } : prev);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error updating title");
    }
  };

  const handleBgColorChange = (color: string) => {
    setLocalBgColor(color);
    if (bgColorDebounce.current) clearTimeout(bgColorDebounce.current);
    bgColorDebounce.current = setTimeout(() => {
      if (selectedProject) {
        updateSceneProject(selectedProject.id, { backgroundColor: color })
          .then(() => setSelectedProject((prev) => prev ? { ...prev, backgroundColor: color } : prev))
          .catch(() => {});
      }
    }, 500);
  };

  const handleImageUpload = async (file: File, target: "bg" | "title") => {
    if (!selectedProject) return;
    setUploadingImage(target);
    try {
      const result = await uploadSceneImage(file);
      const imageUrl = getSceneImageUrl(result.filename);
      if (target === "bg") {
        await updateSceneProject(selectedProject.id, { backgroundImageUrl: imageUrl });
        setSelectedProject((prev) => prev ? { ...prev, backgroundImageUrl: imageUrl } : prev);
      } else {
        await updateSceneProject(selectedProject.id, { titleImageUrl: imageUrl, titleType: "IMAGE" });
        setSelectedProject((prev) => prev ? { ...prev, titleImageUrl: imageUrl, titleType: "IMAGE" as const } : prev);
        setLocalTitleImageUrl(imageUrl);
      }
      showSuccess("Imagen subida correctamente");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error uploading image");
    } finally {
      setUploadingImage(null);
    }
  };

  const handleRemoveImage = async (target: "bg" | "title") => {
    if (!selectedProject) return;
    try {
      // Extract filename from URL
      const url = target === "bg" ? selectedProject.backgroundImageUrl : selectedProject.titleImageUrl;
      if (url) {
        const parts = url.split("/");
        const filename = decodeURIComponent(parts[parts.length - 1]);
        try { await deleteSceneImage(filename); } catch { /* image may not exist */ }
      }
      if (target === "bg") {
        await updateSceneProject(selectedProject.id, { backgroundImageUrl: "" });
        setSelectedProject((prev) => prev ? { ...prev, backgroundImageUrl: "" } : prev);
      } else {
        await updateSceneProject(selectedProject.id, { titleImageUrl: "", titleType: "TEXT" });
        setSelectedProject((prev) => prev ? { ...prev, titleImageUrl: "", titleType: "TEXT" as const } : prev);
        setLocalTitleImageUrl("");
      }
      showSuccess("Imagen eliminada");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error removing image");
    }
  };

  // ─── Select a project and load its functions ─────────────────────────────
  const selectProject = async (p: SceneProject) => {
    try {
      const full = await import("@/lib/robotApi").then((m) => m.getSceneProject(p.id));
      setSelectedProject(full);
    } catch {
      setSelectedProject(p);
    }
  };

  // ─── Create new project ──────────────────────────────────────────────────
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    setSaving(true);
    try {
      const created = await createSceneProject({
        name: newProjectName.trim(),
        titleType: "TEXT",
        titleText: "",
        templateType: "FUNCTIONAL_GRID",
        backgroundImageUrl: "",
        backgroundColor: "#F5F5F5",
        isActive: false,
      });
      showSuccess("Proyecto creado: " + created.name);
      setShowNewProject(false);
      setNewProjectName("");
      await loadProjects();
      await selectProject(created);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error creating project");
    } finally {
      setSaving(false);
    }
  };

  // ─── Activate project ──────────────────────────────────────────────────
  const handleActivate = async (id: string) => {
    setSaving(true);
    try {
      const activated = await activateSceneProject(id);
      setActiveProject(activated);
      setSelectedProject(activated);
      showSuccess("Proyecto activado en el robot");
      await loadProjects();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error activating project");
    } finally {
      setSaving(false);
    }
  };

  // ─── Delete project ─────────────────────────────────────────────────────
  const handleDeleteProject = async (id: string) => {
    if (!confirm("Eliminar este proyecto y todas sus funciones?")) return;
    setSaving(true);
    try {
      await deleteSceneProject(id);
      showSuccess("Proyecto eliminado");
      if (selectedProject?.id === id) setSelectedProject(null);
      await loadProjects();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error deleting project");
    } finally {
      setSaving(false);
    }
  };

  // ─── Update project settings ────────────────────────────────────────────
  const handleUpdateProject = async (field: string, value: string) => {
    if (!selectedProject) return;
    try {
      const updated = await updateSceneProject(selectedProject.id, { [field]: value });
      setSelectedProject({ ...selectedProject, ...updated, functions: selectedProject.functions });
      // Refresh the project list without changing selection
      const all = await getSceneProjects();
      setProjects(all);
      showSuccess("Proyecto actualizado");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error updating project");
    }
  };

  // ─── Add function ───────────────────────────────────────────────────────
  const handleAddFunction = async () => {
    if (!selectedProject) return;
    const count = selectedProject.functions?.length || 0;
    try {
      const fn = await createSceneFunction(selectedProject.id, {
        name: "Nueva Funcion",
        icon: "settings",
        activationCommand: "retail",
        orderIndex: count,
        color: DEFAULT_COLORS[count % DEFAULT_COLORS.length],
        description: "",
      });
      setSelectedProject({
        ...selectedProject,
        functions: [...(selectedProject.functions || []), fn],
      });
      setEditingFunc(fn);
      showSuccess("Funcion agregada");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error adding function");
    }
  };

  // ─── Update function ────────────────────────────────────────────────────
  const handleUpdateFunction = async (fn: SceneFunction) => {
    if (!selectedProject) return;
    try {
      const updated = await updateSceneFunction(selectedProject.id, fn.id, fn);
      setSelectedProject({
        ...selectedProject,
        functions: (selectedProject.functions || []).map((f) => f.id === fn.id ? updated : f),
      });
      setEditingFunc(null);
      showSuccess("Funcion actualizada");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error updating function");
    }
  };

  // ─── Delete function ────────────────────────────────────────────────────
  const handleDeleteFunction = async (funcId: string) => {
    if (!selectedProject) return;
    try {
      await deleteSceneFunction(selectedProject.id, funcId);
      setSelectedProject({
        ...selectedProject,
        functions: (selectedProject.functions || []).filter((f) => f.id !== funcId),
      });
      if (editingFunc?.id === funcId) setEditingFunc(null);
      showSuccess("Funcion eliminada");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error deleting function");
    }
  };

  // ─── Render ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-pink-500" size={32} />
        <span className="ml-3 text-slate-500">Cargando proyectos de escena...</span>
      </div>
    );
  }

  const functions = selectedProject?.functions || [];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-[#e91e63] dark:text-pink-400" size={24} />
          <div>
            <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">
              Home Settings
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configura los templates del menu principal de Robbie
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadProjects}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <RefreshCw size={14} />
            Reload
          </button>
          <button
            onClick={() => setShowNewProject(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
          >
            <Plus size={14} />
            Nuevo Proyecto
          </button>
        </div>
      </div>

      {/* ─── Status messages ─────────────────────────────────────────────── */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
          <AlertCircle size={16} /> {error}
          <button onClick={() => setError(null)} className="ml-auto"><X size={14} /></button>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg px-4 py-3 flex items-center gap-2 text-sm text-green-700 dark:text-green-300">
          <Check size={16} /> {successMsg}
        </div>
      )}

      {/* ─── New project modal ────────────────────────────────────────────── */}
      {showNewProject && (
        <div className="glass-panel rounded-xl px-6 py-4 border-2 border-pink-300 dark:border-pink-700">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Crear Nuevo Proyecto</h2>
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Nombre del proyecto..."
              className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              onKeyDown={(e) => e.key === "Enter" && handleCreateProject()}
            />
            <button
              onClick={handleCreateProject}
              disabled={saving || !newProjectName.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 disabled:bg-slate-400 transition-colors"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Crear
            </button>
            <button
              onClick={() => { setShowNewProject(false); setNewProjectName(""); }}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ─── Project list ─────────────────────────────────────────────────── */}
      <div className="glass-panel rounded-xl px-6 py-4">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Proyectos de Escena</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            No hay proyectos. Crea uno para configurar el menu del robot.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.map((p) => (
              <div
                key={p.id}
                onClick={() => selectProject(p)}
                className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedProject?.id === p.id
                    ? "border-pink-500 bg-pink-50/50 dark:bg-pink-900/20 shadow-sm"
                    : "border-slate-200 dark:border-slate-700 hover:border-pink-300 dark:hover:border-pink-700"
                }`}
              >
                {p.isActive && (
                  <span className="absolute top-2 right-2 flex items-center gap-1 text-[10px] font-semibold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">
                    <Power size={10} /> ACTIVO
                  </span>
                )}
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {p.name}
                  {p.id === DEFAULT_PROJECT_ID && (
                    <span className="ml-2 text-[9px] bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded font-normal">
                      POR DEFECTO
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Template: {TEMPLATE_OPTIONS.find((o) => o.code === p.templateType)?.label || p.templateType}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  {!p.isActive && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleActivate(p.id); }}
                      className="text-[10px] px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                    >
                      Activar
                    </button>
                  )}
                  {p.id !== DEFAULT_PROJECT_ID && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteProject(p.id); }}
                      className="text-[10px] px-2 py-1 text-red-500 border border-red-300 dark:border-red-700 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Selected project editor ─────────────────────────────────────── */}
      {selectedProject && (
        <>
          {/* ─── Template type selector ──────────────────────────────────── */}
          <div className="glass-panel rounded-xl px-6 py-4">
            <div className="flex items-center gap-3 mb-3">
              <Layout className="text-pink-500" size={18} />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Template: {selectedProject.name}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {TEMPLATE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => handleUpdateProject("templateType", opt.code)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                    selectedProject.templateType === opt.code
                      ? "border-pink-500 bg-pink-50 dark:bg-pink-900/20 shadow-sm"
                      : "border-slate-200 dark:border-slate-700 hover:border-pink-300"
                  }`}
                >
                  <div className={`p-2 rounded-lg ${
                    selectedProject.templateType === opt.code
                      ? "bg-pink-100 dark:bg-pink-800 text-pink-600"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-500"
                  }`}>
                    {opt.icon}
                  </div>
                  <span className={`text-[10px] font-semibold text-center ${
                    selectedProject.templateType === opt.code
                      ? "text-pink-700 dark:text-pink-300"
                      : "text-slate-600 dark:text-slate-400"
                  }`}>
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ─── Title settings ──────────────────────────────────────── */}
          <div className="glass-panel rounded-xl px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Titulo</h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Tipo</label>
                <select
                  value={selectedProject.titleType}
                  onChange={(e) => handleUpdateProject("titleType", e.target.value)}
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <option value="TEXT">Texto</option>
                  <option value="IMAGE">Imagen</option>
                </select>
              </div>
              <div className="col-span-2">
                {selectedProject.titleType === "TEXT" ? (
                  <>
                    <label className="block text-xs text-slate-500 mb-1">Texto del titulo</label>
                    <input
                      type="text"
                      value={localTitleText}
                      onChange={(e) => setLocalTitleText(e.target.value)}
                      onBlur={() => saveTitleOnBlur("titleText", localTitleText)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveTitleOnBlur("titleText", localTitleText); }}
                      className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      placeholder="Mi Tienda"
                    />
                  </>
                ) : (
                  <>
                    <label className="block text-xs text-slate-500 mb-1">Imagen del titulo</label>
                    <div className="flex items-center gap-3">
                      {selectedProject.titleImageUrl ? (
                        <div className="flex items-center gap-2 flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-700">
                          <ImageIcon size={14} className="text-slate-400 flex-shrink-0" />
                          <span className="text-xs text-slate-600 dark:text-slate-300 truncate flex-1">{selectedProject.titleImageUrl.split("/").pop()}</span>
                          <button
                            onClick={() => handleRemoveImage("title")}
                            className="text-red-500 hover:text-red-700 flex-shrink-0"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 flex-1">Sin imagen</span>
                      )}
                      <input ref={titleFileRef} type="file" accept="image/*" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f, "title"); e.target.value = ""; }}
                      />
                      <button
                        onClick={() => titleFileRef.current?.click()}
                        disabled={uploadingImage === "title"}
                        className="flex items-center gap-1.5 px-3 py-2 bg-pink-600 text-white rounded-lg text-xs hover:bg-pink-700 disabled:bg-slate-400 transition-colors"
                      >
                        {uploadingImage === "title" ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                        Subir
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ─── Background settings ──────────────────────────────────── */}
          <div className="glass-panel rounded-xl px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Fondo</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1">
                  <Palette size={12} /> Color de fondo
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={localBgColor}
                    onChange={(e) => handleBgColorChange(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-300 cursor-pointer"
                  />
                  <input
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono"
                    value={localBgColor}
                    onChange={(e) => handleBgColorChange(e.target.value)}
                    placeholder="#F5F5F5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1 flex items-center gap-1">
                  <ImageIcon size={12} /> Imagen de fondo
                </label>
                <div className="flex items-center gap-3">
                  {selectedProject.backgroundImageUrl ? (
                    <div className="flex items-center gap-2 flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-700">
                      <ImageIcon size={14} className="text-slate-400 flex-shrink-0" />
                      <span className="text-xs text-slate-600 dark:text-slate-300 truncate flex-1">{selectedProject.backgroundImageUrl.split("/").pop()}</span>
                      <button
                        onClick={() => handleRemoveImage("bg")}
                        className="text-red-500 hover:text-red-700 flex-shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 flex-1">Sin imagen</span>
                  )}
                  <input ref={bgFileRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f, "bg"); e.target.value = ""; }}
                  />
                  <button
                    onClick={() => bgFileRef.current?.click()}
                    disabled={uploadingImage === "bg"}
                    className="flex items-center gap-1.5 px-3 py-2 bg-pink-600 text-white rounded-lg text-xs hover:bg-pink-700 disabled:bg-slate-400 transition-colors"
                  >
                    {uploadingImage === "bg" ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                    Subir
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Live preview (robot screen mockup) ────────────────────── */}
          <div className="glass-panel rounded-xl p-6">
            <p className="text-slate-400 text-xs text-center mb-4 font-mono uppercase tracking-wider">
              Vista Previa del Robot — {TEMPLATE_OPTIONS.find((o) => o.code === selectedProject.templateType)?.label}
            </p>
            {/* Robot screen frame */}
            <div className="max-w-lg mx-auto">
              <div
                className="rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700 relative"
                style={{
                  backgroundColor: localBgColor,
                  backgroundImage: selectedProject.backgroundImageUrl ? `url(${selectedProject.backgroundImageUrl})` : undefined,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                {/* Overlay if background image is set */}
                {selectedProject.backgroundImageUrl && (
                  <div className="absolute inset-0 bg-black/15 rounded-3xl" />
                )}
                <div className="relative z-10">
                {/* Status bar */}
                <div className="h-6 bg-black/5 flex items-center justify-end px-4">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded-full bg-black/10" />
                    <div className="w-3 h-3 rounded-full bg-black/10" />
                    <div className="w-3 h-3 rounded-full bg-black/10" />
                  </div>
                </div>

                {/* Title area */}
                {selectedProject.titleType === "IMAGE" && selectedProject.titleImageUrl ? (
                  <div className="text-center pt-6 pb-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selectedProject.titleImageUrl} alt="Title" className="h-8 max-w-[200px] mx-auto object-contain" />
                  </div>
                ) : localTitleText ? (
                  <div className="text-center pt-6 pb-2">
                    <h3 className="text-lg font-bold" style={{ color: selectedProject.backgroundImageUrl ? "#fff" : "#333" }}>{localTitleText}</h3>
                  </div>
                ) : null}

                {/* Content area */}
                <div className="px-8 py-10">
                  {/* FUNCTIONAL_GRID preview (like image 2) */}
                  {selectedProject.templateType === "FUNCTIONAL_GRID" && (
                    <div className="grid grid-cols-2 gap-x-16 gap-y-10 justify-items-center max-w-xs mx-auto">
                      {functions.map((fn) => (
                        <div key={fn.id} className="flex flex-col items-center gap-3">
                          <div
                            className="w-20 h-20 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: (fn.color || "#E4027C") + "22" }}
                          >
                            <span style={{ color: fn.color || "#E4027C" }}>
                              {renderIcon(fn.icon, 32)}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-center" style={{ color: "#333" }}>{fn.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* FOUR_CARDS preview */}
                  {selectedProject.templateType === "FOUR_CARDS" && (
                    <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                      {functions.slice(0, 4).map((fn) => (
                        <div
                          key={fn.id}
                          className="rounded-2xl p-5 flex flex-col items-center gap-2"
                          style={{ backgroundColor: fn.color || "#E4027C" }}
                        >
                          <span className="text-white">
                            {renderIcon(fn.icon, 28)}
                          </span>
                          <p className="text-white text-sm font-bold text-center">{fn.name}</p>
                          {fn.description && <p className="text-white/70 text-[10px] text-center">{fn.description}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* THREE_CARDS preview */}
                  {selectedProject.templateType === "THREE_CARDS" && (
                    <div className="flex gap-3 max-w-sm mx-auto">
                      {functions.slice(0, 3).map((fn) => (
                        <div
                          key={fn.id}
                          className="flex-1 rounded-2xl p-4 flex flex-col items-center gap-2"
                          style={{ backgroundColor: fn.color || "#E4027C" }}
                        >
                          <span className="text-white">
                            {renderIcon(fn.icon, 24)}
                          </span>
                          <p className="text-white text-xs font-bold text-center">{fn.name}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* FIVE_CARDS preview */}
                  {selectedProject.templateType === "FIVE_CARDS" && (
                    <div className="flex flex-wrap justify-center gap-3 max-w-sm mx-auto">
                      {functions.slice(0, 5).map((fn) => (
                        <div
                          key={fn.id}
                          className="w-[28%] rounded-2xl p-3 flex flex-col items-center gap-2"
                          style={{ backgroundColor: fn.color || "#E4027C" }}
                        >
                          <span className="text-white">
                            {renderIcon(fn.icon, 20)}
                          </span>
                          <p className="text-white text-[10px] font-bold text-center">{fn.name}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* BUBBLE_LEFT preview */}
                  {selectedProject.templateType === "BUBBLE_LEFT" && (
                    <div className="space-y-3 max-w-xs mx-auto">
                      {functions.map((fn) => (
                        <div
                          key={fn.id}
                          className="flex items-center gap-3 rounded-2xl px-5 py-3"
                          style={{ backgroundColor: (fn.color || "#E4027C") + "18" }}
                        >
                          <span style={{ color: fn.color || "#E4027C" }}>
                            {renderIcon(fn.icon, 22)}
                          </span>
                          <span className="text-sm font-medium" style={{ color: "#333" }}>{fn.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* BUBBLE_BOTTOM preview */}
                  {selectedProject.templateType === "BUBBLE_BOTTOM" && (
                    <div>
                      <div className="h-16 flex items-center justify-center mb-6">
                        <span className="text-slate-400 text-sm">Contenido principal</span>
                      </div>
                      <div className="flex justify-center gap-5">
                        {functions.map((fn) => (
                          <div key={fn.id} className="flex flex-col items-center gap-2">
                            <div
                              className="w-14 h-14 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: fn.color || "#E4027C" }}
                            >
                              <span className="text-white">
                                {renderIcon(fn.icon, 20)}
                              </span>
                            </div>
                            <span className="text-[11px] font-medium" style={{ color: "#333" }}>{fn.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {functions.length === 0 && (
                    <p className="text-slate-400 text-center text-sm py-8">
                      No hay funciones configuradas
                    </p>
                  )}
                </div>

                {/* Bottom bar */}
                <div className="h-4 bg-black/5" />
                </div>{/* close relative z-10 */}
              </div>
            </div>
          </div>

          {/* ─── Functions list ──────────────────────────────────────────── */}
          <div className="glass-panel rounded-xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                  Funciones ({functions.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Cada funcion es un boton en el menu del robot
                </p>
              </div>
              {(() => {
                const limit = GRID_LIMITS[selectedProject.templateType] || 12;
                const atLimit = functions.length >= limit;
                return (
                  <div className="flex items-center gap-2">
                    {atLimit && (
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded">
                        Maximo {limit} funciones para {TEMPLATE_OPTIONS.find(t => t.code === selectedProject.templateType)?.label}
                      </span>
                    )}
                    <button
                      onClick={handleAddFunction}
                      disabled={atLimit}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-pink-600 text-white rounded-md text-xs hover:bg-pink-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus size={14} /> Agregar Funcion
                    </button>
                  </div>
                );
              })()}
            </div>

            <div className="divide-y divide-slate-200/60 dark:divide-slate-700">
              {functions.map((fn, idx) => (
                <div
                  key={fn.id}
                  className={`px-6 py-4 transition-colors ${
                    editingFunc?.id === fn.id
                      ? "bg-pink-50/60 dark:bg-pink-900/20"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  {editingFunc?.id === fn.id ? (
                    // ─── Inline edit form ──────────────────────────────
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Nombre</label>
                          <input
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={editingFunc.name}
                            onChange={(e) => setEditingFunc({ ...editingFunc, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Icono</label>
                          <select
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={editingFunc.icon}
                            onChange={(e) => setEditingFunc({ ...editingFunc, icon: e.target.value })}
                          >
                            {ICON_OPTIONS.map((ic) => (
                              <option key={ic} value={ic}>{ic}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Comando</label>
                          <select
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={parsedEditingCommand?.type || "screen"}
                            onChange={(e) => {
                              const type = e.target.value as SceneFunctionCommandType;
                              const nextCommand = buildSceneFunctionCommand({
                                type,
                                mode: parsedEditingCommand?.mode || SCENE_FUNCTION_SCREEN_OPTIONS[0].value,
                                ttsText: parsedEditingCommand?.ttsText || "",
                                actionName: parsedEditingCommand?.actionName || SCENE_FUNCTION_NATIVE_ACTION_OPTIONS[0].value,
                              });
                              setEditingFunc({ ...editingFunc, activationCommand: nextCommand });
                            }}
                          >
                            {SCENE_FUNCTION_COMMAND_OPTIONS.map((c) => (
                              <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Color</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={editingFunc.color || "#E4027C"}
                              onChange={(e) => setEditingFunc({ ...editingFunc, color: e.target.value })}
                              className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                            />
                            <input
                              className="flex-1 border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-mono"
                              value={editingFunc.color || ""}
                              onChange={(e) => setEditingFunc({ ...editingFunc, color: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                      {parsedEditingCommand?.type === "screen" && (
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Pantalla / Modo</label>
                          <select
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={parsedEditingCommand.mode || SCENE_FUNCTION_SCREEN_OPTIONS[0].value}
                            onChange={(e) => {
                              setEditingFunc({
                                ...editingFunc,
                                activationCommand: buildSceneFunctionCommand({
                                  type: "screen",
                                  mode: e.target.value,
                                }),
                              });
                            }}
                          >
                            {SCENE_FUNCTION_SCREEN_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                        </div>
                      )}
                      {parsedEditingCommand?.type === "action" && (
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1">Action nativa</label>
                          <select
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={parsedEditingCommand.actionName || SCENE_FUNCTION_NATIVE_ACTION_OPTIONS[0].value}
                            onChange={(e) => {
                              setEditingFunc({
                                ...editingFunc,
                                activationCommand: buildSceneFunctionCommand({
                                  type: "action",
                                  actionName: e.target.value,
                                }),
                              });
                            }}
                          >
                            {SCENE_FUNCTION_NATIVE_ACTION_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                          </select>
                        </div>
                      )}
                      {parsedEditingCommand?.type === "tts" && (
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-1 flex items-center gap-1">
                            <Volume2 size={10} /> Texto TTS (lo que el robot dira/hara)
                          </label>
                          <input
                            className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                            value={parsedEditingCommand.ttsText}
                            onChange={(e) => {
                              setEditingFunc({
                                ...editingFunc,
                                activationCommand: buildSceneFunctionCommand({
                                  type: "tts",
                                  ttsText: e.target.value,
                                }),
                              });
                            }}
                            placeholder='Ej: "baila", "presentate", "canta una cancion"'
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">Descripcion</label>
                        <input
                          className="w-full border border-slate-300 dark:border-slate-600 rounded px-2 py-1.5 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                          value={editingFunc.description || ""}
                          onChange={(e) => setEditingFunc({ ...editingFunc, description: e.target.value })}
                          placeholder="Descripcion corta..."
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateFunction(editingFunc)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                        >
                          <Save size={12} /> Guardar
                        </button>
                        <button
                          onClick={() => setEditingFunc(null)}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded text-xs hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <X size={12} /> Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    // ─── Display row ───────────────────────────────────
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-slate-400 font-mono w-5 text-right flex-shrink-0">
                        {idx + 1}
                      </span>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: (fn.color || "#E4027C") + "20" }}
                      >
                        <span style={{ color: fn.color || "#E4027C" }}>
                          {renderIcon(fn.icon, 18)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{fn.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {fn.description || getSceneFunctionCommandSummary(fn.activationCommand)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {fn.activationCommand}
                        </span>
                        <span
                          className="w-4 h-4 rounded-full flex-shrink-0 border border-white/30"
                          style={{ backgroundColor: fn.color || "#E4027C" }}
                        />
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => {
                            setEditingFunc({ ...fn });
                          }}
                          className="p-1.5 text-slate-400 hover:text-pink-600 hover:bg-pink-50 dark:hover:bg-pink-900/20 rounded transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteFunction(fn.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {functions.length === 0 && (
                <div className="px-6 py-8 text-center text-slate-500 text-sm">
                  No hay funciones. Agrega una para mostrar botones en el menu.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
