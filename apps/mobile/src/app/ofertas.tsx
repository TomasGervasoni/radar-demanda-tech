import { DonateFooter } from "@/components/DonateFooter";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { FeedSchema, type FeedItem, type TrackingStatus } from "@radar/shared";
import { ApplyTools } from "@/components/ApplyTools";
import { ErrorBox } from "@/components/ErrorBox";
import { colors, common } from "@/components/theme";
import { useCompatible } from "@/lib/compatible";
import { useConnection } from "@/lib/connection";
import { useSession } from "@/lib/session";
import { formatDate, useCachedFetch } from "@/lib/useCachedFetch";

const ACTIONS: { status: TrackingStatus; label: string }[] = [
  { status: "favorite", label: "Favorita" },
  { status: "applied", label: "Postulé" },
  { status: "discarded", label: "Descartar" },
];

const FILTERS: { value: TrackingStatus | null; label: string }[] = [
  { value: null, label: "Todas" },
  { value: "applied", label: "Postuladas" },
  { value: "favorite", label: "Favoritas" },
  { value: "discarded", label: "Descartadas" },
];

/** Feed: primero las ofertas recomendadas; las demás muestran qué requisito indispensable falta. */
export default function OffersScreen() {
  const { user } = useSession();
  const { track } = useConnection();
  const [filter, setFilter] = useState<TrackingStatus | null>(null);
  const [hideEnglish, setHideEnglish] = useState(false);
  const feed = useCachedFetch(user === null ? null : `/me/feed?limit=50&offset=0${filter === null ? "" : `&status=${filter}`}`, FeedSchema);
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { setCount } = useCompatible();
  useEffect(() => { if (feed.data !== null) setCount(feed.data.compatible); }, [feed.data, setCount]);

  if (user === null) {
    return <View style={[common.screen, common.content]}><Text style={common.muted}>Ingresá desde la pestaña Cuenta para ver ofertas compatibles con tu perfil.</Text></View>;
  }

  const onTrack = async (item: FeedItem, status: TrackingStatus) => {
    const next = item.tracking === status ? null : status;
    setSaving(`${item.job.id}:${status}`);
    setNotice(null);
    try {
      const result = await track(item.job.id, next);
      feed.setData((prev) => prev === null ? prev : {
        ...prev,
        items: (next === "discarded" && filter !== "discarded") || (filter !== null && next !== filter) ? prev.items.filter((i) => i.job.id !== item.job.id) : prev.items.map((i) => (i.job.id === item.job.id ? { ...i, tracking: next } : i)),
      });
      setNotice(result === "queued" ? "Guardado en el teléfono: se envía al volver la conexión." : "Guardado ✓");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "No pudimos guardar.");
    } finally {
      setSaving(null);
    }
  };

  const data = feed.data;
  return (
    <FlatList
      style={common.screen}
      contentContainerStyle={common.content}
      data={(data?.items ?? []).filter((i) => !(hideEnglish && i.requiresEnglish))}
      keyExtractor={(item) => String(item.job.id)}
      refreshControl={<RefreshControl refreshing={feed.loading} onRefresh={() => void feed.reload()} />}
      ListFooterComponent={<DonateFooter />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <ApplyTools onImported={() => void feed.reload()} />
          <View style={styles.row}>
            {FILTERS.map((f) => (
              <Pressable key={f.label} onPress={() => setFilter(f.value)} accessibilityRole="button" accessibilityState={{ selected: filter === f.value }}
                style={[styles.chip, filter === f.value && styles.chipActive]}>
                <Text style={[styles.chipText, filter === f.value && styles.actionTextActive]}>{f.label}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setHideEnglish((v) => !v)} accessibilityRole="button" accessibilityState={{ selected: hideEnglish }}
              style={[styles.chip, styles.chipEnglish, hideEnglish && styles.chipEnglishActive]}>
              <Text style={[styles.chipText, hideEnglish && styles.actionTextActive]}>Ocultar las que piden inglés</Text>
            </Pressable>
          </View>
          <Text style={common.title} accessibilityRole="header">Ofertas para vos</Text>
          {data !== null && <Text style={common.muted}>{data.compatible} recomendadas · {data.almost} no recomendadas{feed.savedAt !== null ? ` · ${formatDate(feed.savedAt)}` : ""}</Text>}
          {data === null && feed.loading && <><View style={common.skeleton} /><View style={common.skeleton} /></>}
          {feed.error !== null && <ErrorBox message={feed.error} detail={feed.errorDetail} />}
          {notice !== null && <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text>}
          {data !== null && !data.hasCompetencies && <Text style={common.muted}>Cargá tus competencias en la web para ver ofertas compatibles.</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <View style={common.card}>
          <View style={styles.row}>
            <Text style={[styles.badge, item.coverage === 100 ? styles.badgeOk : styles.badgeAlmost]}>
              {item.coverage === 100 ? "✓ Cumplís lo indispensable" : "No recomendada"}
            </Text>
            {item.requiresEnglish && <Text style={[styles.badge, styles.badgeEnglish]}>Pide inglés</Text>}
          </View>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(item.job.originalUrl)}>
            <Text style={styles.jobTitle}>{item.job.title}</Text>
          </Pressable>
          <Text style={common.muted}>{item.job.company ?? "Empresa sin nombre"} · vía {item.job.source.name}</Text>
          {item.coverage !== 100 && item.missing.length > 0 && <Text style={styles.missing}>Te falta (indispensable): {item.missing.join(", ")}</Text>}
          <Text style={common.muted}>
            {item.notCompared.length > 0
              ? `Se compara solo por palabras clave. Revisá en la oferta: ${item.notCompared.join(", ")}.`
              : "Se compara solo por palabras clave."}
          </Text>
          {item.trackingNote !== null && <Text style={common.muted}>Nota: {item.trackingNote}</Text>}
          <View style={styles.row}>
            {ACTIONS.map(({ status, label }) => {
              const busy = saving === `${item.job.id}:${status}`;
              const active = item.tracking === status;
              return (
                <Pressable key={status} disabled={saving !== null} onPress={() => void onTrack(item, status)}
                  accessibilityRole="button" accessibilityState={{ selected: active, disabled: saving !== null, busy }}
                  style={[styles.action, active && styles.actionActive]}>
                  {busy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={[styles.actionText, active && styles.actionTextActive]}>{label}</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  badgeEnglish: { backgroundColor: "#ffedd5", color: "#9a3412" },
  chipEnglish: { borderColor: "#fb923c" },
  chipEnglishActive: { backgroundColor: "#ea580c", borderColor: "#ea580c" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  badge: { fontSize: 12, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: "hidden" },
  badgeOk: { backgroundColor: colors.primarySoft, color: colors.primary },
  badgeAlmost: { backgroundColor: "#fee2e2", color: "#7f1d1d" },
  jobTitle: { fontSize: 16, fontWeight: "600", color: colors.primary },
  missing: { fontSize: 13, color: "#991b1b" },
  notice: { fontSize: 13, color: colors.primary },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { fontSize: 12, color: colors.text },
  action: { minWidth: 84, minHeight: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10 },
  actionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionText: { fontSize: 13, color: colors.text },
  actionTextActive: { color: "#ffffff" },
});
