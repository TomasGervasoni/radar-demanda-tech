import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform, ToastAndroid } from "react-native";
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

/** Expo Go no permite tareas en segundo plano ni trae todos los módulos nativos de notificaciones. */
// Se detecta de varias formas porque Expo Go cambió cómo se identifica entre versiones del SDK. En el APK instalado no hay
// hostUri (no hay servidor de desarrollo), así que ahí da false.
export const IN_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Constants.appOwnership === "expo" ||
  (Constants.expoConfig?.hostUri !== undefined && Constants.expoConfig.hostUri !== "");

// Los módulos nativos de avisos se cargan solo en la app instalada (APK). Importarlos arriba rompía Expo Go entero
// ("Cannot find native module 'ExpoApplication'"). En Expo Go el aviso es un cartel dentro de la app.
type NotificationsModule = typeof import("expo-notifications");
type BackgroundTaskModule = typeof import("expo-background-task");
type TaskManagerModule = typeof import("expo-task-manager");
const native = () =>
  IN_EXPO_GO
    ? null
    : {
        Notifications: require("expo-notifications") as NotificationsModule,
        BackgroundTask: require("expo-background-task") as BackgroundTaskModule,
        TaskManager: require("expo-task-manager") as TaskManagerModule,
      };
const NOTIFIED_KEY = "radar.notified-jobs";
const PREF_KEY = "radar.alerts-enabled";

native()?.Notifications.setNotificationHandler({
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
  const modules = native();
  // Un solo aviso resumen por chequeo (nada de una notificación por oferta ni en cola).
  if (fresh.length > 0) {
    const first = fresh[0];
    const title = fresh.length === 1 ? "Oferta nueva al 100%" : `Tenés ${fresh.length} ofertas nuevas al 100%`;
    const body = fresh.length === 1 && first !== undefined ? `${first.job.title} · vía ${first.job.source.name}` : "Abrí Ofertas para verlas.";
    if (modules === null) {
      // Expo Go no trae las notificaciones del sistema: mensaje breve que no bloquea (el globo de Ofertas queda).
      if (Platform.OS === "android") ToastAndroid.show(`${title}`, ToastAndroid.SHORT);
    } else {
      // Mismo identificador: la notificación nueva reemplaza a la anterior en vez de apilarse.
      await modules.Notifications.scheduleNotificationAsync({
        identifier: "ofertas-100",
        content: { title, body, data: { url: fresh.length === 1 && first !== undefined ? first.job.originalUrl : null } },
        trigger: null,
      });
    }
  }
  for (const item of feed.items) if (item.coverage === 100) notified.add(item.job.id);
  await AsyncStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified]));
  return fresh.length;
}

// Se define al cargar el módulo (no dentro de un componente), como pide expo-task-manager.
const modulesAtLoad = native();
modulesAtLoad?.TaskManager.defineTask(ALERT_TASK, async () => {
  try {
    await checkNewCompatibleJobs();
    return modulesAtLoad.BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return modulesAtLoad.BackgroundTask.BackgroundTaskResult.Failed;
  }
});

async function askPermission(): Promise<boolean> {
  const modules = native();
  if (modules === null) return true; // Expo Go: el aviso es un mensaje breve dentro de la app, no pide permiso
  const { Notifications } = modules;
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

export const EXPO_GO_NOTE = "En Expo Go te avisamos con un mensaje breve al abrir o actualizar la app. En segundo plano funciona con la app instalada (APK).";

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
        const modules = native();
        if (modules !== null && (await modules.TaskManager.isTaskRegisteredAsync(ALERT_TASK))) await modules.BackgroundTask.unregisterTaskAsync(ALERT_TASK);
        await AsyncStorage.setItem(PREF_KEY, "0");
        setEnabled(false);
      } else {
        if (!(await askPermission())) throw new Error("Sin permiso de notificaciones: activalo en los ajustes del teléfono.");
        // En Expo Go no hay segundo plano: se avisa al abrir/actualizar la app. En el APK, además, una tarea periódica.
        await native()?.BackgroundTask.registerTaskAsync(ALERT_TASK, { minimumInterval: 60 });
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
