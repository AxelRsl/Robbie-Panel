"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, Plus, Pencil, Trash2, Search, Check, X, Upload, FileUp } from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";
import { storage } from "@/lib/firebase";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";

type KnowledgeDocument = {
  id: string;
  fileName: string;
  status: "Ready" | "Processing" | "Error";
  fileSize: string;
  fileType: string;
  uploadTime: string;
  sourceUrl: string;
  storagePath?: string;
  errorMessage?: string;
};

const defaultDocuments: KnowledgeDocument[] = [];

const ACCEPTED_EXTENSIONS = ["pdf", "doc", "docx", "txt"];
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

const statusBadge: Record<KnowledgeDocument["status"], string> = {
  Ready: "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400",
  Processing: "bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400",
  Error: "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400",
};

export default function KnowledgeDocumentsPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } =
    useCollection<KnowledgeDocument>(Collections.KNOWLEDGE_DOCUMENTS, "updatedAt");

  const [documents, setDocuments] = useState<KnowledgeDocument[]>(defaultDocuments);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<KnowledgeDocument | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDocuments(fsItems);
  }, [fsItems]);

  const filtered = useMemo(() => {
    const normalized = query.toLowerCase();
    return documents.filter(
      (doc) =>
        doc.fileName.toLowerCase().includes(normalized) ||
        doc.fileType.toLowerCase().includes(normalized) ||
        doc.status.toLowerCase().includes(normalized)
    );
  }, [documents, query]);

  const startEdit = (doc: KnowledgeDocument) => {
    setEditingId(doc.id);
    setForm({ ...doc });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(null);
  };

  const save = async () => {
    if (!form || !form.fileName.trim() || !form.fileType.trim()) {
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

    setDocuments((prev) => prev.map((item) => (item.id === id ? form : item)));
    cancelEdit();
  };

  const addNew = () => {
    setUploadError("");
    setSelectedFile(null);
    setShowUploadModal(true);
  };

  const removeDoc = async (id: string) => {
    const target = documents.find((item) => item.id === id);

    try {
      if (target?.storagePath) {
        await deleteObject(ref(storage, target.storagePath));
      }
      await fsRemove(id);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    if (bytes >= 1024) {
      return `${Math.round(bytes / 1024)} KB`;
    }
    return `${bytes} B`;
  };

  const getExtension = (fileName: string) => {
    const parts = fileName.split(".");
    if (parts.length < 2) return "";
    return parts[parts.length - 1].toLowerCase();
  };

  const validateFile = (file: File) => {
    const ext = getExtension(file.name);
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      return "Formato no permitido. Usa docx, doc, txt o pdf.";
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return "El archivo excede 50MB.";
    }
    return "";
  };

  const onFilePicked = (file: File | null) => {
    if (!file) return;
    const validationError = validateFile(file);
    if (validationError) {
      setUploadError(validationError);
      setSelectedFile(null);
      return;
    }
    setUploadError("");
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (isUploading) {
      return;
    }

    if (!selectedFile) {
      setUploadError("Selecciona un archivo para continuar.");
      return;
    }

    const extension = getExtension(selectedFile.name).toUpperCase() || "FILE";
    const id = `doc_${Date.now()}`;
    const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `knowledge-documents/${id}/${safeName}`;
    const payload: Omit<KnowledgeDocument, "id"> = {
      fileName: selectedFile.name,
      status: "Processing",
      fileSize: formatBytes(selectedFile.size),
      fileType: extension,
      uploadTime: new Date().toISOString(),
      sourceUrl: "",
      storagePath,
    };

    setIsUploading(true);
    try {
      await fsAdd(id, payload as any);
      const fileRef = ref(storage, storagePath);
      await uploadBytes(fileRef, selectedFile, {
        contentType: selectedFile.type || "application/octet-stream",
      });
      const downloadUrl = await getDownloadURL(fileRef);

      await fsUpdate(id, {
        status: "Ready",
        sourceUrl: downloadUrl,
        errorMessage: "",
      } as any);

      setShowUploadModal(false);
      setSelectedFile(null);
      setUploadError("");
    } catch (error) {
      console.error("Upload failed:", error);
      try {
        await fsUpdate(id, {
          status: "Error",
          errorMessage: "Upload failed",
        } as any);
      } catch (updateError) {
        console.error("Status update failed:", updateError);
      }
      setUploadError("No se pudo subir el documento. Intenta de nuevo.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FileText className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Knowledge Documents</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">{documents.length} documentos</span>
        </div>
        <button
          onClick={addNew}
          className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors"
        >
          <Plus size={16} /> Add Document
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 mb-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-pink-500"
            placeholder="Buscar por nombre, tipo o estado"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="grid grid-cols-12 gap-3 px-4 py-3 text-xs font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
          <span className="col-span-4">File Name</span>
          <span className="col-span-2">Status</span>
          <span className="col-span-1">Size</span>
          <span className="col-span-1">Type</span>
          <span className="col-span-2">Upload Time</span>
          <span className="col-span-2 text-right">Action</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400 dark:text-slate-500">No hay documentos cargados</div>
        ) : (
          filtered.map((doc) => (
            <div key={doc.id} className="border-b border-slate-100 dark:border-slate-700 last:border-b-0">
              {editingId === doc.id && form ? (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    className="input-field"
                    placeholder="Nombre del archivo"
                    value={form.fileName}
                    onChange={(e) => setForm({ ...form, fileName: e.target.value })}
                  />
                  <input
                    className="input-field"
                    placeholder="URL origen (opcional)"
                    value={form.sourceUrl}
                    onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                  />
                  <div className="grid grid-cols-3 gap-2 md:col-span-2">
                    <select
                      className="input-field"
                      value={form.status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          status: e.target.value as KnowledgeDocument["status"],
                        })
                      }
                    >
                      <option value="Ready">Ready</option>
                      <option value="Processing">Processing</option>
                      <option value="Error">Error</option>
                    </select>
                    <input
                      className="input-field"
                      placeholder="Tamaño (ej. 2.5 MB)"
                      value={form.fileSize}
                      onChange={(e) => setForm({ ...form, fileSize: e.target.value })}
                    />
                    <input
                      className="input-field"
                      placeholder="Tipo (PDF, DOCX...)"
                      value={form.fileType}
                      onChange={(e) => setForm({ ...form, fileType: e.target.value })}
                    />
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
                  <span className="col-span-4 text-slate-700 dark:text-slate-200 truncate">{doc.fileName}</span>
                  <span className="col-span-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${statusBadge[doc.status]}`}>
                      {doc.status}
                    </span>
                  </span>
                  <span className="col-span-1 text-slate-600 dark:text-slate-300">{doc.fileSize}</span>
                  <span className="col-span-1 text-slate-600 dark:text-slate-300">{doc.fileType}</span>
                  <span className="col-span-2 text-slate-500 dark:text-slate-400 text-xs">
                    {new Date(doc.uploadTime).toLocaleString("es-MX")}
                  </span>
                  <div className="col-span-2 flex justify-end gap-1">
                    <button
                      onClick={() => startEdit(doc)}
                      className="p-1.5 text-slate-400 hover:text-pink-600 rounded"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => removeDoc(doc.id)}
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

      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-800 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">Document Upload</h2>
              <button
                className="p-1 text-slate-400 hover:text-slate-700"
                onClick={() => setShowUploadModal(false)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="px-6 py-5">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".doc,.docx,.txt,.pdf"
                onChange={(e) => onFilePicked(e.target.files?.[0] || null)}
              />

              <button
                type="button"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  onFilePicked(e.dataTransfer.files?.[0] || null);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full border rounded-xl px-6 py-14 text-center transition-colors ${
                  dragActive
                    ? "border-pink-500 bg-pink-50 dark:bg-pink-900/20"
                    : "border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                <div className="flex justify-center mb-4">
                  {selectedFile ? (
                    <FileUp className="text-pink-600" size={42} />
                  ) : (
                    <Upload className="text-pink-600" size={42} />
                  )}
                </div>
                <p className="text-3xl font-medium text-slate-800 dark:text-slate-100 mb-2">
                  Drag and drop or click to upload files
                </p>
                <p className="text-base text-slate-500">
                  You can upload files in the following formats (docx, txt, pdf), one file at a time.
                  Document size limit is 50MB.
                </p>
                {selectedFile && (
                  <p className="mt-4 text-sm font-medium text-pink-700">
                    {selectedFile.name} ({formatBytes(selectedFile.size)})
                  </p>
                )}
              </button>

              {uploadError && (
                <p className="mt-3 text-sm text-red-600">{uploadError}</p>
              )}

              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="px-5 py-2.5 rounded-lg bg-pink-600 text-white hover:bg-pink-700 disabled:bg-pink-300"
                  onClick={handleUpload}
                  disabled={isUploading}
                >
                  {isUploading ? "Uploading..." : "Upload"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
