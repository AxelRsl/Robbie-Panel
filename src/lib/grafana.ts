/**
 * Grafana Cloud configuration and panel definitions.
 *
 * To embed Grafana panels:
 *   1. Set NEXT_PUBLIC_GRAFANA_URL in .env.local (e.g. https://your-org.grafana.net)
 *   2. In Grafana Cloud, open the dashboard/panel → Share → Embed
 *   3. Copy the iframe src URL and paste it as the `src` for each panel below
 *   4. Make sure "Allow embedding" is enabled in Grafana org settings
 *      (Grafana Cloud → Administration → Settings → auth.anonymous → enabled)
 *
 * For public snapshots you can use the full snapshot URL directly.
 */

export const GRAFANA_BASE_URL = process.env.NEXT_PUBLIC_GRAFANA_URL || "";

export type GrafanaPanelConfig = {
  id: string;
  title: string;
  /** Full embed URL (from Grafana Share → Embed) */
  src: string;
  /** Panel height in px */
  height?: number;
  /** Column span: 1 (half) or 2 (full width) */
  span?: 1 | 2;
  /** Default time range */
  from?: string;
  to?: string;
  /** Auto-refresh interval */
  refresh?: string;
  /** Grafana template variable overrides */
  vars?: Record<string, string>;
};

/**
 * Define your Grafana panels here.
 * Replace the empty `src` values with the actual embed URLs from Grafana Cloud.
 *
 * Example src: "https://your-org.grafana.net/d-solo/abc123/dashboard-name?orgId=1&panelId=2"
 */
export const QUALITY_PANELS: GrafanaPanelConfig[] = [
  {
    id: "robot-overview",
    title: "Robot Fleet Overview",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_FLEET || "",
    height: 350,
    span: 2,
    from: "now-24h",
    to: "now",
    refresh: "30s",
  },
  {
    id: "battery-trends",
    title: "Battery Levels",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_BATTERY || "",
    height: 300,
    span: 1,
    from: "now-6h",
    to: "now",
    refresh: "1m",
  },
  {
    id: "cpu-memory",
    title: "CPU & Memory Usage",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_CPU || "",
    height: 300,
    span: 1,
    from: "now-6h",
    to: "now",
    refresh: "1m",
  },
  {
    id: "wifi-signal",
    title: "WiFi Signal Quality",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_WIFI || "",
    height: 300,
    span: 1,
    from: "now-6h",
    to: "now",
    refresh: "1m",
  },
  {
    id: "temperature",
    title: "Temperature Monitoring",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_TEMP || "",
    height: 300,
    span: 1,
    from: "now-6h",
    to: "now",
    refresh: "1m",
  },
  {
    id: "uptime",
    title: "Uptime & Availability",
    src: process.env.NEXT_PUBLIC_GRAFANA_PANEL_UPTIME || "",
    height: 350,
    span: 2,
    from: "now-7d",
    to: "now",
    refresh: "5m",
  },
];
