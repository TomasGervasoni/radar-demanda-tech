import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { EncodingType, readAsStringAsync } from "expo-file-system/legacy";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { z } from "zod";
import { CvImportResultSchema, buildCvPrompt, cvNames, parseCvJson, type CvImportResult, type CvJson } from "@radar/shared";
import { apiFetch } from "@/lib/api";
import { colors, common } from "@/components/theme";
import { ErrorBox, describeError } from "@/components/ErrorBox";

/**
 * Importar el perfil desde el CV sin claves ni mandar el CV a nuestro servidor: se copia el prompt, se usa con el CV
 * en la IA preferida y se pega (o se carga como archivo) el JSON. Se valida, hay vista previa y recién al confirmar se guarda.
 */
export function CvImport({ onImported }: { onImported?: () => void }) {
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState("");
  const [cv, setCv] = useState<CvJson | null>(null);
  const [preview, setPreview] = useState<CvImportResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; detail: string | null } | null>(null);

  async function copyPrompt() {
    setError(null);
    setBusy("Preparando el prompt…");
    try {
      const full = prompt ?? buildCvPrompt(await apiFetch("/competencies/names", z.array(z.string())));
      setPrompt(full);
      await Clipboard.setStringAsync(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  async function pickFile() {
    const result = await DocumentPicker.getDocumentAsync({ type: ["application/json", "text/plain"], copyToCacheDirectory: true });
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset !== undefined) setText(await readAsStringAsync(asset.uri, { encoding: EncodingType.UTF8 }));
  }

  async function review() {
    setError(null);
    setDone(null);
    setPreview(null);
    setBusy("Revisando…");
    try {
      const parsed = parseCvJson(text);
      setCv(parsed);
      setPreview(await apiFetch("/me/competencies/from-cv", CvImportResultSchema, { method: "POST", body: JSON.stringify({ names: cvNames(parsed), preview: true }) }));
    } catch (err) {
      setCv(null);
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  async function confirm() {
    if (cv === null) return;
    setError(null);
    setBusy("Cargando tu perfil…");
    try {
      const result = await apiFetch("/me/competencies/from-cv", CvImportResultSchema, { method: "POST", body: JSON.stringify({ names: cvNames(cv) }) });
      setDone(`Listo: cargamos ${result.added.length} competencias en tu perfil.`);
      setPreview(null);
      setCv(null);
      setText("");
      onImported?.();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={common.card}>
      <Text style={styles.title}>Cargar tu perfil desde tu CV</Text>
      <Text style={styles.strong}>Sin subir tu CV acá: lo procesás vos con tu IA y nosotros solo recibimos el resultado.</Text>

      <Text style={styles.step}>1. Copiá el prompt</Text>
      <Pressable onPress={() => void copyPrompt()} disabled={busy !== null} accessibilityRole="button" style={styles.secondary}>
        <Text style={styles.secondaryText}>{copied ? "✓ ¡Prompt copiado!" : "⧉ Copiar prompt"}</Text>
      </Pressable>

      <Text style={styles.step}>2. Subí tu CV y el prompt a tu IA</Text>
      <Text style={common.muted}>ChatGPT, Gemini, Claude o la que prefieras. Te va a devolver un JSON.</Text>

      <Text style={styles.step}>3. Pegá o subí el JSON</Text>
      <TextInput value={text} onChangeText={setText} placeholder="Pegá acá lo que te devolvió la IA" multiline autoCapitalize="none"
        autoCorrect={false} style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]} accessibilityLabel="JSON del CV" />
      <Pressable onPress={() => void pickFile()} accessibilityRole="button" style={styles.secondary}>
        <Text style={styles.secondaryText}>…o elegir un archivo .json</Text>
      </Pressable>

      <Text style={styles.step}>4. Revisá y confirmá</Text>
      <Pressable onPress={() => void review()} disabled={busy !== null || text.trim() === ""} accessibilityRole="button"
        accessibilityState={{ busy: busy !== null }} style={[styles.primary, (busy !== null || text.trim() === "") && styles.disabled]}>
        {busy !== null && <ActivityIndicator color="#fff" />}
        <Text style={styles.primaryText}>{busy !== null ? busy : "Revisar antes de cargar"}</Text>
      </Pressable>
      <Text style={common.muted}>No se carga tu nivel de seniority: lo decide quien contrata.</Text>
      {error !== null && <ErrorBox message={error.message} detail={error.detail} />}
      {done !== null && <Text style={styles.ok}>{done}</Text>}
      {preview !== null && cv !== null && (
        <View style={styles.preview}>
          <Text style={styles.item}>Se van a cargar ({preview.added.length}): {preview.added.map((a) => a.name).join(", ") || "nada"}.</Text>
          {preview.unknown.length > 0 && <Text style={styles.warn}>No están en el catálogo (se omiten): {preview.unknown.join(", ")}.</Text>}
          {cv.languages.length > 0 && <Text style={styles.item}>Idiomas: {cv.languages.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", ")}. Hoy se guarda el idioma, no el nivel.</Text>}
          {cv.education.length > 0 && <Text style={styles.item}>Formación (solo informativa): {cv.education.map((e) => e.title).join("; ")}.</Text>}
          <Pressable onPress={() => void confirm()} disabled={busy !== null || preview.added.length === 0} accessibilityRole="button"
            style={[styles.primary, (busy !== null || preview.added.length === 0) && styles.disabled]}>
            <Text style={styles.primaryText}>Confirmar y cargar a mi perfil</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontSize: 14, fontWeight: "600", color: colors.text },
  step: { fontSize: 15, fontWeight: "600", color: colors.text, marginTop: 6 },
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, color: colors.text, fontSize: 12 },
  secondary: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, alignItems: "center" },
  secondaryText: { color: colors.text },
  primary: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: colors.primary, borderRadius: 8, padding: 12 },
  primaryText: { color: "#fff", fontWeight: "600" },
  disabled: { opacity: 0.5 },
  ok: { color: colors.primary, fontWeight: "600" },
  preview: { gap: 6, backgroundColor: colors.border, padding: 10, borderRadius: 8 },
  item: { fontSize: 14, color: colors.text },
  warn: { fontSize: 14, color: colors.warning },
});
