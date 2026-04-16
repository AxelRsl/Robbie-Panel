"use client";

import { useEffect, useMemo, useState } from "react";
import { BookText, Plus, Pencil, Trash2, Search, Check, X } from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

type LexiconItem = {
  id: string;
  term: string;
  pronunciation: string;
  meaning: string;
  category: string;
  enabled: boolean;
};

const defaultLexicon: LexiconItem[] = [
  {
    id: "1",
    term: "LIDDAI",
    pronunciation: "li-dai",
    meaning: "Nombre de la plataforma de administración de robots.",
    category: "Marca",
    enabled: true,
  },
  {
    id: "2",
    term: "AOS",
    pronunciation: "ei-ou-es",
    meaning: "Sistema operativo principal del robot OrionStar.",
    category: "Técnico",
    enabled: true,
  },
];

const categories = ["Marca", "Técnico", "Producto", "Ubicación", "Operación"];

export default function CustomLexiconPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } =
    useCollection<LexiconItem>(Collections.CUSTOM_LEXICON);

  const [items, setItems] = useState<LexiconItem[]>(defaultLexicon);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LexiconItem | null>(null);

  useEffect(() => {
    if (fsItems.length > 0) {
      setItems(fsItems);
    }
  }, [fsItems]);

  const filtered = useMemo(() => {
    const normalized = query.toLowerCase();
    return items.filter(
      (item) =>
        item.term.toLowerCase().includes(normalized) ||
        item.meaning.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized)
    );
  }, [items, query]);

  const startEdit = (item: LexiconItem) => {
    setEditingId(item.id);
    setForm({ ...item });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(null);
  };

  const save = async () => {
    if (!form || !form.term.trim() || !form.meaning.trim()) {
      return;
    }

    const { id, ...data } = form;
    const isNew = !fsItems.find((item) => item.id === id);

    try {
      if (isNew) {
        await fsAdd(id, data as any);
      } else {
        await fsUpdate(id, data as any);
      }
    } catch (error) {
      console.error("Save failed:", error);
      return;
    }

    setItems((prev) => prev.map((item) => (item.id === id ? form : item)));
    cancelEdit();
  };

  const addNew = () => {
    const newItem: LexiconItem = {
      id: Date.now().toString(),
      term: "",
      pronunciation: "",
      meaning: "",
      category: "Marca",
      enabled: true,
    };

    setItems((prev) => [newItem, ...prev]);
    startEdit(newItem);
  };

  const removeItem = async (id: string) => {
    try {
      await fsRemove(id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BookText className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Custom Lexicon</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">{items.length} términos</span>
        </div>
        <button
          onClick={addNew}
          className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
        >
          <Plus size={16} /> Add Term
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 mb-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-500"
            placeholder="Buscar término o significado"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-12 gap-3 px-4 py-3 text-xs font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
          <span className="col-span-2">Término</span>
          <span className="col-span-2">Pronunciación</span>
          <span className="col-span-4">Significado</span>
          <span className="col-span-2">Categoría</span>
          <span className="col-span-1">Estado</span>
          <span className="col-span-1 text-right">Acción</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">No hay términos cargados</div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="border-b border-slate-100 dark:border-slate-700 last:border-b-0">
              {editingId === item.id && form ? (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    className="input-field"
                    placeholder="Término"
                    value={form.term}
                    onChange={(e) => setForm({ ...form, term: e.target.value })}
                  />
                  <input
                    className="input-field"
                    placeholder="Pronunciación"
                    value={form.pronunciation}
                    onChange={(e) =>
                      setForm({ ...form, pronunciation: e.target.value })
                    }
                  />
                  <textarea
                    className="input-field md:col-span-2"
                    rows={3}
                    placeholder="Significado"
                    value={form.meaning}
                    onChange={(e) => setForm({ ...form, meaning: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2 md:col-span-2">
                    <select
                      className="input-field"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-sm text-slate-700 border border-slate-300 rounded-md px-3 py-2">
                      <input
                        type="checkbox"
                        checked={form.enabled}
                        onChange={(e) =>
                          setForm({ ...form, enabled: e.target.checked })
                        }
                      />
                      Activo para el robot
                    </label>
                  </div>
                  <div className="md:col-span-2 flex justify-end gap-2">
                    <button
                      onClick={save}
                      className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 flex items-center gap-1"
                    >
                      <Check size={14} /> Save
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="px-3 py-1.5 bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-200 text-sm rounded hover:bg-slate-300 dark:hover:bg-slate-500 flex items-center gap-1"
                    >
                      <X size={14} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-3 px-4 py-3 text-sm items-center">
                  <span className="col-span-2 font-medium text-slate-800 dark:text-slate-100">{item.term}</span>
                  <span className="col-span-2 text-slate-600 dark:text-slate-300">{item.pronunciation || "-"}</span>
                  <span className="col-span-4 text-slate-700 dark:text-slate-200">{item.meaning}</span>
                  <span className="col-span-2 text-slate-600 dark:text-slate-300">{item.category}</span>
                  <span className="col-span-1">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        item.enabled
                          ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                          : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {item.enabled ? "Activo" : "Off"}
                    </span>
                  </span>
                  <div className="col-span-1 flex justify-end gap-1">
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 text-slate-400 hover:text-pink-600 rounded"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
