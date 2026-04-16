"use client";

import { useState, useEffect } from "react";
import { Users, Plus, Pencil, Trash2, X, Check, Shield, ShieldCheck, ShieldAlert } from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { Collections } from "@/lib/firestore";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  lastLogin: string;
  active: boolean;
};

const roles = [
  { value: "super_admin", label: "Super Admin", icon: <ShieldAlert size={14} className="text-red-500" /> },
  { value: "admin", label: "Admin", icon: <ShieldCheck size={14} className="text-pink-500" /> },
  { value: "operator", label: "Operator", icon: <Shield size={14} className="text-green-500" /> },
  { value: "viewer", label: "Viewer", icon: <Shield size={14} className="text-slate-400" /> },
];

const defaultUsers: User[] = [
  { id: "1", name: "Hector Martinez", email: "hector@liddai.com", role: "super_admin", lastLogin: "2026-03-18 15:30", active: true },
  { id: "2", name: "Axel", email: "axel@liddai.com", role: "admin", lastLogin: "2026-03-18 16:10", active: true },
  { id: "3", name: "Diana", email: "diana@liddai.com", role: "operator", lastLogin: "2026-03-17 09:45", active: true },
  { id: "4", name: "Maria Lopez", email: "maria@liddai.com", role: "viewer", lastLogin: "2026-03-15 14:20", active: false },
];

export default function UserManagementPage() {
  const { items: fsItems, add: fsAdd, update: fsUpdate, remove: fsRemove } = useCollection<User>(Collections.USERS);
  const [users, setUsers] = useState<User[]>(defaultUsers);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<User | null>(null);

  useEffect(() => {
    if (fsItems.length > 0) setUsers(fsItems);
  }, [fsItems]);

  const handleEdit = (u: User) => { setEditing(u.id); setEditForm({ ...u }); };
  const handleSave = async () => {
    if (!editForm) return;
    const { id, ...data } = editForm;
    const isNew = !fsItems.find((u) => u.id === id);
    try {
      if (isNew) await fsAdd(id, data as any);
      else await fsUpdate(id, data as any);
    } catch (e) { console.error("Save failed:", e); }
    setUsers((prev) => prev.map((u) => (u.id === editForm.id ? editForm : u)));
    setEditing(null); setEditForm(null);
  };
  const handleDelete = async (id: string) => {
    try { await fsRemove(id); } catch (e) { console.error("Delete failed:", e); }
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };
  const handleAdd = () => {
    const nu: User = { id: Date.now().toString(), name: "", email: "", role: "viewer", lastLogin: "—", active: true };
    setUsers((prev) => [...prev, nu]); handleEdit(nu);
  };

  const getRoleInfo = (role: string) => roles.find((r) => r.value === role) || roles[3];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">User Management</h1>
          <span className="text-sm text-slate-500 dark:text-slate-400">{users.length} users</span>
        </div>
        <button onClick={handleAdd} className="flex items-center gap-1.5 px-4 py-2 bg-pink-600 text-white rounded-md text-sm hover:bg-pink-700 transition-colors">
          <Plus size={16} /> Add User
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-slate-500 font-medium bg-slate-50 dark:bg-slate-700/50">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4 w-16">Status</th>
              <th className="py-3 px-4 w-20"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {users.map((user) => (
              <tr key={user.id} className={`${editing === user.id ? "bg-pink-50 dark:bg-pink-900/20" : "hover:bg-slate-50 dark:hover:bg-slate-700/50"} transition-colors`}>
                {editing === user.id && editForm ? (
                  <>
                    <td className="py-3 px-4"><input className="input-field" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Name" /></td>
                    <td className="py-3 px-4"><input className="input-field" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="Email" /></td>
                    <td className="py-3 px-4">
                      <select className="input-field" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                        {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-xs">{user.lastLogin}</td>
                    <td className="py-3 px-4">
                      <button onClick={() => setEditForm({ ...editForm, active: !editForm.active })}
                        className={`w-10 h-5 rounded-full relative transition-colors ${editForm.active ? "bg-pink-600" : "bg-slate-300"}`}>
                        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${editForm.active ? "left-5" : "left-0.5"}`} />
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <button onClick={handleSave} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check size={14} /></button>
                        <button onClick={() => { setEditing(null); setEditForm(null); }} className="p-1 text-slate-400 hover:bg-slate-100 rounded"><X size={14} /></button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-pink-100 dark:bg-pink-900/40 text-pink-600 dark:text-pink-400 flex items-center justify-center text-xs font-bold">{user.name.charAt(0)}</div>
                        <span className={`font-medium ${user.active ? "text-slate-800 dark:text-slate-100" : "text-slate-400"}`}>{user.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{user.email}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-medium">
                        {getRoleInfo(user.role).icon}
                        {getRoleInfo(user.role).label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-xs">{user.lastLogin}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block w-2 h-2 rounded-full ${user.active ? "bg-green-500" : "bg-slate-300"}`} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEdit(user)} className="p-1 text-slate-400 hover:text-pink-600 rounded"><Pencil size={14} /></button>
                        <button onClick={() => handleDelete(user.id)} className="p-1 text-slate-400 hover:text-red-600 rounded"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
