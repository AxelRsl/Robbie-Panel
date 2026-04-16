"use client";

import { useState } from "react";
import {
  Mic,
  TrendingUp,
  Users,
  MessageSquare,
  Clock,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
} from "lucide-react";

type ConversationLog = {
  id: string;
  robot: string;
  user: string;
  question: string;
  answer: string;
  resolved: boolean;
  timestamp: string;
  duration: string;
};

const stats = {
  totalConversations: 1247,
  avgDuration: "45s",
  resolvedRate: 87,
  topQuestions: [
    { question: "¿Dónde están las proteínas?", count: 89 },
    { question: "¿Cuál es su horario?", count: 72 },
    { question: "¿Tienen whey protein?", count: 65 },
    { question: "¿Qué me recomiendas para bajar de peso?", count: 58 },
    { question: "¿Dónde está el baño?", count: 45 },
    { question: "¿Aceptan tarjeta?", count: 41 },
    { question: "¿Tienen creatina?", count: 38 },
    { question: "¿Cuánto cuesta la proteína?", count: 35 },
  ],
  dailyCount: [32, 45, 38, 51, 47, 62, 55, 48, 59, 44, 53, 67, 42, 50],
};

const logs: ConversationLog[] = [
  { id: "1", robot: "Nova", user: "Visitante", question: "¿Dónde están las vitaminas?", answer: "Las vitaminas están en el pasillo 3, a la derecha. ¿Te llevo?", resolved: true, timestamp: "16:22", duration: "12s" },
  { id: "2", robot: "Nova", user: "Visitante", question: "¿Tienen omega 3?", answer: "¡Sí! Tenemos GNC Omega 3 Fish Oil. Actualmente con 20% de descuento.", resolved: true, timestamp: "16:18", duration: "8s" },
  { id: "3", robot: "Nova", user: "Visitante", question: "¿Puedo pagar con bitcoin?", answer: "Lo siento, por el momento solo aceptamos efectivo, tarjetas y transferencias.", resolved: true, timestamp: "16:15", duration: "6s" },
  { id: "4", robot: "Lucki", user: "Visitante", question: "¿Dónde está el gerente?", answer: "No tengo esa información. ¿Te gustaría que llame a un empleado?", resolved: false, timestamp: "16:10", duration: "15s" },
  { id: "5", robot: "Nova", user: "Visitante", question: "Quiero proteína para mujer", answer: "Te recomiendo GNC Women's Whey Protein, especialmente formulada. ¿Vamos a verla?", resolved: true, timestamp: "16:05", duration: "18s" },
  { id: "6", robot: "Lucki", user: "Visitante", question: "Hola, ¿qué puedes hacer?", answer: "¡Hola! Puedo guiarte por la tienda, recomendarte productos, decirte el clima y mucho más.", resolved: true, timestamp: "15:58", duration: "10s" },
];

export default function VoiceReportPage() {
  const [period, setPeriod] = useState("today");

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Mic className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Voice Report</h1>
        </div>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input-field w-auto">
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard icon={<MessageSquare size={20} />} label="Conversations" value={stats.totalConversations.toLocaleString()} color="blue" />
        <StatCard icon={<Clock size={20} />} label="Avg Duration" value={stats.avgDuration} color="purple" />
        <StatCard icon={<ThumbsUp size={20} />} label="Resolved" value={`${stats.resolvedRate}%`} color="green" />
        <StatCard icon={<Users size={20} />} label="Unique Visitors" value="342" color="orange" />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Mini bar chart */}
        <div className="col-span-2 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-pink-600" /> Daily Conversations (Last 14 days)
          </h3>
          <div className="flex items-end gap-1.5 h-32">
            {stats.dailyCount.map((count, i) => {
              const maxVal = Math.max(...stats.dailyCount);
              const h = (count / maxVal) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] text-slate-400">{count}</span>
                  <div className="w-full bg-pink-500 rounded-t transition-all hover:bg-pink-600" style={{ height: `${h}%` }} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Questions */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Top Questions</h3>
          <div className="space-y-2">
            {stats.topQuestions.slice(0, 6).map((q, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs text-slate-400 w-4 text-right">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 dark:text-slate-300 truncate">{q.question}</p>
                </div>
                <span className="text-xs font-medium text-pink-600 dark:text-pink-400 flex-shrink-0">{q.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Conversation Logs */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recent Conversations</h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-700">
          {logs.map((log) => (
            <div key={log.id} className="px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              <div className="flex items-center gap-3 mb-1.5">
                <span className="text-xs font-mono text-slate-400">{log.timestamp}</span>
                <span className="text-xs bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded">{log.robot}</span>
                <span className="text-xs text-slate-400">{log.duration}</span>
                {log.resolved ? (
                  <ThumbsUp size={12} className="text-green-500" />
                ) : (
                  <ThumbsDown size={12} className="text-red-400" />
                )}
              </div>
              <div className="ml-12 space-y-1">
                <p className="text-sm text-slate-800 dark:text-slate-200"><span className="text-slate-400 text-xs mr-1">Q:</span>{log.question}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400"><span className="text-slate-400 text-xs mr-1">A:</span>{log.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400",
    green: "bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400",
    purple: "bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400",
    orange: "bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400",
  };
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[color]}`}>{icon}</div>
        <div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        </div>
      </div>
    </div>
  );
}
