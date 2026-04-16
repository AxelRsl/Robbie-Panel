"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Battery,
  Wifi,
  Cpu,
  HardDrive,
  Thermometer,
  Activity,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  RefreshCw,
  BarChart3,
  MonitorDot,
} from "lucide-react";
import { useCollection } from "@/lib/useFirestore";
import { GrafanaPanel, GrafanaDashboard } from "@/components/GrafanaPanel";
import { QUALITY_PANELS } from "@/lib/grafana";

type RobotStatus = {
  id: string;
  name: string;
  type: string;
  online: boolean;
  battery: number;
  charging: boolean;
  wifi: number;
  wifiRssi?: number;
  cpu: number;
  memory: number;
  temp: number;
  uptime: string;
  uptimeMs?: number;
  lastSeen: any;
  version: string;
};

function getWifiSignalInfo(rssi?: number, wifiPercent?: number): { label: string; color: string; barColor: string; level: number } {
  // Use RSSI if available, otherwise estimate from percentage
  const actualRssi = rssi ?? (wifiPercent ? (wifiPercent / 2) - 100 : -100);

  if (actualRssi >= -50) return { label: "Excelente", color: "text-green-600", barColor: "bg-green-500", level: 4 };
  if (actualRssi >= -60) return { label: "Buena", color: "text-blue-600", barColor: "bg-blue-500", level: 3 };
  if (actualRssi >= -70) return { label: "Regular", color: "text-yellow-600", barColor: "bg-yellow-500", level: 2 };
  return { label: "Débil", color: "text-red-600", barColor: "bg-red-500", level: 1 };
}

function generateAlerts(robot: RobotStatus): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!robot.online) errors.push("Robot offline");
  if (robot.battery < 15) errors.push("Battery critical");
  else if (robot.battery < 30) warnings.push("Battery low");

  // WiFi alert based on RSSI
  const wifiInfo = getWifiSignalInfo(robot.wifiRssi, robot.wifi);
  if (wifiInfo.level <= 1 && robot.online) warnings.push("Señal WiFi débil");

  if (robot.cpu > 80) warnings.push("High CPU usage");
  if (robot.memory > 80) warnings.push("High memory usage");
  if (robot.temp > 45) warnings.push("Temperature elevated");

  return { errors, warnings };
}

function getLastSeenText(lastSeen: any): string {
  if (!lastSeen) return "—";
  try {
    const ts = lastSeen.toDate ? lastSeen.toDate() : new Date(lastSeen.seconds * 1000);
    const diffMs = Date.now() - ts.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return "Ahora";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `Hace ${diffMin}m`;
    const diffHrs = Math.floor(diffMin / 60);
    return `Hace ${diffHrs}h`;
  } catch {
    return "—";
  }
}

function StatusBadge({ online }: { online: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${online ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${online ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
      {online ? "Online" : "Offline"}
    </span>
  );
}

function MetricBar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function batteryColor(pct: number) {
  if (pct > 60) return "bg-green-500";
  if (pct > 25) return "bg-yellow-500";
  return "bg-red-500";
}

function cpuColor(pct: number) {
  if (pct < 50) return "bg-blue-500";
  if (pct < 80) return "bg-yellow-500";
  return "bg-red-500";
}

type Tab = "telemetry" | "grafana";

export default function QualityPage() {
  const [activeTab, setActiveTab] = useState<Tab>("telemetry");
  const { items: robots, loading } = useCollection<RobotStatus>("robots");

  const onlineCount = robots.filter((r) => r.online).length;
  const allAlerts = robots.map((r) => generateAlerts(r));
  const totalErrors = allAlerts.reduce((s, a) => s + a.errors.length, 0);
  const totalWarnings = allAlerts.reduce((s, a) => s + a.warnings.length, 0);

  const hasGrafanaPanels = QUALITY_PANELS.some((p) => !!p.src);

  return (
    <div className="max-w-6xl">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-pink-600 dark:text-pink-400" size={24} />
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Robot Quality Assurance</h1>
        </div>
        {loading && <Loader2 size={18} className="animate-spin text-pink-500" />}
        {!loading && robots.length > 0 && activeTab === "telemetry" && (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <RefreshCw size={12} /> Live — updates every 30s
          </span>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 mb-6 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-1 w-fit">
        <button
          onClick={() => setActiveTab("telemetry")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "telemetry"
              ? "bg-pink-600 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <MonitorDot size={16} />
          Live Telemetry
        </button>
        <button
          onClick={() => setActiveTab("grafana")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "grafana"
              ? "bg-pink-600 text-white shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <BarChart3 size={16} />
          Grafana Dashboards
        </button>
      </div>

      {/* ─── TAB: Live Telemetry ─── */}
      {activeTab === "telemetry" && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <SummaryCard label="Robots" value={`${robots.length}`} sub="Total registered" icon={<Activity size={20} />} color="blue" />
            <SummaryCard label="Online" value={`${onlineCount}/${robots.length}`} sub="Connected now" icon={<CheckCircle2 size={20} />} color="green" />
            <SummaryCard label="Warnings" value={`${totalWarnings}`} sub="Requires attention" icon={<AlertTriangle size={20} />} color="yellow" />
            <SummaryCard label="Errors" value={`${totalErrors}`} sub="Critical issues" icon={<XCircle size={20} />} color="red" />
          </div>

          {/* Empty state */}
          {!loading && robots.length === 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
              <ShieldCheck size={40} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400 text-sm">No robots reporting telemetry yet.</p>
              <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">Robots will appear here once they connect to Firebase.</p>
            </div>
          )}

          {/* Robot Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {robots.map((robot) => {
              const { errors, warnings } = generateAlerts(robot);
              return (
                <div key={robot.id} className={`bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 ${!robot.online ? "opacity-70" : ""}`}>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{robot.name || robot.id}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{robot.type || "Unknown"} · {robot.version || "—"}</p>
                    </div>
                    <StatusBadge online={robot.online} />
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="flex items-center gap-1"><Battery size={12} /> Battery</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{robot.battery ?? 0}%{robot.charging ? " ⚡" : ""}</span>
                      </div>
                      <MetricBar value={robot.battery ?? 0} color={batteryColor(robot.battery ?? 0)} />
                    </div>
                    <div>
                      {(() => {
                        const wifiInfo = getWifiSignalInfo(robot.wifiRssi, robot.wifi);
                        return (
                          <>
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                              <span className="flex items-center gap-1"><Wifi size={12} /> Señal</span>
                              <span className={`font-medium ${wifiInfo.color}`}>{wifiInfo.label}</span>
                            </div>
                            <MetricBar value={wifiInfo.level} max={4} color={wifiInfo.barColor} />
                          </>
                        );
                      })()}
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="flex items-center gap-1"><Cpu size={12} /> CPU</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{robot.cpu ?? 0}%</span>
                      </div>
                      <MetricBar value={robot.cpu ?? 0} color={cpuColor(robot.cpu ?? 0)} />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="flex items-center gap-1"><HardDrive size={12} /> Memory</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{robot.memory ?? 0}%</span>
                      </div>
                      <MetricBar value={robot.memory ?? 0} color={cpuColor(robot.memory ?? 0)} />
                    </div>
                  </div>

                  {/* Info Row */}
                  <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                    <span className="flex items-center gap-1"><Thermometer size={12} /> {robot.temp ?? 0}°C</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {robot.uptime || "—"}</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {getLastSeenText(robot.lastSeen)}</span>
                  </div>

                  {/* Alerts */}
                  {(errors.length > 0 || warnings.length > 0) && (
                    <div className="space-y-1">
                      {errors.map((e, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-1 rounded">
                          <XCircle size={12} /> {e}
                        </div>
                      ))}
                      {warnings.map((w, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 px-2 py-1 rounded">
                          <AlertTriangle size={12} /> {w}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ─── TAB: Grafana Dashboards ─── */}
      {activeTab === "grafana" && (
        <div>
          {/* Info banner when no panels configured */}
          {!hasGrafanaPanels && (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 text-center mb-6">
              <BarChart3 size={40} className="text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-slate-700 dark:text-slate-200 text-sm font-medium mb-1">Paneles de Grafana Cloud</p>
              <p className="text-slate-500 dark:text-slate-400 text-xs max-w-md mx-auto mb-4">
                Configura las URLs de embed de Grafana en las variables de entorno para visualizar dashboards aquí.
              </p>
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 max-w-lg mx-auto text-left">
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400 mb-2">Variables requeridas en <span className="text-pink-600 dark:text-pink-400">.env.local</span>:</p>
                <pre className="text-xs font-mono text-slate-500 dark:text-slate-500 space-y-0.5 leading-relaxed">
{`NEXT_PUBLIC_GRAFANA_URL=https://your-org.grafana.net
NEXT_PUBLIC_GRAFANA_PANEL_FLEET=<embed-url>
NEXT_PUBLIC_GRAFANA_PANEL_BATTERY=<embed-url>
NEXT_PUBLIC_GRAFANA_PANEL_CPU=<embed-url>
NEXT_PUBLIC_GRAFANA_PANEL_WIFI=<embed-url>
NEXT_PUBLIC_GRAFANA_PANEL_TEMP=<embed-url>
NEXT_PUBLIC_GRAFANA_PANEL_UPTIME=<embed-url>`}
                </pre>
              </div>
            </div>
          )}

          {/* Grafana panels grid */}
          <div className="space-y-4">
            {QUALITY_PANELS.filter((p) => p.span === 2).map((panel) => (
              <GrafanaPanel
                key={panel.id}
                src={panel.src}
                title={panel.title}
                height={panel.height}
                from={panel.from}
                to={panel.to}
                refresh={panel.refresh}
                vars={panel.vars}
              />
            ))}

            <GrafanaDashboard columns={2}>
              {QUALITY_PANELS.filter((p) => !p.span || p.span === 1).map((panel) => (
                <GrafanaPanel
                  key={panel.id}
                  src={panel.src}
                  title={panel.title}
                  height={panel.height}
                  from={panel.from}
                  to={panel.to}
                  refresh={panel.refresh}
                  vars={panel.vars}
                />
              ))}
            </GrafanaDashboard>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, sub, icon, color }: { label: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400",
    green: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
    yellow: "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
    red: "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400",
  };
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[color]}`}>{icon}</div>
        <div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{sub}</p>
        </div>
      </div>
    </div>
  );
}
