import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { APPLY_STATUS_LABEL, ApplyOutcomeSchema, FeedSchema, buildApplyPrompt, offersToApply, parseApplyResults } from "@radar/shared";
import type { ApplyResults } from "@radar/shared";
import { colors, common } from "@/components/theme";
import { apiFetch } from "@/lib/api";

/** Copiar las ofertas para tu IA y pegar el JSON de resultados (sin APIs ni credenciales). Con vista previa y confirmación. */
export function ApplyTools({ onImported }: { onImported: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"copy" | "save" | null>(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ApplyResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titles = useRef(new Map<number, string>());

  const copy = async () => {
    setBusy("copy");
    setMessage(null);
    try {
      const feed = await apiFetch("/me/feed?limit=100&offset=0", FeedSchema);
      const items = offersToApply(feed.items);
      for (const i of items) titles.current.set(i.job.id, i.job.title);
      await Clipboard.setStringAsync(buildApplyPrompt(items));
      setMessage(`Copiadas ${items.length} ofertas compatibles al 100%. Pegalas en tu chat de IA.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "No pudimos copiar las ofertas.");
    } finally {
      setBusy(null);
    }
  };

  const review = (value: string) => {
    const parsed = parseApplyResults(value);
    setError(parsed.ok ? null : parsed.error);
    setPreview(parsed.ok ? parsed.data : null);
  };

  const pasteFromClipboard = async () => {
    const value = await Clipboard.getStringAsync();
    setText(value);
    review(value);
  };

  const save = async () => {
    if (preview === null) return;
    setBusy("save");
    try {
      const outcome = await apiFetch("/me/applications", ApplyOutcomeSchema, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(preview),
      });
      setMessage(`Listo: ${outcome.applied} postuladas, ${outcome.discarded} descartadas.`);
      setOpen(false);
      setText("");
      setPreview(null);
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar los resultados.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <Pressable onPress={() => void copy()} disabled={busy !== null} accessibilityRole="button" style={[styles.btn, styles.btnMain]}>
          {busy === "copy" ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.btnMainText}>Copiar ofertas para tu IA</Text>}
        </Pressable>
        <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.btn}>
          <Text style={styles.btnText}>Pegar JSON de resultados</Text>
        </Pressable>
      </View>
      {message !== null && <Text style={styles.notice} accessibilityLiveRegion="polite">{message}</Text>}
      {open && (
        <View style={common.card}>
          <Pressable onPress={() => void pasteFromClipboard()} accessibilityRole="button" style={styles.btn}>
            <Text style={styles.btnText}>Pegar del portapapeles</Text>
          </Pressable>
          <TextInput value={text} onChangeText={(v) => { setText(v); setPreview(null); setError(null); }} multiline numberOfLines={4}
            placeholder='{"results":[{"id":123,"status":"applied"}]}' style={styles.input} autoCapitalize="none" autoCorrect={false} />
          {error !== null && <Text style={common.error}>{error}</Text>}
          {preview === null ? (
            <Pressable onPress={() => review(text)} disabled={text.trim() === ""} accessibilityRole="button" style={[styles.btn, styles.btnMain]}>
              <Text style={styles.btnMainText}>Revisar</Text>
            </Pressable>
          ) : (
            <>
              {preview.results.slice(0, 30).map((r) => (
                <Text key={r.id} style={styles.previewRow} numberOfLines={1}>
                  {APPLY_STATUS_LABEL[r.status]} · {titles.current.get(r.id) ?? `Oferta #${r.id}`}
                </Text>
              ))}
              <Pressable onPress={() => void save()} disabled={busy !== null} accessibilityRole="button" style={[styles.btn, styles.btnSolid]}>
                {busy === "save" ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.btnSolidText}>Confirmar {preview.results.length} cambios</Text>}
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  btn: { minHeight: 40, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.card },
  btnMain: { borderColor: colors.primary },
  btnMainText: { color: colors.primary, fontWeight: "600", fontSize: 13 },
  btnText: { color: colors.text, fontSize: 13 },
  btnSolid: { backgroundColor: colors.primary, borderColor: colors.primary },
  btnSolidText: { color: "#fff", fontWeight: "600" },
  notice: { fontSize: 13, color: colors.primary },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, minHeight: 90, textAlignVertical: "top", fontFamily: "monospace", fontSize: 12 },
  previewRow: { fontSize: 13, color: colors.text },
});
