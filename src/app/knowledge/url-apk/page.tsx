"use client";

import { useMemo, useState } from "react";
import {
  Globe,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  MinusCircle,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";
import { Timestamp } from "firebase/firestore";

type UrlAppItem = {
  id: string;
  functionName: string;
  functionCommands: string[];
  broadcastStatement: string;
  voiceDisabledWhileDisplayed: boolean;
  screenScalePercent: number;
  urlAddress: string;
  redirectType: "URL";
  learningStatus: "Learned";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
};

const PAGE_SIZE = 10;

type UrlAppForm = {
  functionName: string;
  functionCommandInput: string;
  functionCommands: string[];
  broadcastStatement: string;
  voiceDisabledWhileDisplayed: boolean;
  screenScalePercent: string;
  urlAddress: string;
};

const emptyForm: UrlAppForm = {
  functionName: "",
  functionCommandInput: "",
  functionCommands: [],
  broadcastStatement: "",
  voiceDisabledWhileDisplayed: true,
  screenScalePercent: "100",
  urlAddress: "",
};

function formatDateTime(ts?: Timestamp) {
  if (!ts) {
    return "-";
  }

  return new Intl.DateTimeFormat("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(ts.toDate());
}

function normalizeCommand(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function UrlAndApkPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } =
    useCollection<UrlAppItem>(Collections.KNOWLEDGE_URL_APPS, "updatedAt");

  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UrlAppForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const orderedItems = useMemo(() => {
    return [...fsItems].sort((a, b) => {
      const aTs = a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
      const bTs = b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
      return bTs - aTs;
    });
  }, [fsItems]);

  const pageCount = Math.max(1, Math.ceil(orderedItems.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pagedItems = orderedItems.slice(startIndex, startIndex + PAGE_SIZE);

  const resetModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setSaving(false);
    setIsModalOpen(false);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setIsModalOpen(true);
  };

  const openEdit = (item: UrlAppItem) => {
    setEditingId(item.id);
    setForm({
      functionName: item.functionName,
      functionCommandInput: "",
      functionCommands: item.functionCommands,
      broadcastStatement: item.broadcastStatement,
      voiceDisabledWhileDisplayed: item.voiceDisabledWhileDisplayed,
      screenScalePercent: String(item.screenScalePercent),
      urlAddress: item.urlAddress,
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const addCommand = () => {
    const normalized = normalizeCommand(form.functionCommandInput);

    if (!normalized) {
      return;
    }

    if (form.functionCommands.includes(normalized)) {
      setForm((prev) => ({ ...prev, functionCommandInput: "" }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      functionCommands: [...prev.functionCommands, normalized],
      functionCommandInput: "",
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next.functionCommands;
      return next;
    });
  };

  const removeCommand = (command: string) => {
    setForm((prev) => ({
      ...prev,
      functionCommands: prev.functionCommands.filter((c) => c !== command),
    }));
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    const scale = Number(form.screenScalePercent);

    if (!form.functionName.trim()) {
      nextErrors.functionName = "Function Name es obligatorio.";
    }

    if (form.functionCommands.length === 0) {
      nextErrors.functionCommands = "Agrega al menos un Function Command.";
    }

    if (!form.screenScalePercent.trim()) {
      nextErrors.screenScalePercent = "Screen Scale Percent es obligatorio.";
    } else if (Number.isNaN(scale) || scale < 10 || scale > 200) {
      nextErrors.screenScalePercent = "Ingresa un valor entre 10 y 200.";
    }

    if (!form.urlAddress.trim()) {
      nextErrors.urlAddress = "URL Address es obligatorio.";
    } else if (!isValidUrl(form.urlAddress.trim())) {
      nextErrors.urlAddress = "Ingresa una URL valida (http/https).";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const save = async () => {
    if (!validate()) {
      return;
    }

    const id = editingId ?? Date.now().toString();
    const payload: Omit<UrlAppItem, "id" | "createdAt" | "updatedAt"> = {
      functionName: form.functionName.trim(),
      functionCommands: form.functionCommands,
      broadcastStatement: form.broadcastStatement.trim(),
      voiceDisabledWhileDisplayed: form.voiceDisabledWhileDisplayed,
      screenScalePercent: Number(form.screenScalePercent),
      urlAddress: form.urlAddress.trim(),
      redirectType: "URL",
      learningStatus: "Learned",
    };

    setSaving(true);
    try {
      if (editingId) {
        await fsUpdate(id, payload as Partial<UrlAppItem>);
      } else {
        await fsAdd(id, payload as Omit<UrlAppItem, "id">);
      }
      resetModal();
    } catch (error) {
      console.error("Save failed:", error);
      setSaving(false);
    }
  };

  const removeItem = async (id: string) => {
    try {
      await fsRemove(id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const goPrevPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const goNextPage = () => {
    setCurrentPage((prev) => Math.min(pageCount, prev + 1));
  };

  return (
    <div className="max-w-7xl">
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Globe size={20} className="text-pink-600" />
            <h1 className="text-[30px] leading-none font-semibold">Website & Third-party APK</h1>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-md bg-pink-600 text-white text-sm px-4 py-2 hover:bg-pink-700"
          >
            <Plus size={16} />
            Create
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700">
              <tr className="text-left text-slate-600 dark:text-slate-300">
                <th className="px-4 py-3 font-semibold">Function Name</th>
                <th className="px-4 py-3 font-semibold">Function Command</th>
                <th className="px-4 py-3 font-semibold">Redirect Type</th>
                <th className="px-4 py-3 font-semibold">Screen Scale Percent (%)</th>
                <th className="px-4 py-3 font-semibold">Redirect Detail</th>
                <th className="px-4 py-3 font-semibold">Learning Status</th>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold text-right">Operations</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No hay URLs registradas.
                  </td>
                </tr>
              ) : (
                pagedItems.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 dark:border-slate-700 last:border-b-0 align-top">
                    <td className="px-4 py-4 font-medium text-slate-900 dark:text-slate-100">{item.functionName}</td>
                    <td className="px-4 py-4 text-slate-700 dark:text-slate-300">{item.functionCommands.join(", ")}</td>
                    <td className="px-4 py-4 text-slate-700 dark:text-slate-300">{item.redirectType}</td>
                    <td className="px-4 py-4 text-slate-700 dark:text-slate-300">{item.screenScalePercent}%</td>
                    <td className="px-4 py-4">
                      <a
                        href={item.urlAddress}
                        target="_blank"
                        rel="noreferrer"
                        className="text-pink-600 hover:text-pink-800 break-all"
                      >
                        {item.urlAddress}
                      </a>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded px-2 py-0.5 text-xs bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800">
                        {item.learningStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-slate-700 dark:text-slate-300">{formatDateTime(item.updatedAt ?? item.createdAt)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1.5 text-slate-500 hover:text-pink-600 rounded"
                          aria-label="Editar"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                          aria-label="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <button
            onClick={goPrevPage}
            disabled={currentPage === 1}
            className="p-1.5 rounded text-slate-500 hover:text-slate-700 disabled:opacity-40"
            aria-label="Pagina anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="w-8 h-8 rounded border border-pink-600 text-pink-600 grid place-items-center text-sm font-semibold">
            {currentPage}
          </span>
          <button
            onClick={goNextPage}
            disabled={currentPage >= pageCount}
            className="p-1.5 rounded text-slate-500 hover:text-slate-700 disabled:opacity-40"
            aria-label="Pagina siguiente"
          >
            <ChevronRight size={18} />
          </button>
          <span className="text-sm text-slate-600 dark:text-slate-400">{PAGE_SIZE} / page</span>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 mt-8">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Create URL App</h2>
              <button onClick={resetModal} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">
                  <span className="text-red-500">*</span> Function Name
                </label>
                <input
                  value={form.functionName}
                  onChange={(e) => setForm((prev) => ({ ...prev, functionName: e.target.value }))}
                  placeholder="Please enter function name"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
                {errors.functionName && (
                  <p className="text-xs text-red-600 mt-1">{errors.functionName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">
                  <span className="text-red-500">*</span> Function Command
                </label>
                <div className="flex items-center gap-2">
                  <input
                    value={form.functionCommandInput}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, functionCommandInput: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCommand();
                      }
                    }}
                    placeholder="Enter a function command, e.g.: open settings"
                    className="flex-1 border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={addCommand}
                    className="px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    + Add
                  </button>
                </div>
                {form.functionCommands.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {form.functionCommands.map((command) => (
                      <span
                        key={command}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs"
                      >
                        {command}
                        <button
                          onClick={() => removeCommand(command)}
                          className="text-slate-500 hover:text-red-600"
                        >
                          <MinusCircle size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {errors.functionCommands && (
                  <p className="text-xs text-red-600 mt-1">{errors.functionCommands}</p>
                )}
                <p className="text-xs text-slate-500 mt-1">
                  You can add multiple commands, any of which trigger this function when asked by users.
                </p>
              </div>

              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">Broadcast Statement</label>
                <textarea
                  value={form.broadcastStatement}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, broadcastStatement: e.target.value.slice(0, 200) }))
                  }
                  rows={3}
                  placeholder="Enter broadcast statement, e.g.: Opening settings for you"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
                <p className="text-xs text-slate-500 text-right">
                  {form.broadcastStatement.length} / 200
                </p>
              </div>

              <label className="flex items-center justify-between gap-3 border border-slate-200 dark:border-slate-600 rounded-md px-3 py-2">
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  Voice is disabled while webpage is displayed (only supported V1.9 and above)
                </span>
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={form.voiceDisabledWhileDisplayed}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      voiceDisabledWhileDisplayed: e.target.checked,
                    }))
                  }
                />
              </label>

              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">
                  <span className="text-red-500">*</span> Screen Scale Percent (%)
                </label>
                <input
                  value={form.screenScalePercent}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, screenScalePercent: e.target.value }))
                  }
                  placeholder="Please enter screen scale percent, e.g. 100 means 100%"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
                {errors.screenScalePercent && (
                  <p className="text-xs text-red-600 mt-1">{errors.screenScalePercent}</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-slate-700 dark:text-slate-300 mb-1">
                  <span className="text-red-500">*</span> URL Address
                </label>
                <input
                  value={form.urlAddress}
                  onChange={(e) => setForm((prev) => ({ ...prev, urlAddress: e.target.value }))}
                  placeholder="Please enter URL, e.g. https://example.com"
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-md px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                />
                {errors.urlAddress && (
                  <p className="text-xs text-red-600 mt-1">{errors.urlAddress}</p>
                )}
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
              <button
                onClick={resetModal}
                disabled={saving}
                className="px-4 py-2 rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="px-4 py-2 rounded-md bg-pink-600 text-white text-sm hover:bg-pink-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "OK"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
