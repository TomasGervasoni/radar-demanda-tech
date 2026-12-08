import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { z } from "zod";
import { CompetencyRefSchema, UserCompetencySchema, type UserCompetency } from "@radar/shared";
import { apiFetch } from "@/lib/api";
import { colors, common } from "@/components/theme";
import { ErrorBox, describeError } from "@/components/ErrorBox";

const Items = z.array(UserCompetencySchema);
const Refs = z.array(CompetencyRefSchema);

/** Agregar y quitar competencias del perfil a mano. Cada cambio se guarda al instante (con estado visible). */
export function CompetencyEditor() {
  const [items, setItems] = useState<UserCompetency[] | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<z.infer<typeof Refs>>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<{ message: string; detail: string | null } | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await apiFetch("/me/competencies", Items));
    } catch (err) {
      setError(describeError(err));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Búsqueda con espera de 300 ms sin teclear.
  useEffect(() => {
    const q = query.trim();
    if (q === "") { setResults([]); return; }
    const timer = setTimeout(() => {
      apiFetch(`/competencies?q=${encodeURIComponent(q)}&limit=8`, Refs).then(setResults).catch((err) => setError(describeError(err)));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  async function save(next: UserCompetency[]) {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const body = next.map((i) => ({ competencyId: i.competency.id, evidenceUrl: i.evidenceUrl }));
      setItems(await apiFetch("/me/competencies", Items, { method: "PUT", body: JSON.stringify(body) }));
      setSaved(true);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setSaving(false);
    }
  }

  const has = (id: number) => items?.some((i) => i.competency.id === id) === true;
  return (
    <View style={common.card}>
      <Text style={styles.title}>Mis competencias</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder="Buscá para agregar (ej.: Docker)" autoCapitalize="none"
        style={styles.input} accessibilityLabel="Buscar competencia" />
      {results.filter((r) => !has(r.id)).map((r) => (
        <Pressable key={r.id} disabled={saving} accessibilityRole="button" onPress={() => {
          setQuery("");
          void save([...(items ?? []), { competency: r, evidenceUrl: null }]);
        }} style={styles.result}>
          <Text style={styles.resultText}>+ {r.name}</Text>
        </Pressable>
      ))}
      {items === null && error === null && <ActivityIndicator color={colors.primary} accessibilityLabel="Cargando tus competencias" />}
      <View style={styles.chips}>
        {items?.map((i) => (
          <Pressable key={i.competency.id} disabled={saving} accessibilityRole="button"
            accessibilityLabel={`Quitar ${i.competency.name}`} onPress={() => void save(items.filter((x) => x.competency.id !== i.competency.id))}
            style={styles.chip}>
            <Text style={styles.chipText}>{i.competency.name}  ✕</Text>
          </Pressable>
        ))}
      </View>
      {saving && <Text style={common.muted} accessibilityRole="alert">Guardando…</Text>}
      {saved && !saving && <Text style={styles.ok}>Guardado ✓</Text>}
      {items !== null && items.length === 0 && <Text style={common.muted}>Todavía no cargaste competencias.</Text>}
      {error !== null && <ErrorBox message={error.message} detail={error.detail} />}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, color: colors.text },
  result: { padding: 10, borderRadius: 8, backgroundColor: colors.border },
  resultText: { color: colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.primary },
  chipText: { color: "#fff", fontSize: 13 },
  ok: { color: colors.primary, fontWeight: "600" },
});
