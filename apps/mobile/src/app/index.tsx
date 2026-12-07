import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { ProgressSchema, WildcardProfileSchema, type CompetencyType } from "@radar/shared";
import { ErrorBox } from "@/components/ErrorBox";
import { colors, common } from "@/components/theme";
import { useSession } from "@/lib/session";
import { formatDate, useCachedFetch } from "@/lib/useCachedFetch";

const TYPE_LABEL: Record<CompetencyType, string> = {
  technology: "Tecnologías", soft_skill: "Habilidades blandas", certification: "Certificaciones", evidence: "Evidencia",
};

/** Inicio: el Perfil comodín (público) y, con sesión, el avance del usuario hacia él. */
export default function HomeScreen() {
  const { user } = useSession();
  const wildcard = useCachedFetch("/stats/wildcard-profile", WildcardProfileSchema);
  const progress = useCachedFetch(user === null ? null : "/me/progress", ProgressSchema);
  const refreshing = wildcard.loading || progress.loading;

  return (
    <ScrollView style={common.screen} contentContainerStyle={common.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void wildcard.reload(); void progress.reload(); }} />}>
      <Text style={common.title} accessibilityRole="header">Perfil comodín</Text>
      <Text style={common.muted}>Lo que piden más de la mitad de las ofertas de los últimos 90 días.</Text>

      {progress.data !== null && (
        <View style={common.card} accessibilityLabel={`Tu avance: ${progress.data.percent}%`}>
          <Text style={styles.sectionTitle}>Tu avance: {progress.data.percent}%</Text>
          <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress.data.percent }}>
            <View style={[styles.fill, { width: `${progress.data.percent}%` }]} />
          </View>
          {progress.data.plan.slice(0, 3).map((step) => (
            <Text key={step.competency.id} style={styles.item}>
              Aprendé {step.competency.name}: desbloquea {step.unlocksJobs} oferta(s)
              {step.cost === "paid" || step.cost === "unknown" ? " · puede tener costo" : ""}
            </Text>
          ))}
        </View>
      )}

      {wildcard.data === null && wildcard.loading && <View style={common.skeleton} accessibilityLabel="Cargando" />}
      {wildcard.error !== null && <ErrorBox message={`${wildcard.error} Deslizá hacia abajo para reintentar.`} detail={wildcard.errorDetail} />}
      {progress.error !== null && <ErrorBox message={`No pudimos calcular tu avance. ${progress.error}`} detail={progress.errorDetail} />}
      {wildcard.data !== null && (
        <>
          {wildcard.data.insufficientData && <Text style={styles.warning}>Datos insuficientes: solo {wildcard.data.sampleSize} ofertas clasificadas.</Text>}
          {wildcard.data.items.length === 0 && !wildcard.data.insufficientData && (
            <Text style={styles.warning}>
              Ninguna competencia llega al 50% de las {wildcard.data.sampleSize} ofertas, todavía no hay Perfil comodín.
              Mostramos las más pedidas (porcentaje de ofertas que las piden, no un promedio).
            </Text>
          )}
          {(Object.keys(TYPE_LABEL) as CompetencyType[]).map((type) => {
            const shown = wildcard.data === null ? [] : wildcard.data.items.length > 0 ? wildcard.data.items : wildcard.data.topItems;
            const items = shown.filter((i) => i.competency.type === type);
            if (items.length === 0) return null;
            return (
              <View key={type} style={common.card}>
                <Text style={styles.sectionTitle}>{TYPE_LABEL[type]}</Text>
                {items.map((i) => (
                  <Text key={i.competency.id} style={styles.item}>{i.competency.name} · {Math.round(i.share * 100)}% de las ofertas</Text>
                ))}
              </View>
            );
          })}
          <Text style={common.muted}>
            Basado en {wildcard.data.sampleSize} ofertas de Get on Board, Himalayas, Remotive y HN.
            {wildcard.savedAt !== null ? ` Actualizado: ${formatDate(wildcard.savedAt)}.` : ""}
          </Text>
        </>
      )}
      {refreshing && wildcard.data !== null && <ActivityIndicator color={colors.primary} accessibilityLabel="Actualizando" />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  item: { fontSize: 14, color: colors.text },
  warning: { backgroundColor: colors.warningSoft, color: colors.warning, padding: 10, borderRadius: 8 },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: 10, backgroundColor: colors.primary },
});
