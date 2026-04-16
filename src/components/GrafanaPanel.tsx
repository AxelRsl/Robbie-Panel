"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Loader2, Maximize2, Minimize2, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";

export type GrafanaPanelProps = {
  /** Full embed URL from Grafana Cloud (Share → Embed → copy iframe src) */
  src: string;
  /** Display title above the panel */
  title?: string;
  /** Fixed height in pixels (default 350) */
  height?: number;
  /** Optional CSS class for the wrapper */
  className?: string;
  /** Grafana theme override: light | dark | auto (default auto) */
  theme?: "light" | "dark" | "auto";
  /** Time range override, e.g. "now-6h" */
  from?: string;
  /** Time range override, e.g. "now" */
  to?: string;
  /** Refresh interval, e.g. "30s", "1m", "5m" */
  refresh?: string;
  /** Extra query params to append to the URL */
  vars?: Record<string, string>;
};

function buildGrafanaUrl(props: GrafanaPanelProps, isDark: boolean): string {
  try {
    const url = new URL(props.src);

    // Theme
    const theme = props.theme === "auto" ? (isDark ? "dark" : "light") : (props.theme ?? (isDark ? "dark" : "light"));
    url.searchParams.set("theme", theme);

    // Time range
    if (props.from) url.searchParams.set("from", props.from);
    if (props.to) url.searchParams.set("to", props.to);

    // Refresh
    if (props.refresh) url.searchParams.set("refresh", props.refresh);

    // Extra variables (Grafana template variables)
    if (props.vars) {
      Object.entries(props.vars).forEach(([key, value]) => {
        url.searchParams.set(`var-${key}`, value);
      });
    }

    return url.toString();
  } catch {
    return props.src;
  }
}

export function GrafanaPanel({
  src,
  title,
  height = 350,
  className = "",
  theme = "auto",
  from,
  to,
  refresh,
  vars,
}: GrafanaPanelProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDark, setIsDark] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Detect dark mode
  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const embedUrl = buildGrafanaUrl({ src, title, height, theme, from, to, refresh, vars }, isDark);

  const handleLoad = useCallback(() => {
    setLoading(false);
    setError(false);
  }, []);

  const handleError = useCallback(() => {
    setLoading(false);
    setError(true);
  }, []);

  const handleReload = useCallback(() => {
    setLoading(true);
    setError(false);
    setReloadKey((k) => k + 1);
  }, []);

  // Fullscreen via Fullscreen API
  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  if (!src) {
    return (
      <div className={`bg-white dark:bg-slate-800 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center ${className}`} style={{ height }}>
        <AlertTriangle size={24} className="text-slate-400 dark:text-slate-500 mb-2" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Panel no configurado</p>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Agrega la URL de embed en la configuración</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`group relative bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden ${fullscreen ? "!rounded-none" : ""} ${className}`}
    >
      {/* Header */}
      {title && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80">
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{title}</h3>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={handleReload} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors" title="Recargar">
              <RefreshCw size={14} />
            </button>
            <button onClick={toggleFullscreen} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors" title={fullscreen ? "Salir" : "Pantalla completa"}>
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <a href={src} target="_blank" rel="noopener noreferrer" className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors" title="Abrir en Grafana">
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      )}

      {/* Iframe container */}
      <div className="relative" style={{ height: fullscreen ? "calc(100vh - 45px)" : height }}>
        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white dark:bg-slate-800 z-10">
            <div className="flex flex-col items-center gap-2">
              <Loader2 size={24} className="animate-spin text-pink-500" />
              <span className="text-xs text-slate-400 dark:text-slate-500">Cargando panel de Grafana...</span>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-white dark:bg-slate-800 z-10">
            <div className="flex flex-col items-center gap-2">
              <AlertTriangle size={24} className="text-amber-500" />
              <span className="text-sm text-slate-500 dark:text-slate-400">No se pudo cargar el panel</span>
              <button onClick={handleReload} className="text-xs text-pink-600 dark:text-pink-400 hover:underline flex items-center gap-1 mt-1">
                <RefreshCw size={12} /> Reintentar
              </button>
            </div>
          </div>
        )}

        <iframe
          key={reloadKey}
          ref={iframeRef}
          src={embedUrl}
          onLoad={handleLoad}
          onError={handleError}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          loading="lazy"
          allow="fullscreen"
          title={title || "Grafana Panel"}
        />
      </div>
    </div>
  );
}

/** Grid layout for multiple Grafana panels */
export function GrafanaDashboard({
  children,
  columns = 2,
  className = "",
}: {
  children: React.ReactNode;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const colsClass = columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-1 lg:grid-cols-3" : "grid-cols-1 lg:grid-cols-2";
  return <div className={`grid ${colsClass} gap-4 ${className}`}>{children}</div>;
}
