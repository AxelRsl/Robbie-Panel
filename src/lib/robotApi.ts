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

export async function getCurrentRobotMap(): Promise<{ mapId: string | null; mapName: string | null }> {
  return apiFetch("/api/robot-maps/current");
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
    mediaType?: "tts" | "video" | "image";
    videoUrl?: string;
    videoLoop?: boolean;
    musicTrack?: string;
    imageList?: string[];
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

export type AvatarFaceStatus = {
  connected: boolean;
  supported: boolean;
  proceduralAnimations?: boolean;
  headServicePackage: string;
  animationEngine?: string;
  supportedEmotions?: string[];
  supportedAnimations?: string[];
  actions: string[];
  status?: string;
  error?: string;
};

export type AvatarFacePreset = {
  id: string;
  emotion: string;
  description: string;
};

export type AvatarFacePlayRequest = {
  type?: "expression" | "animation";
  emotion?: string;
  preset?: string;
  animationName?: string;
  animation?: string;
  speed?: number;
  loop?: boolean;
  durationMs?: number;
};

export type AvatarFacePlayResponse = {
  ok: boolean;
  action: string;
  emotion?: string;
  animationName?: string;
  durationMs?: number;
  speed?: number;
  loop?: boolean;
  message?: string;
};

export async function getAvatarFaceStatus(): Promise<AvatarFaceStatus> {
  return apiFetch("/api/avatar-face/status");
}

export async function getAvatarFacePresets(): Promise<{ connected: boolean; presets: AvatarFacePreset[] }> {
  return apiFetch("/api/avatar-face/presets");
}

export async function playAvatarFaceAnimation(request: AvatarFacePlayRequest): Promise<AvatarFacePlayResponse> {
  return apiFetch("/api/avatar-face/play", {
    method: "POST",
    body: JSON.stringify(request),
  }, 15000);
}

export async function stopAvatarFaceAnimation(): Promise<{ ok: boolean; action: string; message?: string }> {
  return apiFetch("/api/avatar-face/stop", { method: "POST" }, 15000);
}

export async function enableAvatarFaceData(): Promise<{ ok: boolean; action: string }> {
  return apiFetch("/api/avatar-face/enable", { method: "POST" }, 15000);
}

export async function disableAvatarFaceData(): Promise<{ ok: boolean; action: string }> {
  return apiFetch("/api/avatar-face/disable", { method: "POST" }, 15000);
}

export async function startFaceDataRecording(): Promise<{ ok: boolean; action: string }> {
  return apiFetch("/api/avatar-face/record/start", { method: "POST" }, 15000);
}

export async function stopFaceDataRecording(): Promise<{ ok: boolean; action: string }> {
  return apiFetch("/api/avatar-face/record/stop", { method: "POST" }, 15000);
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

// ─────────────────────────────────────────────────────────────────────────────
// Guide Routes (native OrionBase module_guide)
// ─────────────────────────────────────────────────────────────────────────────

export type GuideRouteBroadcastText = {
  tts_text: string;
  tts_url: string;
  tts_track: string;
  action: string; // "play_tts" | "play_video" | "play_pic"
};

export type GuideRouteBroadcast = {
  sn: number;
  type: string; // "letter" | "video" | "pic"
  title: string;
  text: GuideRouteBroadcastText[];
  action: string;
  standby: string;
  autoplay: boolean;
  finish: boolean;
  isFinish: boolean;
  need_question: boolean;
  question: unknown[];
  pic: {
    need_loop: boolean;
    cover: string;
    pic_list: string[];
  };
};

export type GuideRoutePoint = {
  point_name: string;
  mapName: string;
  cross_talk: { enabled: boolean; broadcast: unknown[] };
  broadcast: GuideRouteBroadcast[];
  free_ask: { enabled: boolean; question: unknown[]; finish: string };
  transition_word: { enabled: boolean; wait_time: number; content: unknown[]; finish: boolean };
  wait_in_place: { wait_time: number; wait_time_m: number; wait_time_s: number; enabled: boolean; content: unknown[] };
};

export type GuideRouteConfig = {
  tour_id: string;
  duration: number;
  timestamp: string | number;
  version: string;
  tour_config: {
    start_point: {
      line_intro: {
        name: string;
        similar_name: string[];
        is_hot: boolean;
        content: string;
        cover: string;
        lang: string;
      };
      prologue: { enabled: boolean }[];
      route_config: {
        start_expostor_point: string;
        lead_tips_enabled: boolean;
        give_way_prompt: string;
      };
      map_explanation: {
        map_id: string;
        map_name: string;
        point_list: string[];
      };
    };
    points: GuideRoutePoint[];
    end_point: {
      thanks_word: unknown[];
      return_point: {
        point_name: string;
        tts_text: string;
        tts_url: string;
        tts_track: string;
      };
    };
  };
  sound: {
    speed: number;
    soundType: string;
    soundVal: string;
    tutorialsVolume: number;
  };
};

export type GuideRouteEntry = {
  tour_id: string;
  configFile: string;
  path: string;
  mediaCount: number;
  data: GuideRouteConfig;
  parseError?: string;
};

export type GuideRouteListResponse = {
  routes: GuideRouteEntry[];
  count: number;
  path: string;
};

export type GuideRouteMediaFile = {
  name: string;
  size: number;
  lastModified: number;
  url: string;
  type: "video" | "audio" | "image" | "animation" | "other";
};

export type GuideRouteMediaListResponse = {
  tour_id: string;
  media: GuideRouteMediaFile[];
  count: number;
};

export async function getGuideRoutes(): Promise<GuideRouteListResponse> {
  return apiFetch("/api/guide-routes");
}

export async function getGuideRoute(tourId: string): Promise<GuideRouteEntry> {
  return apiFetch(`/api/guide-routes/${tourId}`);
}

export async function createGuideRoute(config: GuideRouteConfig): Promise<{ tour_id: string; message: string; data: GuideRouteConfig }> {
  return apiFetch("/api/guide-routes", {
    method: "POST",
    body: JSON.stringify(config),
  }, 15000);
}

export async function updateGuideRoute(tourId: string, config: GuideRouteConfig): Promise<{ tour_id: string; message: string }> {
  return apiFetch(`/api/guide-routes/${tourId}`, {
    method: "PUT",
    body: JSON.stringify(config),
  }, 15000);
}

export async function deleteGuideRoute(tourId: string): Promise<{ message: string }> {
  return apiFetch(`/api/guide-routes/${tourId}`, { method: "DELETE" });
}

export async function getGuideRouteMedia(tourId: string): Promise<GuideRouteMediaListResponse> {
  return apiFetch(`/api/guide-routes/${tourId}/media`);
}

/**
 * Upload a media file to a guide route on the robot.
 * Uses chunked upload for files >1MB to avoid NanoHTTPD's internal body buffer OOM.
 * Small files (<1MB) are uploaded directly.
 */
export async function uploadGuideRouteMedia(
  tourId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ tour_id: string; filename: string; size: number; url: string }> {
  const CHUNK_SIZE = 512 * 1024; // 512KB per chunk — small enough for NanoHTTPD

  // For small files, use direct upload
  if (file.size < 1_000_000) {
    const encodedName = encodeURIComponent(file.name);
    const url = `${getBaseUrl()}/api/guide-routes/${tourId}/media/${encodedName}`;
    const response = await fetch(url, {
      method: "POST",
      body: file,
      headers: { "Content-Type": "application/octet-stream" },
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: "Upload failed" }));
      throw new Error(err.error || `HTTP ${response.status}`);
    }
    return response.json();
  }

  // For large files, use chunked upload
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);

    const chunkUrl = `${getBaseUrl()}/api/guide-routes/${tourId}/upload-chunk/${i}`;
    const res = await fetch(chunkUrl, {
      method: "POST",
      body: chunk,
      headers: { "Content-Type": "application/octet-stream" },
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `Chunk ${i} failed` }));
      throw new Error(err.error || `Chunk ${i} failed (HTTP ${res.status})`);
    }

    if (onProgress) {
      onProgress(Math.round(((i + 1) / totalChunks) * 100));
    }
  }

  // Tell server to merge all chunks into the final file
  const completeUrl = `${getBaseUrl()}/api/guide-routes/${tourId}/upload-complete`;
  const completeRes = await fetch(completeUrl, {
    method: "POST",
    body: JSON.stringify({
      filename: file.name,
      totalChunks,
      totalSize: file.size,
    }),
    headers: { "Content-Type": "application/json" },
  });

  if (!completeRes.ok) {
    const err = await completeRes.json().catch(() => ({ error: "Merge failed" }));
    throw new Error(err.error || `Merge failed (HTTP ${completeRes.status})`);
  }

  return completeRes.json();
}

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge Q&A
// ─────────────────────────────────────────────────────────────────────────────

export type QAPair = {
  id: string;
  question: string;
  answer: string;
  category: string;
  enabled: boolean;
};

export async function getKnowledgeQA(): Promise<QAPair[]> {
  return apiFetch("/api/knowledge", {}, 5000);
}

export async function saveKnowledgeQA(data: QAPair[]): Promise<{ success: boolean }> {
  return apiFetch("/api/knowledge", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Lexicon
// ─────────────────────────────────────────────────────────────────────────────

export type LexiconItem = {
  id: string;
  term: string;
  pronunciation: string;
  meaning: string;
  category: string;
  enabled: boolean;
};

export async function getLexicon(): Promise<LexiconItem[]> {
  return apiFetch("/api/lexicon", {}, 5000);
}

export async function saveLexicon(data: LexiconItem[]): Promise<{ success: boolean }> {
  return apiFetch("/api/lexicon", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge Documents
// ─────────────────────────────────────────────────────────────────────────────

export type KnowledgeDocument = {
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

export async function getKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
  return apiFetch("/api/knowledge-documents", {}, 5000);
}

export async function saveKnowledgeDocuments(data: KnowledgeDocument[]): Promise<{ success: boolean }> {
  return apiFetch("/api/knowledge-documents", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function uploadKnowledgeDocument(file: File): Promise<{ success: boolean; path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileName", file.name);

  const url = `${getBaseUrl()}/api/knowledge-documents/upload`;
  const response = await fetch(url, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(err.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Voice Reports
// ─────────────────────────────────────────────────────────────────────────────

export type ConversationLog = {
  id: string;
  robot: string;
  user: string;
  question: string;
  answer: string;
  resolved: boolean;
  timestamp: string;
  timestampMs?: number;
  startedAtMs?: number;
  endedAtMs?: number;
  duration: string | number;
};

export async function getVoiceReports(): Promise<ConversationLog[]> {
  return apiFetch("/api/voice-reports", {}, 5000);
}

// ─────────────────────────────────────────────────────────────────────────────
// Scene Projects & Functions (Robbie home menu templates)
// ─────────────────────────────────────────────────────────────────────────────

export type TemplateType =
  | "THREE_CARDS"
  | "FOUR_CARDS"
  | "FIVE_CARDS"
  | "BUBBLE_LEFT"
  | "BUBBLE_BOTTOM"
  | "FUNCTIONAL_GRID";

export type TitleType = "TEXT" | "IMAGE";

export type SceneFunction = {
  id: string;
  projectId: string;
  name: string;
  icon: string;
  activationCommand: string;
  orderIndex: number;
  color: string;
  description: string;
  createdAt?: number;
  updatedAt?: number;
};

export type SceneProject = {
  id: string;
  name: string;
  titleType: TitleType;
  titleText: string;
  titleImageUrl: string;
  templateType: TemplateType;
  backgroundImageUrl: string;
  backgroundColor: string;
  isActive: boolean;
  functions?: SceneFunction[];
  createdAt?: number;
  updatedAt?: number;
};

export async function getSceneProjects(): Promise<SceneProject[]> {
  return apiFetch("/api/scene-projects");
}

export async function getActiveSceneProject(): Promise<SceneProject | null> {
  try {
    return await apiFetch("/api/scene-projects/active");
  } catch {
    return null;
  }
}

export async function getSceneProject(id: string): Promise<SceneProject> {
  return apiFetch(`/api/scene-projects/${id}`);
}

export async function createSceneProject(project: Partial<SceneProject>): Promise<SceneProject> {
  return apiFetch("/api/scene-projects", {
    method: "POST",
    body: JSON.stringify(project),
  }, 15000);
}

export async function updateSceneProject(id: string, project: Partial<SceneProject>): Promise<SceneProject> {
  return apiFetch(`/api/scene-projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(project),
  }, 15000);
}

export async function activateSceneProject(id: string): Promise<SceneProject> {
  return apiFetch(`/api/scene-projects/${id}/activate`, {
    method: "PUT",
  }, 15000);
}

export async function deleteSceneProject(id: string): Promise<void> {
  await apiFetch(`/api/scene-projects/${id}`, { method: "DELETE" });
}

export async function getSceneFunctions(projectId: string): Promise<SceneFunction[]> {
  return apiFetch(`/api/scene-projects/${projectId}/functions`);
}

export async function createSceneFunction(projectId: string, fn: Partial<SceneFunction>): Promise<SceneFunction> {
  return apiFetch(`/api/scene-projects/${projectId}/functions`, {
    method: "POST",
    body: JSON.stringify(fn),
  });
}

export async function updateSceneFunction(projectId: string, funcId: string, fn: Partial<SceneFunction>): Promise<SceneFunction> {
  return apiFetch(`/api/scene-projects/${projectId}/functions/${funcId}`, {
    method: "PUT",
    body: JSON.stringify(fn),
  });
}

export async function deleteSceneFunction(projectId: string, funcId: string): Promise<void> {
  await apiFetch(`/api/scene-projects/${projectId}/functions/${funcId}`, { method: "DELETE" });
}

export async function reorderSceneFunctions(projectId: string, order: string[]): Promise<SceneFunction[]> {
  return apiFetch(`/api/scene-projects/${projectId}/functions/reorder`, {
    method: "PUT",
    body: JSON.stringify({ order }),
  });
}

// ─── Scene Project Images ──────────────────────────────────────────────────

export type SceneImage = {
  filename: string;
  size: number;
  url: string;
  lastModified?: number;
};

export async function listSceneImages(): Promise<{ images: SceneImage[]; count: number }> {
  return apiFetch("/api/scene-projects/images");
}

export function getSceneImageUrl(filename: string): string {
  return `${getBaseUrl()}/api/scene-projects/images/${encodeURIComponent(filename)}`;
}

export async function uploadSceneImage(file: File): Promise<{ filename: string; size: number; url: string }> {
  const encodedName = encodeURIComponent(file.name);
  const url = `${getBaseUrl()}/api/scene-projects/images/${encodedName}`;
  const response = await fetch(url, {
    method: "POST",
    body: file,
    headers: { "Content-Type": "application/octet-stream" },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Upload failed" }));
    throw new Error(err.error || `HTTP ${response.status}`);
  }
  return response.json();
}

export async function deleteSceneImage(filename: string): Promise<void> {
  await apiFetch(`/api/scene-projects/images/${encodeURIComponent(filename)}`, { method: "DELETE" });
}
