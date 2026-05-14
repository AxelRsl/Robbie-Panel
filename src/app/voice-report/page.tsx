"use client";

import { useState, useEffect } from "react";
import {
  Mic,
  TrendingUp,
  Users,
  MessageSquare,
  Clock,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { getVoiceReports, ConversationLog } from "@/lib/robotApi";

const defaultStats = {
  totalConversations: 0,
  avgDuration: "0s",
  resolvedRate: 100,
  topQuestions: [] as { question: string; count: number }[],
  dailyCount: Array(14).fill(0),
};

// Helper for native Date formatting
function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function subDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  return d;
}

function isAfter(date1: Date, date2: Date) {
  return date1.getTime() > date2.getTime();
}

function isSameDay(date1: Date, date2: Date) {
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate();
}

function formatDayLabel(date: Date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

function formatFullDate(date: Date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(date.getDate())} ${months[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseLogDate(log: ConversationLog): Date | null {
  if (typeof log.timestampMs === "number" && Number.isFinite(log.timestampMs) && log.timestampMs > 0) {
    return new Date(log.timestampMs);
  }

  if (typeof log.endedAtMs === "number" && Number.isFinite(log.endedAtMs) && log.endedAtMs > 0) {
    return new Date(log.endedAtMs);
  }

  if (log.timestamp && (log.timestamp.includes("T") || log.timestamp.includes("-"))) {
    const parsed = new Date(log.timestamp);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  if (log.id?.startsWith("log_")) {
    const derived = Number(log.id.slice(4));
    if (Number.isFinite(derived) && derived > 0) {
      return new Date(derived);
    }
  }

  return null;
}

export default function VoiceReportPage() {
  const [period, setPeriod] = useState("today");
  const [allLogs, setAllLogs] = useState<ConversationLog[]>([]);
  const [logs, setLogs] = useState<ConversationLog[]>([]);
  const [stats, setStats] = useState(defaultStats);
  const [loading, setLoading] = useState(true);

  const parseDuration = (duration: string | number) => {
    if (typeof duration === "number") return duration;
    return parseInt(duration.replace("s", ""), 10) || 5;
  };

  useEffect(() => {
    async function load() {
      try {
        const data = await getVoiceReports();
        setAllLogs(data || []);
      } catch (e) {
        console.error("Error loading voice reports:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!allLogs) return;

    const now = new Date();
    let cutoff = startOfDay(now);

    if (period === "week") {
      cutoff = startOfDay(subDays(now, 7));
    } else if (period === "month") {
      cutoff = startOfDay(subDays(now, 30));
    }

    // Filter logs for the selected period
    const filteredLogs = allLogs.filter((log) => {
      const logDate = parseLogDate(log);
      if (!logDate) return false;
      return isAfter(logDate, cutoff) || isSameDay(logDate, cutoff);
    });

    setLogs(filteredLogs);

    // Compute actual daily count for the last 14 days from ALL logs
    const dailyCount = Array(14).fill(0);
    allLogs.forEach(log => {
      const logDate = parseLogDate(log);
      if (!logDate) return;
      for (let i = 0; i < 14; i++) {
        if (isSameDay(logDate, subDays(now, 13 - i))) {
          dailyCount[i]++;
          break;
        }
      }
    });

    if (filteredLogs.length > 0) {
      const resolvedCount = filteredLogs.filter(d => d.resolved).length;
      const resolvedRate = Math.round((resolvedCount / filteredLogs.length) * 100);
      
      const totalDuration = filteredLogs.reduce((acc, log) => acc + parseDuration(log.duration), 0);
      const avgDur = Math.round(totalDuration / filteredLogs.length);

      const questionFreq: Record<string, number> = {};
      filteredLogs.forEach(d => {
        questionFreq[d.question] = (questionFreq[d.question] || 0) + 1;
      });
      
      const topQuestions = Object.entries(questionFreq)
        .map(([question, count]) => ({ question, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);

      // Calculate actual unique visitors based on user field
      const uniqueUsers = new Set();
      filteredLogs.forEach(log => {
        if (log.user) uniqueUsers.add(log.user);
      });
      const actualUniqueVisitors = uniqueUsers.size > 0 ? uniqueUsers.size : Math.max(1, Math.round(filteredLogs.length * 0.8)); // fallback to mock if field is missing on old logs

      setStats({
        totalConversations: filteredLogs.length,
        avgDuration: `${avgDur}s`,
        resolvedRate,
        topQuestions,
        dailyCount,
      });

      setUniqueVisitorCount(actualUniqueVisitors);
    } else {
      setStats({
        ...defaultStats,
        dailyCount // Keep the graph
      });
      setUniqueVisitorCount(0);
    }
  }, [allLogs, period]);

  const [uniqueVisitorCount, setUniqueVisitorCount] = useState(0);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Mic className="text-[#e91e63] dark:text-pink-400" size={24} />
          <h1 className="text-xl font-heading font-bold text-slate-800 dark:text-slate-100">Voice Report</h1>
        </div>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input-field w-auto">
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
        </select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard icon={<MessageSquare size={20} />} label="Conversations" value={stats.totalConversations.toLocaleString()} color="blue" />
        <StatCard icon={<Clock size={20} />} label="Avg Duration" value={stats.avgDuration} color="purple" />
        <StatCard icon={<ThumbsUp size={20} />} label="Resolved" value={`${stats.resolvedRate}%`} color="green" />
        <StatCard icon={<Users size={20} />} label="Unique Visitors" value={uniqueVisitorCount.toString()} color="orange" />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {/* Mini bar chart */}
        <div className="col-span-2 glass-panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-pink-600" /> Daily Conversations (Last 14 days)
          </h3>
          <div className="flex items-end gap-1.5 h-32 mt-4">
            {stats.dailyCount.map((count, i) => {
              const maxVal = Math.max(...stats.dailyCount, 1);
              const h = (count / maxVal) * 100;
              const dayLabel = formatDayLabel(subDays(new Date(), 13 - i));
              return (
                <div key={i} className="flex-1 h-full relative group">
                  <div className="absolute bottom-0 w-full flex flex-col justify-end items-center" style={{ height: `${h}%`, minHeight: '4px' }}>
                    <span className="text-[10px] text-slate-400 absolute -top-4">{count > 0 ? count : ''}</span>
                    <div className="w-full h-full bg-pink-500 rounded-t transition-all hover:bg-pink-600" />
                  </div>
                  {/* Tooltip */}
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-[9px] text-slate-500 bg-slate-100 dark:bg-slate-800 px-1 rounded whitespace-nowrap transition-opacity z-10">
                    {dayLabel}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Questions */}
        <div className="glass-panel rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">Top Questions</h3>
          <div className="space-y-2">
            {stats.topQuestions.length > 0 ? stats.topQuestions.slice(0, 6).map((q, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs text-slate-400 w-4 text-right">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 dark:text-slate-300 truncate" title={q.question}>{q.question}</p>
                </div>
                <span className="text-xs font-medium text-pink-600 dark:text-pink-400 flex-shrink-0">{q.count}</span>
              </div>
            )) : (
              <p className="text-xs text-slate-400 italic">No hay preguntas registradas</p>
            )}
          </div>
        </div>
      </div>

      {/* Conversation Logs */}
      <div className="glass-panel rounded-xl">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recent Conversations</h3>
          <span className="text-xs text-slate-400">{logs.length} resultados</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-[500px] overflow-y-auto">
          {logs.length > 0 ? logs.map((log) => {
            const date = parseLogDate(log);
            const dateStr = date ? formatFullDate(date) : "Fecha no disponible";
            return (
              <div key={log.id} className="px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="flex items-center gap-3 mb-1.5">
                  <span className="text-xs font-mono text-slate-400">{dateStr}</span>
                  <span className="text-xs bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded">{log.robot}</span>
                  <span className="text-xs text-slate-400">{parseDuration(log.duration)}s</span>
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
            );
          }) : (
            <div className="px-5 py-8 text-center text-slate-400 text-sm">
              No hay conversaciones en este periodo
            </div>
          )}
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
    <div className="glass-panel rounded-xl p-4">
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

