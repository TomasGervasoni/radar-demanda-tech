import { DonateFooter } from "@/components/DonateFooter";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import { EducationReportSchema, planPhrase, ProgressSchema, UserCompetencySchema, WildcardProfileSchema, type ShareItem } from "@radar/shared";
import { ErrorBox } from "@/components/ErrorBox";
import { colors, common } from "@/components/theme";
import { useSession } from "@/lib/session";
import { formatDate, useCachedFetch } from "@/lib/useCachedFetch";
import { RolesCard } from "@/components/RoleViews";

/** Inicio: el Perfil comodín (público) y, con sesión, el avance del usuario hacia él. */
const LEVELS = [
  { value: "", label: "Todos" }, { value: "junior", label: "Junior" },
  { value: "semi_senior", label: "Semi Senior" }, { value: "senior", label: "Senior" },
] as const;

/** Interpretación (no es un dato medido) de lo que suele evaluarse en la entrevista técnica. */
const INTERPRETATION: Record<string, string> = {
  junior: "Se espera que tengas nociones y bases de las tecnologías centrales, ganas de aprender y un proyecto propio para mostrar. Las listas largas suelen estar sobrecargadas.",
  semi_senior: "Se espera autonomía: resolver problemas de código con criterio y experiencia real en proyectos. El resto de la lista suele ser deseable.",
  senior: "Se espera que resuelvas problemas complejos, decidas arquitectura y tengas experticia profunda en el núcleo; lo secundario se aprende en el trabajo.",
};

export default function HomeScreen() {
  const { user } = useSession();
  const [level, setLevel] = useState<string>("");
  const wildcard = useCachedFetch(level === "" ? "/stats/wildcard-profile" : `/stats/wildcard-profile?seniority=${level}`, WildcardProfileSchema);
  const education = useCachedFetch(level === "" ? "/stats/education" : `/stats/education?seniority=${level}`, EducationReportSchema);
  const progress = useCachedFetch(user === null ? null : "/me/progress", ProgressSchema);
  const mine = useCachedFetch(user === null ? null : "/me/competencies", z.array(UserCompetencySchema));
  const owned = new Set((mine.data ?? []).map((m) => m.competency.id));
  const refreshing = wildcard.loading || progress.loading;
  // Con sesión: marca lo que ya tenés y resume lo que falta; sin sesión se ve el ranking común.
  const mark = (i: ShareItem) => (owned.has(i.competency.id) ? " ✓ ya la tenés" : "");
  const summary = (items: ShareItem[]) => {
    if (owned.size === 0) return null;
    const missing = items.filter((i) => !owned.has(i.competency.id));
    return (
      <Text style={styles.item}>
        Ya tenés {items.length - missing.length} de {items.length}. {missing.length === 0 ? "Cubrís todas." : "Te faltan: " + missing.slice(0, 6).map((i) => i.competency.name).join(", ") + "."}
      </Text>
    );
  };

  return (
    <ScrollView style={common.screen} contentContainerStyle={common.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void wildcard.reload(); void progress.reload(); }} />}>
      <Text style={common.title} accessibilityRole="header">Perfil comodín</Text>
      <Text style={common.muted}>Lo que piden más de la mitad de las ofertas de los últimos 90 días.</Text>

      <View style={styles.chips} accessibilityRole="radiogroup">
        {LEVELS.map((l) => (
          <Pressable key={l.value} onPress={() => setLevel(l.value)} accessibilityRole="radio" accessibilityState={{ selected: level === l.value }}
            style={[styles.chip, level === l.value && styles.chipOn]}>
            <Text style={level === l.value ? styles.chipTextOn : styles.chipText}>{l.label}</Text>
          </Pressable>
        ))}
      </View>

      {progress.data !== null && (
        <View style={common.card} accessibilityLabel={`Tu avance: ${progress.data.percent}%`}>
          <Text style={styles.sectionTitle}>Tu avance: {progress.data.percent}%</Text>
          <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: progress.data.percent }}>
            <View style={[styles.fill, { width: `${progress.data.percent}%` }]} />
          </View>
          {progress.data.plan.slice(0, 3).map((step) => (
            <Text key={step.competency.id} style={styles.item}>
              {planPhrase(step.competency)}: desbloquea {step.unlocksJobs} oferta(s)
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
              Ninguna competencia llega al 50% de las {wildcard.data.sampleSize} ofertas: mostramos las más pedidas.
            </Text>
          )}
          <View style={common.card}>
            <Text style={styles.sectionTitle}>Tecnologías: en qué especializarte</Text>
            {summary(wildcard.data.topByType.technology.slice(0, 12))}
            {wildcard.data.topByType.technology.slice(0, 12).map((i) => (
              <Text key={i.competency.id} style={owned.size > 0 && !owned.has(i.competency.id) ? [styles.item, styles.missing] : styles.item}>{i.competency.name} · {Math.round(i.share * 100)}% ({i.jobs} ofertas){mark(i)}</Text>
            ))}
          </View>
          <View style={common.card}>
            <Text style={styles.sectionTitle}>Habilidades</Text>
            {summary(wildcard.data.topByType.soft_skill)}
            {wildcard.data.topByType.soft_skill.map((i) => (
              <Text key={i.competency.id} style={styles.item}>{i.competency.name} · {Math.round(i.share * 100)}%{mark(i)}</Text>
            ))}
            <Text style={common.muted}>
              Recomendado: <Text style={styles.link} onPress={() => void Linking.openURL("https://youtube.com/playlist?list=PLeZM_KlLd432-fJNRG2mZamaMLBdlK4uM")}>curso gratis de habilidades blandas</Text> (Franco Pisso, YouTube · recomendación del autor)
            </Text>
          </View>
          {education.data !== null && !education.data.insufficientData && (
            <View style={common.card}>
              <Text style={styles.sectionTitle}>Combinaciones ganadoras</Text>
              {education.data.combos.slice(0, 4).map((c) => (
                <Text key={c.id} style={styles.item}>{c.title}: {c.bothJobs} ofertas piden ambas cosas. {c.rationale} (interpretación)</Text>
              ))}
              <Text style={common.muted}>{Math.round(education.data.noMention.share * 100)}% de las ofertas no menciona formación: pesa más la experiencia.</Text>
              <Text style={styles.sectionTitle}>Claves del éxito</Text>
              <Text style={styles.item}>Bases que piden juniors y seniors: {education.data.keys.sharedBases.map((i) => i.competency.name).join(", ") || "sin datos"}.</Text>
            </View>
          )}
          <View style={common.card}>
            <Text style={styles.sectionTitle}>Lo que realmente se espera</Text>
            <Text style={styles.item}>Datos: cada oferta pide en promedio {wildcard.data.expectations.avgRequired} competencias indispensables y {wildcard.data.expectations.avgNice} deseables.</Text>
            <Text style={styles.item}>Indispensables (núcleo): {wildcard.data.expectations.core.map((i) => `${i.competency.name} ${Math.round(i.share * 100)}%`).join(", ") || "sin datos"}.</Text>
            <Text style={styles.item}>Deseables: {wildcard.data.expectations.nice.map((i) => `${i.competency.name} ${Math.round(i.share * 100)}%`).join(", ") || "sin datos"}.</Text>
            <Text style={styles.sectionTitle}>Certificaciones recomendadas (deducidas)</Text>
            <Text style={common.muted}>No salen de las ofertas: cubren las tecnologías más pedidas. Costos aproximados.</Text>
            {wildcard.data.expectations.certifications.slice(0, 4).map((c) => (
              <Text key={c.name} style={styles.item}>
                {c.name} · {c.cost === "free" ? "gratis" : c.cost === "paid" ? `pago ~US$ ${c.costUsd ?? "?"} (puede tener costo)` : "costo desconocido"} · cubre {c.covers.map((v) => v.technology).join(", ")}
              </Text>
            ))}
            <Text style={common.muted}>Interpretación (no es un dato medido): {INTERPRETATION[level] ?? "elegí un nivel arriba para ver qué suele esperarse."}</Text>
          </View>
          <RolesCard />
          <View style={common.card}>
            <Text style={styles.sectionTitle}>Evidencia</Text>
            {summary(wildcard.data.topByType.evidence)}
            {wildcard.data.topByType.evidence.map((i) => (
              <Text key={i.competency.id} style={styles.item}>{i.competency.name} · {Math.round(i.share * 100)}%{mark(i)}</Text>
            ))}
          </View>
          <Text style={common.muted}>
            Basado en {wildcard.data.sampleSize} ofertas de Get on Board, Himalayas, Remotive y HN.
            {wildcard.savedAt !== null ? ` Actualizado: ${formatDate(wildcard.savedAt)}.` : ""}
          </Text>
        </>
      )}
      {refreshing && wildcard.data !== null && <ActivityIndicator color={colors.primary} accessibilityLabel="Actualizando" />}
      <DonateFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  missing: { color: "#92400e", fontWeight: "600" },
  link: { color: "#047857", textDecorationLine: "underline" },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  item: { fontSize: 14, color: colors.text },
  warning: { backgroundColor: colors.warningSoft, color: colors.warning, padding: 10, borderRadius: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text },
  chipTextOn: { color: "#fff", fontWeight: "600" },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: "hidden" },
  fill: { height: 10, backgroundColor: colors.primary },
});
