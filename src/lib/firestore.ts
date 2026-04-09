import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
  DocumentData,
  QuerySnapshot,
} from "firebase/firestore";
import { db } from "./firebase";

// ─── Collection references ──────────────────────────────────────────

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

// ─── Generic CRUD helpers ───────────────────────────────────────────

export async function getCollection<T>(path: string): Promise<T[]> {
  const snap = await getDocs(collection(db, path));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
}

export async function getDocument<T>(path: string): Promise<T | null> {
  const snap = await getDoc(doc(db, path));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null;
}

export async function setDocument(path: string, data: Record<string, any>) {
  await setDoc(doc(db, path), { ...data, updatedAt: Timestamp.now() }, { merge: true });
}

export async function addDocument(collectionPath: string, id: string, data: Record<string, any>) {
  await setDoc(doc(db, collectionPath, id), { ...data, createdAt: Timestamp.now(), updatedAt: Timestamp.now() });
}

export async function updateDocument(path: string, data: Record<string, any>) {
  await updateDoc(doc(db, path), { ...data, updatedAt: Timestamp.now() });
}

export async function deleteDocument(path: string) {
  await deleteDoc(doc(db, path));
}

// ─── Real-time listener ─────────────────────────────────────────────

export function subscribeToCollection<T>(
  path: string,
  callback: (items: T[]) => void,
  orderField?: string
) {
  const q = orderField
    ? query(collection(db, path), orderBy(orderField))
    : collection(db, path);

  return onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
    callback(items);
  });
}

export function subscribeToDocument<T>(
  path: string,
  callback: (data: T | null) => void
) {
  return onSnapshot(doc(db, path), (snap) => {
    callback(snap.exists() ? ({ id: snap.id, ...snap.data() } as T) : null);
  });
}

// ─── Specific save helpers (used by pages) ──────────────────────────

export async function savePersonaConfig(data: Record<string, any>) {
  await setDocument(Collections.PERSONA, data);
}

export async function saveCompanyInfo(data: Record<string, any>) {
  await setDocument(Collections.COMPANY, data);
}

export async function saveHomeTile(id: string, data: Record<string, any>) {
  await addDocument(Collections.HOME_TILES, id, data);
}

export async function saveProduct(id: string, data: Record<string, any>) {
  await addDocument(Collections.PRODUCTS, id, data);
}

export async function saveQAPair(id: string, data: Record<string, any>) {
  await addDocument(Collections.QA_PAIRS, id, data);
}

export async function saveTourStop(id: string, data: Record<string, any>) {
  await addDocument(Collections.TOUR_STOPS, id, data);
}

export async function saveSchedule(id: string, data: Record<string, any>) {
  await addDocument(Collections.SCHEDULES, id, data);
}
