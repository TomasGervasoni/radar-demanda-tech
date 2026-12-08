import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { useCallback, useEffect, useState } from "react";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import { describeError } from "../components/ErrorBox.tsx";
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
const PREF_KEY = "radar.alerts-enabled";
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

/** La preferencia se guarda en el teléfono: el interruptor queda como lo dejaste aunque cierres la app. */
export const alertsPreference = async (): Promise<boolean> => (await AsyncStorage.getItem(PREF_KEY)) === "1";

/** Expo Go no permite tareas en segundo plano: ahí se avisa al abrir o actualizar la app; en segundo plano, con el APK. */
export const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
export const EXPO_GO_NOTE = "En Expo Go te avisamos cuando abrís o actualizás la app. En segundo plano funciona con la app instalada (APK).";

export function useAlerts() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  useEffect(() => {
    void alertsPreference().then(setEnabled).catch(() => setEnabled(false));
  }, []);

  const toggle = useCallback(async () => {
    setError(null);
    setErrorDetail(null);
    setBusy(true);
    try {
      if (enabled) {
        if (!IN_EXPO_GO && (await TaskManager.isTaskRegisteredAsync(ALERT_TASK))) await BackgroundTask.unregisterTaskAsync(ALERT_TASK);
        await AsyncStorage.setItem(PREF_KEY, "0");
        setEnabled(false);
      } else {
        if (!(await askPermission())) throw new Error("Sin permiso de notificaciones: activalo en los ajustes del teléfono.");
        // En Expo Go no hay segundo plano: se avisa al abrir/actualizar la app. En el APK, además, una tarea periódica.
        if (!IN_EXPO_GO) await BackgroundTask.registerTaskAsync(ALERT_TASK, { minimumInterval: 60 });
        await AsyncStorage.setItem(PREF_KEY, "1");
        setEnabled(true);
        await checkNewCompatibleJobs();
      }
    } catch (err) {
      const described = describeError(err);
      setError(described.message === "" ? "No pudimos cambiar los avisos." : `No pudimos cambiar los avisos. ${described.message}`);
      setErrorDetail(described.detail);
      setEnabled(await alertsPreference().catch(() => false)); // refleja el estado real
    } finally {
      setBusy(false);
    }
  }, [enabled]);

  return { enabled, busy, error, errorDetail, toggle };
}
