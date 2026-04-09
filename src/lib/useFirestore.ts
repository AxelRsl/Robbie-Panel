"use client";

import { useEffect, useState, useCallback } from "react";
import {
  subscribeToCollection,
  subscribeToDocument,
  addDocument,
  updateDocument,
  deleteDocument,
  setDocument,
} from "./firestore";

// ─── Hook for a Firestore collection (real-time) ────────────────────

export function useCollection<T extends { id: string }>(
  path: string,
  orderField?: string
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeToCollection<T>(path, (data) => {
      setItems(data);
      setLoading(false);
    }, orderField);
    return unsub;
  }, [path, orderField]);

  const add = useCallback(
    async (id: string, data: Omit<T, "id">) => {
      await addDocument(path, id, data as Record<string, any>);
    },
    [path]
  );

  const update = useCallback(
    async (id: string, data: Partial<T>) => {
      await updateDocument(`${path}/${id}`, data as Record<string, any>);
    },
    [path]
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteDocument(`${path}/${id}`);
    },
    [path]
  );

  return { items, loading, add, update, remove };
}

// ─── Hook for a single Firestore document (real-time) ───────────────

export function useDocument<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeToDocument<T>(path, (d) => {
      setData(d);
      setLoading(false);
    });
    return unsub;
  }, [path]);

  const save = useCallback(
    async (newData: Partial<T>) => {
      await setDocument(path, newData as Record<string, any>);
    },
    [path]
  );

  return { data, loading, save };
}
