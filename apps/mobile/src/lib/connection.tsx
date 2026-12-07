import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNetworkState } from "expo-network";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { TrackingStatus } from "@radar/shared";
import { apiFetch, ApiError, OkSchema } from "./api.ts";
import { enqueue, flushQueue, readQueue, type TrackingChange } from "./offline.ts";

/**
 * Estado de conexión y sincronización (Nielsen: visibilidad del estado). Si no hay red, el
 * seguimiento se guarda en una cola y se envía solo al volver la conexión.
 */
interface Connection {
  online: boolean;
  pending: number;
  syncing: boolean;
  lastSync: Date | null;
  track(jobId: number, status: TrackingStatus | null): Promise<"sent" | "queued">;
}

const ConnectionContext = createContext<Connection | null>(null);
const isNetworkError = (error: unknown) => error instanceof ApiError && error.status === 0;
const send = (change: TrackingChange) =>
  apiFetch(`/me/tracking/${change.jobId}`, OkSchema, { method: "PUT", body: JSON.stringify({ status: change.status }) }).then(() => undefined);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const network = useNetworkState();
  // undefined = todavía no se sabe: se asume conectado hasta que el sistema diga lo contrario.
  const online = network.isInternetReachable ?? network.isConnected ?? true;
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  useEffect(() => {
    void readQueue(AsyncStorage).then((q) => setPending(q.length));
  }, []);

  useEffect(() => {
    if (!online || pending === 0) return;
    setSyncing(true);
    flushQueue(AsyncStorage, send, isNetworkError)
      .then((result) => {
        setPending(result.pending);
        if (result.pending === 0) setLastSync(new Date());
      })
      .finally(() => setSyncing(false));
  }, [online, pending]);

  const track = useCallback(async (jobId: number, status: TrackingStatus | null) => {
    try {
      if (!online) throw new ApiError("Sin conexión", 0);
      await send({ jobId, status });
      setLastSync(new Date());
      return "sent" as const;
    } catch (error) {
      if (!isNetworkError(error)) throw error;
      setPending(await enqueue(AsyncStorage, { jobId, status }));
      return "queued" as const;
    }
  }, [online]);

  const value = useMemo(() => ({ online, pending, syncing, lastSync, track }), [online, pending, syncing, lastSync, track]);
  return <ConnectionContext value={value}>{children}</ConnectionContext>;
}

export function useConnection(): Connection {
  const connection = useContext(ConnectionContext);
  if (connection === null) throw new Error("useConnection tiene que usarse dentro de ConnectionProvider");
  return connection;
}
