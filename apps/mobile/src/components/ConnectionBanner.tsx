import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSyncExternalStore } from "react";
import { isReconnecting, subscribeReconnecting } from "@/lib/api";
import { useConnection } from "@/lib/connection";
import { colors } from "./theme";

/** Siempre a la vista: si hay conexión, si hay cambios esperando y cuándo se sincronizó. */
export function ConnectionBanner() {
  const { online, pending, syncing, lastSync } = useConnection();
  const reconnecting = useSyncExternalStore(subscribeReconnecting, isReconnecting);
  if (online && reconnecting) {
    return (
      <View style={[styles.bar, styles.syncing]} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.warning} />
        <Text style={styles.text}>Reconectando con el servidor…</Text>
      </View>
    );
  }
  if (online && pending === 0 && !syncing) {
    if (lastSync === null) return null;
    return <Text style={styles.ok} accessibilityLiveRegion="polite">Sincronizado a las {lastSync.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</Text>;
  }
  return (
    <View style={[styles.bar, online ? styles.syncing : styles.offline]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {syncing && <ActivityIndicator size="small" color={colors.warning} />}
      <Text style={styles.text}>
        {!online
          ? `Sin conexión: mostrando lo último guardado.${pending > 0 ? ` ${pending} cambio(s) se enviarán al volver la red.` : ""}`
          : syncing ? `Sincronizando ${pending} cambio(s)…` : `${pending} cambio(s) esperando para enviarse.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  offline: { backgroundColor: "#fee2e2" },
  syncing: { backgroundColor: colors.warningSoft },
  text: { flex: 1, fontSize: 13, color: colors.text },
  ok: { fontSize: 12, color: colors.muted, paddingHorizontal: 16, paddingTop: 6 },
});
