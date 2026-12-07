import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { z } from "zod";
import { FeedSchema } from "@radar/shared";
import { apiFetch, hasSession } from "./api.ts";
import { newCompatible } from "./offline.ts";

/**
 * RF-17 / HU-10: aviso de ofertas compatibles al 100%. En vez de un servidor de push (que
 * pediría una cuenta de Firebase), el sistema despierta la app cada tanto con una tarea en
 * segundo plano, que consulta el feed y muestra una notificación local por cada oferta nueva.
 */
export const ALERT_TASK = "radar-new-compatible-jobs";
const NOTIFIED_KEY = "radar.notified-jobs";
const MAX_PER_RUN = 3;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function checkNewCompatibleJobs(): Promise<number> {
  if (!(await hasSession())) return 0;
  const feed = await apiFetch("/me/feed?limit=50&offset=0", FeedSchema);
  const raw = await AsyncStorage.getItem(NOTIFIED_KEY);
  const stored = raw === null ? null : z.array(z.number()).safeParse(JSON.parse(raw));
  const notified = new Set(stored?.success === true ? stored.data : []);
  // La primera vez solo se toma nota de lo que ya había: se avisa de lo que aparezca después.
  const fresh = raw === null ? [] : newCompatible(feed.items, notified);
  for (const item of fresh.slice(0, MAX_PER_RUN)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Oferta compatible al 100%", body: `${item.job.title} · vía ${item.job.source.name}`, data: { url: item.job.originalUrl } },
      trigger: null,
    });
  }
  for (const item of feed.items) if (item.coverage === 100) notified.add(item.job.id);
  await AsyncStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified]));
  return fresh.length;
}

// Se define al cargar el módulo (no dentro de un componente), como pide expo-task-manager.
TaskManager.defineTask(ALERT_TASK, async () => {
  try {
    await checkNewCompatibleJobs();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

async function askPermission(): Promise<boolean> {
  // En Android 13+ el pedido de permiso solo aparece si ya existe un canal.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("ofertas", { name: "Ofertas compatibles", importance: Notifications.AndroidImportance.DEFAULT });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export function useAlerts() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void TaskManager.isTaskRegisteredAsync(ALERT_TASK).then(setEnabled).catch(() => setEnabled(false));
  }, []);

  const toggle = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      if (enabled) {
        await BackgroundTask.unregisterTaskAsync(ALERT_TASK);
        setEnabled(false);
      } else {
        if (!(await askPermission())) throw new Error("Sin permiso de notificaciones: activalo en los ajustes del teléfono.");
        await BackgroundTask.registerTaskAsync(ALERT_TASK, { minimumInterval: 60 });
        await checkNewCompatibleJobs();
        setEnabled(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cambiar los avisos.");
    } finally {
      setBusy(false);
    }
  }, [enabled]);

  return { enabled, busy, error, toggle };
}
