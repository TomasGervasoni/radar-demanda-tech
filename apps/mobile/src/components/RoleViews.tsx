import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { RoleFitReportSchema, RolesReportSchema, roleReadiness, roleReadinessText } from "@radar/shared";
import { colors, common } from "@/components/theme";
import { ErrorBox } from "@/components/ErrorBox";
import { useCachedFetch } from "@/lib/useCachedFetch";

const pct = (n: number) => Math.round(n * 100) + "%";

/** Qué define a cada rol (sus conocimientos más incluidos) y las certificaciones que sirven para entrar. */
export function RolesCard() {
  const roles = useCachedFetch("/stats/roles", RolesReportSchema);
  return (
    <View style={common.card}>
      <Text style={styles.title}>Roles y certificaciones</Text>
      <Text style={common.muted}>Cada oferta de IT se clasifica en un rol. Qué lo define y qué certificaciones ayudan a entrar.</Text>
      {roles.loading && roles.data === null && <ActivityIndicator color={colors.primary} />}
      {roles.error !== null && <ErrorBox message={roles.error} detail={roles.errorDetail} />}
      {roles.data?.roles.map((r) => (
        <View key={r.slug} style={styles.role}>
          <Text style={styles.roleName}>{r.name} <Text style={common.muted}>· {r.sampleSize} ofertas</Text></Text>
          {r.insufficientData ? (
            <Text style={common.muted}>Sin ofertas vigentes de este rol por ahora.</Text>
          ) : (
            <>
              <Text style={styles.item}>
                Lo define: {r.technologies.slice(0, 5).map((t) => t.competency.name + " " + pct(t.share)).join(", ")}.
              </Text>
              {r.certifications.length > 0 && (
                <Text style={styles.item}>Certificaciones: {r.certifications.slice(0, 3).map((c) => c.name).join("; ")}.</Text>
              )}
            </>
          )}
        </View>
      ))}
    </View>
  );
}

/** "Recomendado para vos": en qué roles encajan mejor las competencias cargadas. */
export function RoleFit({ refreshKey = 0 }: { refreshKey?: number }) {
  const fit = useCachedFetch("/me/role-fit", RoleFitReportSchema);
  const reload = fit.reload;
  useEffect(() => {
    if (refreshKey > 0) void reload();
  }, [refreshKey, reload]);
  return (
    <View style={common.card}>
      <Text style={styles.title}>Recomendado para vos</Text>
      {fit.loading && fit.data === null && <ActivityIndicator color={colors.primary} />}
      {fit.error !== null && <ErrorBox message={fit.error} detail={fit.errorDetail} />}
      {fit.data !== null && !fit.data.hasCompetencies && (
        <Text style={common.muted}>Cargá tus competencias o importá tu CV para ver en qué roles encajás mejor.</Text>
      )}
      {fit.data !== null && fit.data.hasCompetencies && (
        <>
          <Text style={styles.item}>Mejores encajes: {fit.data.fits.slice(0, 3).map((f) => f.name).join(", ")}.</Text>
          {fit.data.fits.slice(0, 4).map((f) => (
            <View key={f.slug} style={styles.role}>
              <Text style={styles.roleName}>{f.name} · {pct(f.coverage)}</Text>
              <View style={styles.track}><View style={[styles.fill, { width: pct(f.coverage) as `${number}%` }]} /></View>
              <Text style={[styles.readiness, roleReadiness(f) === "ready" ? styles.readinessReady : styles.readinessMissing]}>{roleReadinessText(f)}</Text>
              {roleReadiness(f) !== "ready" && <Text style={styles.readinessMissing}>Te falta: {f.missing.length === 0 ? "nada" : f.missing.slice(0, 5).join(", ")}</Text>}
              {f.certifications.length > 0 && (
                <Text style={common.muted}>Certificaciones: {f.certifications.map((c) => c.name + (c.cost === "free" ? " (gratis)" : "")).join(" · ")}</Text>
              )}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  role: { gap: 4, paddingTop: 8 },
  roleName: { fontWeight: "600", color: colors.text },
  item: { color: colors.text },
  readiness: { fontWeight: "600", color: colors.text },
  readinessReady: { color: "#166534" },
  readinessMissing: { color: "#991b1b" },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: 8, backgroundColor: colors.primary },
});
