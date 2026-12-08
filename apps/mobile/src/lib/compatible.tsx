import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { FeedSchema } from "@radar/shared";
import { alertsPreference, checkNewCompatibleJobs } from "./alerts.ts";
import { apiFetch } from "./api.ts";
import { useSession } from "./session.tsx";

/**
 * Cantidad de ofertas compatibles al 100% (globo de la pestaña Ofertas). Se actualiza al abrir la app, al volver
 * a ella y cada 5 minutos con la app abierta; si los avisos están activados, de paso avisa de las nuevas.
 */
interface Compatible {
  count: number;
  setCount(n: number): void;
  refresh(): Promise<void>;
}

const CompatibleContext = createContext<Compatible | null>(null);

export function CompatibleProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (user === null) {
      setCount(0);
      return;
    }
    try {
      const feed = await apiFetch("/me/feed?limit=1&offset=0", FeedSchema);
      setCount(feed.compatible);
      if (await alertsPreference()) await checkNewCompatibleJobs();
    } catch {
      // sin conexión: se conserva el último número
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 5 * 60 * 1000);
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") void refresh(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [refresh]);

  const value = useMemo(() => ({ count, setCount, refresh }), [count, refresh]);
  return <CompatibleContext.Provider value={value}>{children}</CompatibleContext.Provider>;
}

export function useCompatible(): Compatible {
  const ctx = useContext(CompatibleContext);
  if (ctx === null) throw new Error("useCompatible va dentro de <CompatibleProvider>");
  return ctx;
}
