import type { NextConfig } from "next";

const grafanaUrl = process.env.NEXT_PUBLIC_GRAFANA_URL || "https://*.grafana.net";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-src 'self' ${grafanaUrl} https://*.grafana.net https://*.grafana.com;`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
