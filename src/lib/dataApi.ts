/**
 * API de datos - Capa de compatibilidad
 * 
 * Este archivo proporciona funciones similares a las de Firestore
 * pero usando la API REST del robot.
 * 
 * Esto permite una migración gradual de las páginas.
 */

import * as robotApi from "./robotApi";

// ─────────────────────────────────────────────────────────────────────────────
// Collections (para compatibilidad con código existente)
// ─────────────────────────────────────────────────────────────────────────────

export const Collections = {
  ROBOTS: "robots",
  PERSONA: "config/persona",
  HOME_TILES: "homeTiles",
  PRODUCTS: "products",
  QA_PAIRS: "qaPairs",
  KNOWLEDGE_DOCUMENTS: "knowledgeDocuments",
  CUSTOM_LEXICON: "customLexicon",
  KNOWLEDGE_SOURCES: "knowledgeSources",
  KNOWLEDGE_URL_APPS: "knowledgeUrlApps",
  TOUR_STOPS: "tourStops",
  TOUR_ROUTES: "tourRoutes",
  ROBOT_MAPS: "robotMaps",
  SCHEDULES: "schedules",
  USERS: "users",
  VOICE_LOGS: "voiceLogs",
  COMPANY: "config/company",
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Generic CRUD helpers (compatible con la API anterior)
// ─────────────────────────────────────────────────────────────────────────────

export async function getCollection<T>(path: string): Promise<T[]> {
  // Map collection paths to API endpoints
  if (path === Collections.PRODUCTS || path === "products") {
    return robotApi.getProducts() as Promise<T[]>;
  }
  if (path === Collections.ROBOT_MAPS || path === "robotMaps" || path === "maps") {
    return robotApi.getMaps() as Promise<T[]>;
  }
  if (path === Collections.TOUR_STOPS || path === "tourStops" || path === "tour-stops") {
    return robotApi.getTourStops() as Promise<T[]>;
  }
  // For other collections, return empty array (not implemented yet)
  console.warn(`Collection ${path} not implemented in Robot API`);
  return [];
}

export async function getDocument<T>(path: string): Promise<T | null> {
  const parts = path.split("/");
  if (parts.length < 2) return null;
  
  const collection = parts[0];
  const id = parts[1];
  
  if (collection === "products") {
    return robotApi.getProduct(id) as Promise<T>;
  }
  if (collection === "maps" || collection === "robotMaps") {
    return robotApi.getMap(id) as Promise<T>;
  }
  if (collection === "tour-stops" || collection === "tourStops") {
    return robotApi.getTourStop(id) as Promise<T>;
  }
  if (collection === "config") {
    const value = await robotApi.getConfigValue(id);
    if (!value) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return { value } as T;
    }
  }
  
  console.warn(`Document ${path} not implemented in Robot API`);
  return null;
}

export async function setDocument(path: string, data: Record<string, any>) {
  const parts = path.split("/");
  if (parts.length < 2) return;
  
  const collection = parts[0];
  const id = parts[1];
  
  if (collection === "config") {
    await robotApi.setConfigValue(id, JSON.stringify(data));
    return;
  }
  
  console.warn(`setDocument for ${path} not implemented`);
}

export async function addDocument(collectionPath: string, id: string, data: Record<string, any>) {
  if (collectionPath === Collections.PRODUCTS || collectionPath === "products") {
    await robotApi.createProduct({ ...data, id } as any);
    return;
  }
  if (collectionPath === Collections.ROBOT_MAPS || collectionPath === "maps") {
    await robotApi.createMap({ ...data, id } as any);
    return;
  }
  if (collectionPath === Collections.TOUR_STOPS || collectionPath === "tour-stops") {
    await robotApi.createTourStop({ ...data, id } as any);
    return;
  }
  
  console.warn(`addDocument for ${collectionPath} not implemented`);
}

export async function updateDocument(path: string, data: Record<string, any>) {
  const parts = path.split("/");
  if (parts.length < 2) return;
  
  const collection = parts[0];
  const id = parts[1];
  
  if (collection === "products" || collection === Collections.PRODUCTS) {
    await robotApi.updateProduct(id, data as any);
    return;
  }
  if (collection === "maps" || collection === "robotMaps") {
    await robotApi.updateMap(id, data as any);
    return;
  }
  if (collection === "tour-stops" || collection === "tourStops") {
    await robotApi.updateTourStop(id, data as any);
    return;
  }
  
  console.warn(`updateDocument for ${path} not implemented`);
}

export async function deleteDocument(path: string) {
  const parts = path.split("/");
  if (parts.length < 2) return;
  
  const collection = parts[0];
  const id = parts[1];
  
  if (collection === "products" || collection === Collections.PRODUCTS) {
    await robotApi.deleteProduct(id);
    return;
  }
  if (collection === "maps" || collection === "robotMaps") {
    await robotApi.deleteMap(id);
    return;
  }
  if (collection === "tour-stops" || collection === "tourStops") {
    await robotApi.deleteTourStop(id);
    return;
  }
  
  console.warn(`deleteDocument for ${path} not implemented`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Subscription stubs (polling-based since we don't have real-time)
// ─────────────────────────────────────────────────────────────────────────────

export function subscribeToCollection<T>(
  path: string,
  callback: (items: T[]) => void,
  _orderField?: string
): () => void {
  let active = true;
  
  const poll = async () => {
    if (!active) return;
    try {
      const items = await getCollection<T>(path);
      if (active) callback(items);
    } catch (e) {
      console.error(`Error polling ${path}:`, e);
    }
  };
  
  // Initial fetch
  poll();
  
  // Poll every 30 seconds (robot has limited HTTP capacity)
  const interval = setInterval(poll, 30000);
  
  return () => {
    active = false;
    clearInterval(interval);
  };
}

export function subscribeToDocument<T>(
  path: string,
  callback: (data: T | null) => void
): () => void {
  let active = true;
  
  const poll = async () => {
    if (!active) return;
    try {
      const data = await getDocument<T>(path);
      if (active) callback(data);
    } catch (e) {
      console.error(`Error polling ${path}:`, e);
    }
  };
  
  // Initial fetch
  poll();
  
  // Poll every 30 seconds (robot has limited HTTP capacity)
  const interval = setInterval(poll, 30000);
  
  return () => {
    active = false;
    clearInterval(interval);
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Specific save helpers (compatible con la API anterior)
// ─────────────────────────────────────────────────────────────────────────────

export async function savePersonaConfig(data: Record<string, any>) {
  await robotApi.setConfigValue("persona", JSON.stringify(data));
}

export async function saveCompanyInfo(data: Record<string, any>) {
  await robotApi.setConfigValue("company", JSON.stringify(data));
}

export async function saveHomeTile(id: string, data: Record<string, any>) {
  await robotApi.setConfigValue(`homeTile_${id}`, JSON.stringify(data));
}

export async function saveProduct(id: string, data: Record<string, any>) {
  const existing = await robotApi.getProduct(id).catch(() => null);
  if (existing) {
    await robotApi.updateProduct(id, data as any);
  } else {
    await robotApi.createProduct({ ...data, id } as any);
  }
}

export async function saveQAPair(id: string, data: Record<string, any>) {
  await robotApi.setConfigValue(`qa_${id}`, JSON.stringify(data));
}

export async function saveTourStop(id: string, data: Record<string, any>) {
  const existing = await robotApi.getTourStop(id).catch(() => null);
  if (existing) {
    await robotApi.updateTourStop(id, data as any);
  } else {
    await robotApi.createTourStop({ ...data, id } as any);
  }
}

export async function saveSchedule(id: string, data: Record<string, any>) {
  await robotApi.setConfigValue(`schedule_${id}`, JSON.stringify(data));
}
