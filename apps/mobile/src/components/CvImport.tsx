import * as DocumentPicker from "expo-document-picker";
import { EncodingType, readAsStringAsync } from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { z } from "zod";
import { CvImportResultSchema, analyzeCvWithGemini } from "@radar/shared";
import { apiFetch } from "@/lib/api";
import { colors, common } from "@/components/theme";
import { ErrorBox, describeError } from "@/components/ErrorBox";

const KEY = "radar.gemini-key";

/**
 * Analiza el CV con la clave de Gemini del propio usuario. El PDF va del teléfono directo a Google; nuestro
 * servidor solo recibe los nombres de competencias. La clave se guarda cifrada en SecureStore (solo en este teléfono).
 */
export function CvImport() {
  const [apiKey, setApiKey] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; detail: string | null } | null>(null);

  useEffect(() => {
    void SecureStore.getItemAsync(KEY).then((saved) => saved !== null && setApiKey(saved));
  }, []);

  async function pick() {
    const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true });
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset !== undefined) {
      setFileUri(asset.uri);
      setFileName(asset.name);
    }
  }

  async function run() {
    if (fileUri === null || apiKey.trim() === "") return;
    setError(null);
    setSummary(null);
    try {
      await SecureStore.setItemAsync(KEY, apiKey.trim());
      setBusy("Leyendo el PDF…");
      const pdfBase64 = await readAsStringAsync(fileUri, { encoding: EncodingType.Base64 });
      const catalog = await apiFetch("/competencies/names", z.array(z.string()));
      setBusy("Gemini está analizando tu CV…");
      const names = await analyzeCvWithGemini({ apiKey: apiKey.trim(), pdfBase64, catalog });
      setBusy("Cargando tus competencias…");
      const result = await apiFetch("/me/competencies/from-cv", CvImportResultSchema, { method: "POST", body: JSON.stringify({ names }) });
      setSummary(`Sumamos ${result.added.length} competencias a tu perfil.${result.unknown.length > 0 ? ` No están en el catálogo: ${result.unknown.join(", ")}.` : ""}`);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(null);
    }
  }

  const disabled = busy !== null || fileUri === null || apiKey.trim() === "";
  return (
    <View style={common.card}>
      <Text style={styles.title}>Cargar competencias desde tu CV</Text>
      <Text style={common.muted}>
        Tu CV no pasa por nuestro servidor: va de tu teléfono directo a Gemini con tu propia clave gratuita (aistudio.google.com/apikey),
        que queda cifrada solo en este teléfono. No se carga tu nivel: lo decide quien contrata.
      </Text>
      <TextInput value={apiKey} onChangeText={setApiKey} placeholder="Tu clave de Gemini" secureTextEntry autoCapitalize="none"
        autoCorrect={false} style={styles.input} accessibilityLabel="Clave de Gemini" />
      <Pressable onPress={() => void pick()} accessibilityRole="button" style={styles.secondary}>
        <Text style={styles.secondaryText}>{fileName ?? "Elegir CV en PDF"}</Text>
      </Pressable>
      <Pressable onPress={() => void run()} disabled={disabled} accessibilityRole="button" accessibilityState={{ busy: busy !== null, disabled }}
        style={[styles.primary, disabled && styles.disabled]}>
        {busy !== null && <ActivityIndicator color="#fff" />}
        <Text style={styles.primaryText}>{busy !== null ? "Analizando…" : "Analizar mi CV"}</Text>
      </Pressable>
      {busy !== null && <Text style={common.muted} accessibilityRole="alert">{busy}</Text>}
      {summary !== null && <Text style={styles.ok}>{summary}</Text>}
      {error !== null && <ErrorBox message={error.message} detail={error.detail} />}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 10, color: colors.text },
  secondary: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, alignItems: "center" },
  secondaryText: { color: colors.text },
  primary: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: colors.primary, borderRadius: 8, padding: 12 },
  primaryText: { color: "#fff", fontWeight: "600" },
  disabled: { opacity: 0.5 },
  ok: { color: colors.primary, fontWeight: "600" },
});
