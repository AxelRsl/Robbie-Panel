"use client";

import { useEffect, useState } from "react";
import {
  MessageSquareText,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Check,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

type QAPair = {
  id: string;
  question: string;
  answer: string;
  category: string;
  enabled: boolean;
};

const defaultQA: QAPair[] = [
  {
    id: "1",
    question: "¿Qué es LIDDAI?",
    answer:
      "LIDDAI es una plataforma para configurar, monitorear y mejorar robots de atención.",
    category: "General",
    enabled: true,
  },
  {
    id: "2",
    question: "¿Dónde puedo cambiar la personalidad del robot?",
    answer:
      "En la sección Robot Persona puedes editar identidad, tono y comportamiento del asistente.",
    category: "Configuración",
    enabled: true,
  },
  {
    id: "3",
    question: "¿Cómo agrego respuestas frecuentes?",
    answer:
      "Desde Knowledge Q&A > Q&A Database puedes crear pares de pregunta y respuesta en tiempo real.",
    category: "Soporte",
    enabled: true,
  },
];

const qCategories = ["Todas", "General", "Configuración", "Soporte", "Productos"];

export default function KnowledgeDatabasePage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } =
    useCollection<QAPair>(Collections.QA_PAIRS);

  const [qaList, setQaList] = useState<QAPair[]>(defaultQA);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todas");
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<QAPair | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (fsItems.length > 0) {
      setQaList(fsItems);
    }
  }, [fsItems]);

  const filtered = qaList.filter((qa) => {
    const matchSearch =
      qa.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      qa.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = activeCategory === "Todas" || qa.category === activeCategory;
    return matchSearch && matchCat;
  });

  const handleEdit = (qa: QAPair) => {
    setEditing(qa.id);
    setEditForm({ ...qa });
  };

  const handleSave = async () => {
    if (!editForm || !editForm.question.trim() || !editForm.answer.trim()) {
      return;
    }

    const { id, ...data } = editForm;
    const isNew = !fsItems.find((q) => q.id === id);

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

    setQaList((prev) => prev.map((q) => (q.id === editForm.id ? editForm : q)));
    setEditing(null);
    setEditForm(null);
  };

  const handleDelete = async (id: string) => {
    try {
      await fsRemove(id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
    setQaList((prev) => prev.filter((q) => q.id !== id));
  };

  const handleAdd = () => {
    const newItem: QAPair = {
      id: Date.now().toString(),
      question: "",
      answer: "",
      category: "General",
      enabled: true,
    };
    setQaList((prev) => [...prev, newItem]);
    handleEdit(newItem);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageSquareText className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Q&A Database</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">{qaList.length} pares</span>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
        >
          <Plus size={16} />
          Add Q&A
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 mb-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="w-full pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-500"
              placeholder="Buscar en Q&A..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            {qCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  activeCategory === cat
                    ? "bg-pink-600 text-white"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
        {filtered.map((qa) => (
          <div key={qa.id} className={editing === qa.id ? "bg-pink-50 dark:bg-pink-900/20" : ""}>
            {editing === qa.id && editForm ? (
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 w-16">Categoría</span>
                  <select
                    className="border border-slate-300 rounded px-2 py-1 text-sm flex-1"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  >
                    {qCategories
                      .filter((c) => c !== "Todas")
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={editForm.enabled}
                      onChange={(e) =>
                        setEditForm({ ...editForm, enabled: e.target.checked })
                      }
                    />
                    Habilitado
                  </label>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">Pregunta</span>
                  <input
                    className="w-full border border-slate-300 dark:border-slate-600 rounded px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    value={editForm.question}
                    onChange={(e) => setEditForm({ ...editForm, question: e.target.value })}
                    placeholder="Ingresa la pregunta"
                  />
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">Respuesta</span>
                  <textarea
                    className="w-full border border-slate-300 dark:border-slate-600 rounded px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                    rows={3}
                    value={editForm.answer}
                    onChange={(e) => setEditForm({ ...editForm, answer: e.target.value })}
                    placeholder="Ingresa la respuesta"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={handleSave}
                    className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 flex items-center gap-1"
                  >
                    <Check size={14} /> Save
                  </button>
                  <button
                    onClick={() => {
                      setEditing(null);
                      setEditForm(null);
                    }}
                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-200 text-sm rounded hover:bg-slate-300 dark:hover:bg-slate-500 flex items-center gap-1"
                  >
                    <X size={14} /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() =>
                      setExpanded((prev) => ({ ...prev, [qa.id]: !prev[qa.id] }))
                    }
                    className="text-slate-400 hover:text-slate-600"
                  >
                    {expanded[qa.id] ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </button>
                  <span className="text-xs bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 px-2 py-0.5 rounded">
                    {qa.category}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded ${
                      qa.enabled
                        ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400"
                        : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {qa.enabled ? "Activo" : "Inactivo"}
                  </span>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 flex-1">
                    {qa.question || (
                      <span className="italic text-slate-400">Pregunta vacía</span>
                    )}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleEdit(qa)}
                      className="p-1.5 text-slate-400 hover:text-pink-600 rounded"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(qa.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                {expanded[qa.id] && (
                  <div className="ml-8 mt-2 p-3 bg-slate-50 dark:bg-slate-700/50 rounded text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {qa.answer}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
