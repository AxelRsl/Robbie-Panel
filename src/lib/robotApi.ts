/**
 * Cliente API para comunicarse con el robot.
 * Reemplaza Firebase Firestore con llamadas HTTP directas al robot.
 */

// URL base del robot - configurable via variable de entorno o localStorage
const getBaseUrl = (): string => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("robotApiUrl");
    if (stored) return stored;
  }
  return process.env.NEXT_PUBLIC_ROBOT_API_URL || "http://localhost:8080";
};

export const setRobotApiUrl = (url: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("robotApiUrl", url);
  }
};

export const getRobotApiUrl = (): string => getBaseUrl();

// ─────────────────────────────────────────────────────────────────────────────
// Generic fetch helper
// ─────────────────────────────────────────────────────────────────────────────

async function apiFetchSingle<T>(
  endpoint: string,
  options: RequestInit,
  timeoutMs: number
): Promise<T> {
  const url = `${getBaseUrl()}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  } catch (e: any) {
    if (e.name === "AbortError") {
      throw new Error(`Request timeout after ${timeoutMs}ms: ${endpoint}`);
    }
    // Wrap native TypeError ("Failed to fetch") into a plain Error
    // so Next.js dev overlay does not display it as an unhandled crash
    throw new Error(e?.message || `Network error: ${endpoint}`);
  } finally {
    clearTimeout(timeout);
  }
}

// Deduplicate concurrent GET requests to the same endpoint
const _inflight = new Map<string, Promise<any>>();

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const canRetry = method === "GET";
  const maxAttempts = canRetry ? 3 : 1;

  // Dedupe identical in-flight GETs (prevents overwhelming the robot)
  const dedupKey = canRetry ? `${method} ${endpoint}` : null;
  if (dedupKey && _inflight.has(dedupKey)) {
    return _inflight.get(dedupKey) as Promise<T>;
  }

  const exec = (async () => {
    let lastError: any;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await apiFetchSingle<T>(endpoint, options, timeoutMs);
      } catch (e: any) {
        lastError = e;
        const msg = String(e?.message || "");
        const isTimeout = msg.includes("timeout");
        const isNetwork = msg.includes("Failed to fetch") || msg.includes("NetworkError");
        if (!isTimeout && !isNetwork) break;
        if (attempt < maxAttempts - 1) {
          // Exponential backoff: 500ms, 1500ms
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1) * (attempt + 1)));
        }
      }
    }
    throw lastError;
  })();

  if (dedupKey) {
    _inflight.set(dedupKey, exec);
    exec.finally(() => _inflight.delete(dedupKey));
  }

  return exec;
}

// ─────────────────────────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{
  status: string;
  server: string;
  version: string;
  productCount: number;
}> {
  return apiFetch("/api/health", {}, 10000);
}

// ─────────────────────────────────────────────────────────────────────────────
// Products
// ─────────────────────────────────────────────────────────────────────────────

export type Product = {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  discount: number;
  image: string;
  description: string;
  ingredients: string;
  tags: string[];
  inStock: boolean;
  sku: string;
  brand: string;
  createdAt?: number;
  updatedAt?: number;
};

export async function getProducts(): Promise<Product[]> {
  return apiFetch("/api/products");
}

export async function getProduct(id: string): Promise<Product> {
  return apiFetch(`/api/products/${id}`);
}

export async function createProduct(product: Omit<Product, "id" | "createdAt" | "updatedAt">): Promise<Product> {
  return apiFetch("/api/products", {
    method: "POST",
    body: JSON.stringify(product),
  });
}

export async function updateProduct(id: string, product: Partial<Product>): Promise<Product> {
  return apiFetch(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(product),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await apiFetch(`/api/products/${id}`, { method: "DELETE" });
}

export async function deleteAllProducts(): Promise<void> {
  await apiFetch("/api/products/all", { method: "DELETE" });
}

export async function bulkCreateProducts(products: Omit<Product, "createdAt" | "updatedAt">[]): Promise<{ message: string; count: number }> {
  const url = `${getBaseUrl()}/api/products/bulk`;
  console.log(`[bulkCreateProducts] Sending ${products.length} products to ${url}`);
  
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(products),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`[bulkCreateProducts] Error: ${response.status} - ${text}`);
    throw new Error(`HTTP ${response.status}: ${text}`);
  }

  return response.json();
}

// ─────────────────────────────────────────────────────────────────────────────
// Maps
// ─────────────────────────────────────────────────────────────────────────────

export type RobotMap = {
  id: string;
  name: string;
  description: string;
  mapData: string;
  imageUrl: string;
  isActive: boolean;
  createdAt?: number;
  updatedAt?: number;
};

export async function getMaps(): Promise<RobotMap[]> {
  return apiFetch("/api/maps");
}

export async function getMap(id: string): Promise<RobotMap> {
  return apiFetch(`/api/maps/${id}`);
}

export async function createMap(map: Omit<RobotMap, "id" | "createdAt" | "updatedAt">): Promise<RobotMap> {
  return apiFetch("/api/maps", {
    method: "POST",
    body: JSON.stringify(map),
  });
}

export async function updateMap(id: string, map: Partial<RobotMap>): Promise<RobotMap> {
  return apiFetch(`/api/maps/${id}`, {
    method: "PUT",
    body: JSON.stringify(map),
  });
}

export async function deleteMap(id: string): Promise<void> {
  await apiFetch(`/api/maps/${id}`, { method: "DELETE" });
}

export async function activateMap(id: string): Promise<void> {
  await apiFetch(`/api/maps/${id}/activate`, { method: "POST" });
}

// ─────────────────────────────────────────────────────────────────────────────
// Tour Stops
// ─────────────────────────────────────────────────────────────────────────────

export type TourStop = {
  id: string;
  name: string;
  description: string;
  speech: string;
  positionX: number;
  positionY: number;
  mapId: string;
  orderIndex: number;
  durationSeconds: number;
  createdAt?: number;
  updatedAt?: number;
};

export async function getTourStops(): Promise<TourStop[]> {
  return apiFetch("/api/tour-stops");
}

export async function getTourStop(id: string): Promise<TourStop> {
  return apiFetch(`/api/tour-stops/${id}`);
}

export async function createTourStop(stop: Omit<TourStop, "id" | "createdAt" | "updatedAt">): Promise<TourStop> {
  return apiFetch("/api/tour-stops", {
    method: "POST",
    body: JSON.stringify(stop),
  });
}

export async function updateTourStop(id: string, stop: Partial<TourStop>): Promise<TourStop> {
  return apiFetch(`/api/tour-stops/${id}`, {
    method: "PUT",
    body: JSON.stringify(stop),
  });
}

export async function deleteTourStop(id: string): Promise<void> {
  await apiFetch(`/api/tour-stops/${id}`, { method: "DELETE" });
}

// ─────────────────────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────────────────────

export async function getConfig(): Promise<Record<string, string>> {
  return apiFetch("/api/config");
}

export async function getConfigValue(key: string): Promise<string | null> {
  try {
    const result = await apiFetch<{ key: string; value: string }>(`/api/config/${key}`);
    return result.value;
  } catch {
    return null;
  }
}

export async function setConfigValue(key: string, value: string): Promise<void> {
  await apiFetch(`/api/config/${key}`, {
    method: "PUT",
    body: JSON.stringify({ value }),
  });
}

export async function deleteConfigValue(key: string): Promise<void> {
  await apiFetch(`/api/config/${key}`, { method: "DELETE" });
}

// ─────────────────────────────────────────────────────────────────────────────
// Persona Config (stored in config table)
// ─────────────────────────────────────────────────────────────────────────────

export type PersonaConfig = {
  robotName: string;
  greeting: string;
  personality: string;
  voiceSpeed: number;
  voicePitch: number;
  language: string;
};

export async function getPersonaConfig(): Promise<PersonaConfig | null> {
  const value = await getConfigValue("persona");
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function savePersonaConfig(config: PersonaConfig): Promise<void> {
  await setConfigValue("persona", JSON.stringify(config));
}

// ─────────────────────────────────────────────────────────────────────────────
// Company Config (stored in config table)
// ─────────────────────────────────────────────────────────────────────────────

export type CompanyConfig = {
  name: string;
  logo: string;
  address: string;
  phone: string;
  email: string;
};

export async function getCompanyConfig(): Promise<CompanyConfig | null> {
  const value = await getConfigValue("company");
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function saveCompanyConfig(config: CompanyConfig): Promise<void> {
  await setConfigValue("company", JSON.stringify(config));
}

// ─────────────────────────────────────────────────────────────────────────────
// Robot Maps (from OrionStar system)
// ─────────────────────────────────────────────────────────────────────────────

export type RobotSystemMap = {
  id: string;
  name: string;
  path: string;
  hasImage: boolean;
  imageUrl: string | null;
  hasZip: boolean;
  lastModified: number;
};

export async function getRobotSystemMaps(): Promise<{ maps: RobotSystemMap[]; count: number }> {
  return apiFetch("/api/robot-maps");
}

export type MapPlace = {
  id: string;
  name: string;
  x: number;
  y: number;
  theta: number;
  status: number;
  type: number;
  typeId: number;
  time: number;
};

export async function getRobotMapPlaces(mapId: string): Promise<{ places: MapPlace[]; count: number; mapId: string }> {
  return apiFetch(`/api/robot-maps/${mapId}/places`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Tour Routes (stored on robot)
// ─────────────────────────────────────────────────────────────────────────────

export type TourRouteData = {
  id: string;
  name: string;
  alias: string;
  description: string;
  imageUrl: string;
  estimatedTime: number;
  mapId: string;
  mapName: string;
  stops: {
    id: string;
    name: string;
    mapPosition: string;
    coordinates?: { x: number; y: number };
    prologueText: string;
    crossTalkEnabled: boolean;
    crossTalkText: string;
    broadcastContent: string;
    dwellTime: number;
    order: number;
  }[];
  soundSettings: {
    backgroundMusic: boolean;
    musicVolume: number;
    voiceVolume: number;
  };
  explanationMode: string;
  published: boolean;
  createdAt?: number;
  updatedAt?: number;
};

export async function getTourRoutes(): Promise<TourRouteData[]> {
  return apiFetch("/api/tour-routes");
}

export async function createTourRoute(route: TourRouteData): Promise<TourRouteData> {
  return apiFetch("/api/tour-routes", {
    method: "POST",
    body: JSON.stringify(route),
  }, 15000);
}

export async function updateTourRoute(id: string, route: Partial<TourRouteData>): Promise<TourRouteData> {
  return apiFetch(`/api/tour-routes/${id}`, {
    method: "PUT",
    body: JSON.stringify(route),
  }, 15000);
}

export async function deleteTourRoute(id: string): Promise<void> {
  await apiFetch(`/api/tour-routes/${id}`, { method: "DELETE" }, 15000);
}

export async function startTourRoute(id: string): Promise<{ success: boolean; message: string; stops: number }> {
  return apiFetch(`/api/tour-routes/${id}/start`, { method: "POST" }, 20000);
}

export async function stopTourRoute(): Promise<{ success: boolean; message: string }> {
  return apiFetch("/api/tour-routes/stop", { method: "POST" }, 20000);
}

export async function getTourStatus(): Promise<{
  running: boolean;
  routeId: string | null;
  routeName: string | null;
  currentStop: number;
  totalStops: number;
  currentStopName?: string;
}> {
  return apiFetch("/api/tour-routes/status");
}

// ─────────────────────────────────────────────────────────────────────────────
// Persona (stored on robot)
// ─────────────────────────────────────────────────────────────────────────────

export type RobotPersonaConfig = {
  robotName: string;
  robotIdentity: string;
  enterpriseIntro: string;
  additionalInfo: string;
  greeting: string;
  farewell: string;
  idleMessage: string;
  personality: string;
  language: string;
  voiceId: string;
  speakSpeed: number;
  conversationStyles: string[];
  autoChatEnabled: boolean;
  autoChatInterval: number;
  transitionScriptEnabled?: boolean;
  followUpScriptEnabled?: boolean;
  queryClarificationEnabled?: boolean;
  taskReconfirmationEnabled?: boolean;
  promoteModeEnabled?: boolean;
};

export async function getRobotPersona(): Promise<RobotPersonaConfig> {
  return apiFetch("/api/persona");
}

export async function saveRobotPersona(config: RobotPersonaConfig): Promise<RobotPersonaConfig> {
  return apiFetch("/api/persona", {
    method: "PUT",
    body: JSON.stringify(config),
  }, 15000);
}

// ─────────────────────────────────────────────────────────────────────────────
// Animations (stored on robot)
// ─────────────────────────────────────────────────────────────────────────────

export type HeadMovementStep = {
  pan: number;
  tilt: number;
  durationMs: number;
};

export type RobotAnimation = {
  id: string;
  name: string;
  trigger: string; // happy, sad, angry, greeting, farewell, idle, dancing, custom
  headMovements?: string; // JSON array of HeadMovementStep
  ledColor?: string;
  ledMode?: string; // solid, breathing, rainbow, pulse
  screenExpression?: string;
  ttsText?: string;
  description?: string;
  durationMs: number;
  enabled: boolean;
  priority: number;
  createdAt?: number;
  updatedAt?: number;
};

export async function getAnimations(): Promise<RobotAnimation[]> {
  return apiFetch("/api/animations");
}

export async function getAnimationById(id: string): Promise<RobotAnimation> {
  return apiFetch(`/api/animations/${id}`);
}

export async function getAnimationsByTrigger(trigger: string): Promise<RobotAnimation[]> {
  return apiFetch(`/api/animations/trigger/${trigger}`);
}

export async function createAnimation(animation: Partial<RobotAnimation>): Promise<RobotAnimation> {
  return apiFetch("/api/animations", {
    method: "POST",
    body: JSON.stringify(animation),
  });
}

export async function updateAnimation(id: string, animation: Partial<RobotAnimation>): Promise<RobotAnimation> {
  return apiFetch(`/api/animations/${id}`, {
    method: "PUT",
    body: JSON.stringify(animation),
  });
}

export async function deleteAnimation(id: string): Promise<void> {
  return apiFetch(`/api/animations/${id}`, { method: "DELETE" });
}

export async function deleteAllAnimations(): Promise<void> {
  return apiFetch("/api/animations/all", { method: "DELETE" });
}

export async function bulkCreateAnimations(animations: Partial<RobotAnimation>[]): Promise<{ message: string; count: number }> {
  return apiFetch("/api/animations/bulk", {
    method: "POST",
    body: JSON.stringify(animations),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Module Data (read-only from robot's OrionBase moduledata filesystem)
// ─────────────────────────────────────────────────────────────────────────────

export type ModuleInfo = {
  name: string;
  configCount: number;
  configIds: string[];
};

export type ModuleConfig = {
  configId: string;
  fileName: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  parseError?: string;
};

export type ModuleListResponse = {
  modules: ModuleInfo[];
  path: string;
  count: number;
};

export type ModuleDetailResponse = {
  module: string;
  configs: ModuleConfig[];
  count: number;
};

export async function getModuleList(): Promise<ModuleListResponse> {
  return apiFetch("/api/moduledata");
}

export async function getModuleConfigs(moduleName: string): Promise<ModuleDetailResponse> {
  return apiFetch(`/api/moduledata/${moduleName}`);
}

export async function getModuleConfig(moduleName: string, configId: string): Promise<ModuleConfig> {
  return apiFetch(`/api/moduledata/${moduleName}/${configId}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateModuleConfig(moduleName: string, configId: string, data: any): Promise<ModuleConfig> {
  return apiFetch(`/api/moduledata/${moduleName}/${configId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  }, 15000);
}
