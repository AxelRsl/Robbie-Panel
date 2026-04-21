"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import * as api from "./robotApi";
import { getCached, setCached } from "./apiCache";

// ─────────────────────────────────────────────────────────────────────────────
// Generic hook for collections with polling
// ─────────────────────────────────────────────────────────────────────────────

type UseCollectionOptions = {
  pollInterval?: number; // ms, 0 to disable polling
};

export function useProducts(options: UseCollectionOptions = {}) {
  const { pollInterval = 0 } = options;
  const [items, setItems] = useState<api.Product[]>(() => getCached<api.Product[]>("products") || []);
  const [loading, setLoading] = useState(!getCached("products"));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getProducts();
      setItems(data);
      setCached("products", data);
      setError(null);
    } catch (e: any) {
      if (!getCached("products")) setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    if (pollInterval > 0) {
      const interval = setInterval(refresh, pollInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, pollInterval]);

  const add = useCallback(async (product: Omit<api.Product, "id" | "createdAt" | "updatedAt">) => {
    const created = await api.createProduct(product);
    setItems((prev) => [...prev, created]);
    return created;
  }, []);

  const update = useCallback(async (id: string, data: Partial<api.Product>) => {
    const updated = await api.updateProduct(id, data);
    setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteProduct(id);
    setItems((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return { items, loading, error, refresh, add, update, remove };
}

export function useMaps(options: UseCollectionOptions = {}) {
  const { pollInterval = 0 } = options;
  const [items, setItems] = useState<api.RobotMap[]>(() => getCached<api.RobotMap[]>("maps") || []);
  const [loading, setLoading] = useState(!getCached("maps"));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getMaps();
      setItems(data);
      setCached("maps", data);
      setError(null);
    } catch (e: any) {
      if (!getCached("maps")) setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    if (pollInterval > 0) {
      const interval = setInterval(refresh, pollInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, pollInterval]);

  const add = useCallback(async (map: Omit<api.RobotMap, "id" | "createdAt" | "updatedAt">) => {
    const created = await api.createMap(map);
    setItems((prev) => [...prev, created]);
    return created;
  }, []);

  const update = useCallback(async (id: string, data: Partial<api.RobotMap>) => {
    const updated = await api.updateMap(id, data);
    setItems((prev) => prev.map((m) => (m.id === id ? updated : m)));
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteMap(id);
    setItems((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const activate = useCallback(async (id: string) => {
    await api.activateMap(id);
    setItems((prev) =>
      prev.map((m) => ({ ...m, isActive: m.id === id }))
    );
  }, []);

  return { items, loading, error, refresh, add, update, remove, activate };
}

export function useTourStops(options: UseCollectionOptions = {}) {
  const { pollInterval = 0 } = options;
  const [items, setItems] = useState<api.TourStop[]>(() => getCached<api.TourStop[]>("tourStops") || []);
  const [loading, setLoading] = useState(!getCached("tourStops"));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getTourStops();
      setItems(data);
      setCached("tourStops", data);
      setError(null);
    } catch (e: any) {
      if (!getCached("tourStops")) setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    if (pollInterval > 0) {
      const interval = setInterval(refresh, pollInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, pollInterval]);

  const add = useCallback(async (stop: Omit<api.TourStop, "id" | "createdAt" | "updatedAt">) => {
    const created = await api.createTourStop(stop);
    setItems((prev) => [...prev, created]);
    return created;
  }, []);

  const update = useCallback(async (id: string, data: Partial<api.TourStop>) => {
    const updated = await api.updateTourStop(id, data);
    setItems((prev) => prev.map((s) => (s.id === id ? updated : s)));
    return updated;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.deleteTourStop(id);
    setItems((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return { items, loading, error, refresh, add, update, remove };
}

// ─────────────────────────────────────────────────────────────────────────────
// Config hooks
// ─────────────────────────────────────────────────────────────────────────────

export function usePersonaConfig() {
  const [data, setData] = useState<api.PersonaConfig | null>(() => getCached<api.PersonaConfig>("personaConfig") || null);
  const [loading, setLoading] = useState(!getCached("personaConfig"));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const config = await api.getPersonaConfig();
      setData(config);
      setCached("personaConfig", config);
      setError(null);
    } catch (e: any) {
      if (!getCached("personaConfig")) setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (config: api.PersonaConfig) => {
    await api.savePersonaConfig(config);
    setData(config);
  }, []);

  return { data, loading, error, refresh, save };
}

export function useCompanyConfig() {
  const [data, setData] = useState<api.CompanyConfig | null>(() => getCached<api.CompanyConfig>("companyConfig") || null);
  const [loading, setLoading] = useState(!getCached("companyConfig"));
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const config = await api.getCompanyConfig();
      setData(config);
      setCached("companyConfig", config);
      setError(null);
    } catch (e: any) {
      if (!getCached("companyConfig")) setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (config: api.CompanyConfig) => {
    await api.saveCompanyConfig(config);
    setData(config);
  }, []);

  return { data, loading, error, refresh, save };
}

// ─────────────────────────────────────────────────────────────────────────────
// Connection status hook
// ─────────────────────────────────────────────────────────────────────────────

// Module-level state survives page navigations (component re-mounts)
let _lastConnected = false;
let _lastRobotInfo: { server: string; version: string; productCount: number } | null = null;
let _failCount = 0;

// Subscribers for cross-component connection state updates
const _listeners = new Set<() => void>();
const _notifyListeners = () => _listeners.forEach((l) => l());

// External setter — lets other pages (e.g., settings) push a successful connection
export function setConnectionState(
  connected: boolean,
  info: { server: string; version: string; productCount: number } | null
) {
  _lastConnected = connected;
  _lastRobotInfo = info;
  _failCount = 0;
  _notifyListeners();
}

export function useRobotConnection() {
  const [connected, setConnected] = useState(_lastConnected);
  const [checking, setChecking] = useState(!_lastConnected);
  const [robotInfo, setRobotInfo] = useState<{
    server: string;
    version: string;
    productCount: number;
  } | null>(_lastRobotInfo);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const health = await api.checkHealth();
      const isOk = health.status === "ok";
      _lastConnected = isOk;
      _lastRobotInfo = {
        server: health.server,
        version: health.version,
        productCount: health.productCount,
      };
      _failCount = 0;
      setConnected(isOk);
      setRobotInfo(_lastRobotInfo);
    } catch {
      _failCount++;
      // Only mark offline after 2 consecutive failures
      if (_failCount >= 2) {
        _lastConnected = false;
        _lastRobotInfo = null;
        setConnected(false);
        setRobotInfo(null);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    // Only check if we don't already have a recent connected state
    if (!_lastConnected) check();
    const interval = setInterval(check, 15000);

    // Listen for external state updates (e.g., from settings page)
    const onExternalUpdate = () => {
      setConnected(_lastConnected);
      setRobotInfo(_lastRobotInfo);
      setChecking(false);
    };
    _listeners.add(onExternalUpdate);

    // Auto-reconnect when browser regains network
    const onOnline = () => {
      _failCount = 0;
      check();
    };
    window.addEventListener("online", onOnline);

    // Also re-check when tab becomes visible again
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        check();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(interval);
      _listeners.delete(onExternalUpdate);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  return { connected, checking, robotInfo, check };
}
