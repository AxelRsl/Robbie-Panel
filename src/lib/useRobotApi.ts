"use client";

import { useEffect, useState, useCallback } from "react";
import * as api from "./robotApi";

// ─────────────────────────────────────────────────────────────────────────────
// Generic hook for collections with polling
// ─────────────────────────────────────────────────────────────────────────────

type UseCollectionOptions = {
  pollInterval?: number; // ms, 0 to disable polling
};

export function useProducts(options: UseCollectionOptions = {}) {
  const { pollInterval = 5000 } = options;
  const [items, setItems] = useState<api.Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getProducts();
      setItems(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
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
  const { pollInterval = 5000 } = options;
  const [items, setItems] = useState<api.RobotMap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getMaps();
      setItems(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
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
  const { pollInterval = 5000 } = options;
  const [items, setItems] = useState<api.TourStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getTourStops();
      setItems(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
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
  const [data, setData] = useState<api.PersonaConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const config = await api.getPersonaConfig();
      setData(config);
      setError(null);
    } catch (e: any) {
      setError(e.message);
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
  const [data, setData] = useState<api.CompanyConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const config = await api.getCompanyConfig();
      setData(config);
      setError(null);
    } catch (e: any) {
      setError(e.message);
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

export function useRobotConnection() {
  const [connected, setConnected] = useState(false);
  const [checking, setChecking] = useState(true);
  const [robotInfo, setRobotInfo] = useState<{
    server: string;
    version: string;
    productCount: number;
  } | null>(null);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const health = await api.checkHealth();
      setConnected(health.status === "ok");
      setRobotInfo({
        server: health.server,
        version: health.version,
        productCount: health.productCount,
      });
    } catch {
      setConnected(false);
      setRobotInfo(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    check();
    const interval = setInterval(check, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [check]);

  return { connected, checking, robotInfo, check };
}
