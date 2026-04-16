"use client";

import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  GripVertical,
  Plus,
  Trash2,
  Pencil,
  Navigation,
  MessageSquare,
  Globe,
  CloudSun,
  Landmark,
  ShoppingCart,
  Music,
  Camera,
  X,
  Check,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

type TileConfig = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  action: string;
  enabled: boolean;
};

const iconMap: Record<string, React.ReactNode> = {
  navigation: <Navigation size={20} />,
  chat: <MessageSquare size={20} />,
  web: <Globe size={20} />,
  weather: <CloudSun size={20} />,
  guide: <Landmark size={20} />,
  retail: <ShoppingCart size={20} />,
  music: <Music size={20} />,
  photo: <Camera size={20} />,
};

const defaultTiles: TileConfig[] = [
  {
    id: "1",
    title: "¿A dónde puedes llevarme?",
    subtitle: "Pedir direcciones y guiar",
    icon: "navigation",
    action: "NAVIGATE_REC_START",
    enabled: true,
  },
  {
    id: "2",
    title: "Entorno geográfico",
    subtitle: "¿Qué hay bueno para comer cerca?",
    icon: "guide",
    action: "RECOMMEND_PLACES",
    enabled: true,
  },
  {
    id: "3",
    title: "Historia de la Ciudad",
    subtitle: "Preguntas y respuestas",
    icon: "chat",
    action: "GUIDE_INTRODUCTION",
    enabled: true,
  },
  {
    id: "4",
    title: "¿Cómo estará el tiempo?",
    subtitle: "Consulta sobre el clima",
    icon: "weather",
    action: "WEATHER",
    enabled: true,
  },
  {
    id: "5",
    title: "Tienda GNC",
    subtitle: "Ver productos y promociones",
    icon: "retail",
    action: "ENTER_RETAIL_3C_APP",
    enabled: true,
  },
  {
    id: "6",
    title: "Página web GNC",
    subtitle: "Navegar gnc.com.mx",
    icon: "web",
    action: "OPEN_WEB_URL",
    enabled: true,
  },
];

const availableActions = [
  { value: "NAVIGATE_REC_START", label: "Navigate / Guide" },
  { value: "RECOMMEND_PLACES", label: "Recommend Places" },
  { value: "GUIDE_INTRODUCTION", label: "Guide Introduction" },
  { value: "WEATHER", label: "Weather" },
  { value: "OPEN_WEB_URL", label: "Open Web URL" },
  { value: "ENTER_RETAIL_3C_APP", label: "Retail Mode" },
  { value: "START_DANCE", label: "Dance" },
  { value: "CRUISE", label: "Cruise/Patrol" },
  { value: "GO_CHARGING", label: "Go Charging" },
  { value: "INTERVIEW_START_PHOTO", label: "Take Photo" },
];

export default function HomeSettingsPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } = useCollection<TileConfig>(Collections.HOME_TILES);
  const [tiles, setTiles] = useState<TileConfig[]>(defaultTiles);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<TileConfig | null>(null);

  useEffect(() => {
    if (fsItems.length > 0) setTiles(fsItems);
  }, [fsItems]);

  const handleEdit = (tile: TileConfig) => {
    setEditing(tile.id);
    setEditForm({ ...tile });
  };

  const handleSave = async () => {
    if (!editForm) return;
    const { id, ...data } = editForm;
    const isNew = !fsItems.find((t) => t.id === id);
    try {
      if (isNew) await fsAdd(id, data as any);
      else await fsUpdate(id, data as any);
    } catch (e) { console.error("Save failed:", e); }
    setTiles((prev) => prev.map((t) => (t.id === editForm.id ? editForm : t)));
    setEditing(null);
    setEditForm(null);
  };

  const handleDelete = async (id: string) => {
    try { await fsRemove(id); } catch (e) { console.error("Delete failed:", e); }
    setTiles((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAdd = () => {
    const newTile: TileConfig = {
      id: Date.now().toString(),
      title: "Nuevo Tile",
      subtitle: "Configurar contenido",
      icon: "chat",
      action: "GUIDE_INTRODUCTION",
      enabled: true,
    };
    setTiles((prev) => [...prev, newTile]);
    handleEdit(newTile);
  };

  const toggleEnabled = async (id: string) => {
    const tile = tiles.find((t) => t.id === id);
    if (tile) {
      try { await fsUpdate(id, { enabled: !tile.enabled }); } catch (e) { /* local fallback */ }
    }
    setTiles((prev) =>
      prev.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
    );
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
            Home Settings
          </h1>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
        >
          <Plus size={16} />
          Add Tile
        </button>
      </div>

      {/* Preview */}
      <div className="bg-gradient-to-br from-pink-900 to-pink-700 rounded-lg p-6 mb-6">
        <p className="text-white/70 text-sm text-center mb-4">
          Home Screen Preview
        </p>
        <div className="grid grid-cols-3 gap-3 max-w-2xl mx-auto">
          {tiles
            .filter((t) => t.enabled)
            .map((tile) => (
              <div
                key={tile.id}
                className="bg-white/15 backdrop-blur rounded-lg p-4 text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="text-white/80">
                    {iconMap[tile.icon] || <MessageSquare size={20} />}
                  </div>
                  <span className="text-xs text-white/60 truncate">
                    {tile.title}
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug">
                  {tile.subtitle}
                </p>
              </div>
            ))}
        </div>
      </div>

      {/* Tile Configuration */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
            Tile Configuration
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Drag to reorder. Toggle to enable/disable. Click edit to configure.
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {tiles.map((tile) => (
            <div
              key={tile.id}
              className={`flex items-center gap-4 px-6 py-4 ${
                !tile.enabled ? "opacity-50" : ""
              } ${editing === tile.id ? "bg-pink-50 dark:bg-pink-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}
            >
              <GripVertical
                size={16}
                className="text-slate-300 cursor-grab flex-shrink-0"
              />

              {/* Toggle */}
              <button
                onClick={() => toggleEnabled(tile.id)}
                className={`w-10 h-5 rounded-full relative transition-colors flex-shrink-0 ${
                  tile.enabled ? "bg-pink-600" : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    tile.enabled ? "left-5" : "left-0.5"
                  }`}
                />
              </button>

              {/* Icon */}
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  tile.enabled
                    ? "bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-400"
                }`}
              >
                {iconMap[tile.icon] || <MessageSquare size={20} />}
              </div>

              {/* Content */}
              {editing === tile.id && editForm ? (
                <div className="flex-1 grid grid-cols-4 gap-3">
                  <input
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm({ ...editForm, title: e.target.value })
                    }
                    placeholder="Title"
                  />
                  <input
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.subtitle}
                    onChange={(e) =>
                      setEditForm({ ...editForm, subtitle: e.target.value })
                    }
                    placeholder="Subtitle"
                  />
                  <select
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.icon}
                    onChange={(e) =>
                      setEditForm({ ...editForm, icon: e.target.value })
                    }
                  >
                    {Object.keys(iconMap).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <select
                    className="border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.action}
                    onChange={(e) =>
                      setEditForm({ ...editForm, action: e.target.value })
                    }
                  >
                    {availableActions.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                    {tile.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {tile.subtitle}
                  </p>
                </div>
              )}

              {/* Action badge */}
              {editing !== tile.id && (
                <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-1 rounded font-mono flex-shrink-0">
                  {tile.action}
                </span>
              )}

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {editing === tile.id ? (
                  <>
                    <button
                      onClick={handleSave}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setEditing(null);
                        setEditForm(null);
                      }}
                      className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleEdit(tile)}
                      className="p-1.5 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded transition-colors"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(tile.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
