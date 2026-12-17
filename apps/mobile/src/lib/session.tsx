import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MeSchema, type Me, type Sector } from "@radar/shared";
import { apiFetch, ApiError, AuthResponseSchema, clearTokens, hasSession, OkSchema, saveTokens } from "./api.ts";

/** Estado de la sesión compartido por todas las pantallas (patrón Context de React). */
interface Session {
  user: Me | null;
  loading: boolean;
  login(email: string, password: string, sector: Sector): Promise<void>;
  register(email: string, password: string, sector: Sector): Promise<void>;
  logout(): Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (await hasSession()) setUser(await apiFetch("/me", MeSchema));
      } catch (error) {
        // Sin conexión se conserva la sesión guardada; solo un 401 la invalida.
        if (error instanceof ApiError && error.status === 401) await clearTokens();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const authenticate = useCallback(async (mode: "login" | "register", email: string, password: string, sector: Sector) => {
    try {
      const body = await apiFetch(`/auth/${mode}`, AuthResponseSchema, { method: "POST", body: JSON.stringify({ email, password, sector }) });
      await saveTokens(body.accessToken, body.refreshToken);
      setUser(body.user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) throw new Error("Ese email ya tiene cuenta. Probá ingresar.");
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await apiFetch("/auth/logout", OkSchema, { method: "POST" }).catch(() => undefined);
    await clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<Session>(() => ({
    user,
    loading,
    login: (email, password, sector) => authenticate("login", email, password, sector),
    register: (email, password, sector) => authenticate("register", email, password, sector),
    logout,
  }), [user, loading, authenticate, logout]);

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (session === null) throw new Error("useSession tiene que usarse dentro de SessionProvider");
  return session;
}
