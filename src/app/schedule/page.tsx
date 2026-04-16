"use client";

import { useState, useEffect } from "react";
import {
  CalendarClock,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Clock,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

type ScheduleTask = {
  id: string;
  name: string;
  action: string;
  time: string;
  days: string[];
  enabled: boolean;
};

const dayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const dayValues = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const actions = [
  { value: "CRUISE", label: "Patrol / Cruise" },
  { value: "GO_CHARGING", label: "Go Charging" },
  { value: "NAVIGATE_REC_START", label: "Go to Position" },
  { value: "START_DANCE", label: "Dance" },
  { value: "OPEN_WEB_URL", label: "Open Web Page" },
  { value: "GUIDE_INTRODUCTION", label: "Guide Introduction" },
];

const defaultTasks: ScheduleTask[] = [
  { id: "1", name: "Patrullaje matutino", action: "CRUISE", time: "09:00", days: ["mon", "tue", "wed", "thu", "fri"], enabled: true },
  { id: "2", name: "Carga nocturna", action: "GO_CHARGING", time: "20:00", days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], enabled: true },
  { id: "3", name: "Bienvenida apertura", action: "GUIDE_INTRODUCTION", time: "10:00", days: ["mon", "tue", "wed", "thu", "fri", "sat"], enabled: true },
  { id: "4", name: "Baile de mediodía", action: "START_DANCE", time: "13:00", days: ["sat", "sun"], enabled: false },
];

export default function SchedulePage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } = useCollection<ScheduleTask>(Collections.SCHEDULES);
  const [tasks, setTasks] = useState<ScheduleTask[]>(defaultTasks);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ScheduleTask | null>(null);

  useEffect(() => {
    if (fsItems.length > 0) setTasks(fsItems);
  }, [fsItems]);

  const handleEdit = (task: ScheduleTask) => { setEditing(task.id); setEditForm({ ...task }); };
  const handleSave = async () => {
    if (!editForm) return;
    const { id, ...data } = editForm;
    const isNew = !fsItems.find((t) => t.id === id);
    try {
      if (isNew) await fsAdd(id, data as any);
      else await fsUpdate(id, data as any);
    } catch (e) { console.error("Save failed:", e); }
    setTasks((prev) => prev.map((t) => (t.id === editForm.id ? editForm : t)));
    setEditing(null); setEditForm(null);
  };
  const handleDelete = async (id: string) => {
    try { await fsRemove(id); } catch (e) { console.error("Delete failed:", e); }
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };
  const toggleEnabled = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task) { try { await fsUpdate(id, { enabled: !task.enabled }); } catch (e) { /* local fallback */ } }
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, enabled: !t.enabled } : t));
  };
  const handleAdd = () => {
    const nt: ScheduleTask = { id: Date.now().toString(), name: "", action: "CRUISE", time: "09:00", days: ["mon", "tue", "wed", "thu", "fri"], enabled: true };
    setTasks((prev) => [...prev, nt]); handleEdit(nt);
  };

  const toggleDay = (day: string) => {
    if (!editForm) return;
    const days = editForm.days.includes(day) ? editForm.days.filter((d) => d !== day) : [...editForm.days, day];
    setEditForm({ ...editForm, days });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <CalendarClock className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Schedule Management</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">{tasks.length} tasks</span>
        </div>
        <button onClick={handleAdd} className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors">
          <Plus size={16} /> Add Task
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-700">
        {tasks.map((task) => (
          <div key={task.id} className={`${editing === task.id ? "bg-pink-50 dark:bg-pink-900/20" : ""} ${!task.enabled && editing !== task.id ? "opacity-50" : ""}`}>
            {editing === task.id && editForm ? (
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">Task Name</label>
                    <input className="input-field" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Task name..." />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">Action</label>
                    <select className="input-field" value={editForm.action} onChange={(e) => setEditForm({ ...editForm, action: e.target.value })}>
                      {actions.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block">Time</label>
                    <input type="time" className="input-field" value={editForm.time} onChange={(e) => setEditForm({ ...editForm, time: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2 block">Days</label>
                  <div className="flex gap-2">
                    {dayValues.map((d, i) => (
                      <button key={d} onClick={() => toggleDay(d)}
                        className={`w-10 h-10 rounded-lg text-xs font-medium transition-colors ${editForm.days.includes(d) ? "bg-pink-600 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"}`}>
                        {dayLabels[i]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button onClick={handleSave} className="px-3 py-1.5 bg-green-600 text-white text-sm rounded hover:bg-green-700 flex items-center gap-1"><Check size={14} /> Save</button>
                  <button onClick={() => { setEditing(null); setEditForm(null); }} className="px-3 py-1.5 bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-200 text-sm rounded hover:bg-slate-300 dark:hover:bg-slate-500 flex items-center gap-1"><X size={14} /> Cancel</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4 px-5 py-4">
                <button onClick={() => toggleEnabled(task.id)} className="flex-shrink-0">
                  {task.enabled ? <ToggleRight size={24} className="text-pink-600" /> : <ToggleLeft size={24} className="text-slate-400" />}
                </button>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Clock size={16} className="text-slate-400" />
                  <span className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100 w-12">{task.time}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{task.name || <span className="italic text-slate-400">Unnamed task</span>}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 px-2 py-0.5 rounded">{actions.find((a) => a.value === task.action)?.label || task.action}</span>
                    <span className="text-xs text-slate-400">{task.days.map((d) => dayLabels[dayValues.indexOf(d)]).join(", ")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button onClick={() => handleEdit(task)} className="p-1.5 text-slate-400 hover:text-pink-600 rounded"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(task.id)} className="p-1.5 text-slate-400 hover:text-red-600 rounded"><Trash2 size={14} /></button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
