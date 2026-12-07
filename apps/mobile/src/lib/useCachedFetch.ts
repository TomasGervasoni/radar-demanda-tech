import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./api.ts";
import { describeError } from "../components/ErrorBox.tsx";
import { readCache, saveCache } from "./offline.ts";

/**
 * Muestra primero la copia guardada (instantánea y sin red) y después la actualiza desde la API.
 * Devuelve también de cuándo es el dato, para mostrarlo en pantalla.
 */
export function useCachedFetch<T>(path: string | null, schema: { parse(data: unknown): T }) {
  const [data, setData] = useState<T | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(path !== null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (path === null) return;
    setLoading(true);
    setError(null);
    setErrorDetail(null);
    try {
      const fresh = await apiFetch(path, schema);
      setData(fresh);
      setSavedAt(new Date().toISOString());
      await saveCache(AsyncStorage, path, fresh);
    } catch (err) {
      const described = describeError(err);
      setError(described.message);
      setErrorDetail(described.detail);
    } finally {
      setLoading(false);
    }
  }, [path, schema]);

  useEffect(() => {
    if (path === null) {
      setData(null);
      return;
    }
    void (async () => {
      const cached = await readCache(AsyncStorage, path, schema);
      if (cached !== null) {
        setData(cached.data);
        setSavedAt(cached.savedAt);
      }
      await reload();
    })();
  }, [path, schema, reload]);

  return { data, setData, savedAt, loading, error, errorDetail, reload };
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
