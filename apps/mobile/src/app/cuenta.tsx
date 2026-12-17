import { DonateFooter } from "@/components/DonateFooter";
import { useState } from "react";
import type { Sector } from "@radar/shared";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { colors, common } from "@/components/theme";
import { CompetencyEditor } from "@/components/CompetencyEditor";
import { ErrorBox } from "@/components/ErrorBox";
import { CvImport } from "@/components/CvImport";
import { RoleFit } from "@/components/RoleViews";
import { EXPO_GO_NOTE, IN_EXPO_GO, useAlerts } from "@/lib/alerts";
import { useSession } from "@/lib/session";

// Borrador de Ollama corregido: tragaba todos los errores (catch vacío con any), los textos del
// botón estaban invertidos y faltaban las pestañas, la validación y el estado de "cerrando".
type Mode = "login" | "register";
const LABELS: Record<Mode, { tab: string; pending: string }> = {
  login: { tab: "Ingresar", pending: "Ingresando…" },
  register: { tab: "Crear cuenta", pending: "Creando cuenta…" },
};

export default function AccountScreen() {
  const { user, loading } = useSession();
  if (loading) {
    return <View style={[common.screen, styles.center]}><ActivityIndicator color={colors.primary} accessibilityLabel="Cargando sesión" /></View>;
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={common.screen}>
      <ScrollView contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
        {user === null ? <AuthForm /> : <SessionPanel email={user.email} sector={user.sector} />}
        <DonateFooter />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AuthForm() {
  const { login, register } = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sector, setSector] = useState<Sector | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (sector === null) {
      setError("Seleccioná IT o Administración para continuar.");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña tiene que tener al menos 8 caracteres.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await (mode === "login" ? login : register)(email.trim(), password, sector);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salió mal. Probá de nuevo.");
      setPending(false);
    }
  };

  return (
    <>
      <Text style={common.title} accessibilityRole="header">Tu cuenta</Text>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(Object.keys(LABELS) as Mode[]).map((m) => (
          <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
            onPress={() => { setMode(m); setError(null); }} style={[styles.tab, mode === m && styles.tabActive]}>
            <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>{LABELS[m].tab}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label} nativeID="sector-label">Sector</Text>
      <Text style={common.muted}>Elegí el espacio donde querés ingresar.</Text>
      <View style={styles.tabs} accessibilityLabelledBy="sector-label">
        {([{ value: "it", label: "IT" }, { value: "admin", label: "Administración" }] as const).map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: sector === option.value }}
            onPress={() => { setSector(option.value); setError(null); }}
            style={[styles.tab, sector === option.value && styles.tabActive]}
          >
            <Text style={[styles.tabText, sector === option.value && styles.tabTextActive]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label} nativeID="email-label">Email</Text>
      <TextInput accessibilityLabelledBy="email-label" value={email} onChangeText={setEmail} keyboardType="email-address"
        autoCapitalize="none" autoComplete="email" textContentType="emailAddress" style={styles.input} />
      <Text style={styles.label} nativeID="password-label">Contraseña</Text>
      <TextInput accessibilityLabelledBy="password-label" value={password} onChangeText={setPassword} secureTextEntry
        autoComplete={mode === "login" ? "current-password" : "new-password"} style={styles.input} onSubmitEditing={() => void submit()} />
      {mode === "register" && <Text style={common.muted}>Mínimo 8 caracteres.</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: pending, busy: pending }} disabled={pending}
        onPress={() => void submit()} style={[styles.button, pending && styles.disabled]}>
        {pending && <ActivityIndicator size="small" color="#ffffff" />}
        <Text style={styles.buttonText}>{pending ? LABELS[mode].pending : LABELS[mode].tab}</Text>
      </Pressable>
      {error !== null && <Text style={common.error} accessibilityRole="alert">{error}</Text>}
    </>
  );
}

function SessionPanel({ email, sector }: { email: string; sector: Sector }) {
  const { logout } = useSession();
  const alerts = useAlerts();
  const [leaving, setLeaving] = useState(false);
  const alertState = alerts.busy ? (alerts.enabled ? "Desactivando…" : "Activando…") : alerts.enabled ? "Activados: te avisamos de ofertas al 100%" : "Desactivados";

  return (
    <>
      <Text style={common.title} accessibilityRole="header">Tu cuenta</Text>
      <Text style={styles.label}>Sesión iniciada como {email}</Text>
      <Text style={common.muted}>Sector: {sector === "it" ? "IT" : "Administración"}</Text>
      <View style={common.card}>
        <Text style={common.muted}>Te avisamos cuando aparece una oferta que cumplís al 100%. El teléfono revisa cada tanto, aunque la app esté cerrada.</Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Avisos de ofertas compatibles</Text>
            <Text style={alerts.enabled ? styles.stateOn : common.muted}>{alertState}</Text>
          </View>
          {alerts.busy && <ActivityIndicator size="small" color={colors.primary} />}
          <Switch value={alerts.enabled} disabled={alerts.busy} onValueChange={() => void alerts.toggle()}
            trackColor={{ false: colors.border, true: colors.primary }} thumbColor="#ffffff"
            accessibilityLabel="Avisos de ofertas compatibles" />
        </View>
        {IN_EXPO_GO && <Text style={common.muted}>{EXPO_GO_NOTE}</Text>}
        {alerts.error !== null && <ErrorBox message={alerts.error} detail={alerts.errorDetail} />}
      </View>
      <CompetencyEditor />
      <CvImport />
      <RoleFit />
      <Pressable accessibilityRole="button" disabled={leaving} accessibilityState={{ busy: leaving }}
        onPress={() => { setLeaving(true); void logout(); }} style={[styles.secondary, leaving && styles.disabled]}>
        <Text style={styles.secondaryText}>{leaving ? "Cerrando…" : "Cerrar sesión"}</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stateOn: { color: colors.primary, fontWeight: "600" },
  center: { alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 20, backgroundColor: colors.border, alignItems: "center" },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.text, fontWeight: "500" },
  tabTextActive: { color: "#ffffff" },
  label: { fontSize: 14, fontWeight: "500", color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, backgroundColor: colors.card, fontSize: 16 },
  button: { flexDirection: "row", gap: 8, justifyContent: "center", alignItems: "center", backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14 },
  buttonText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
  disabled: { opacity: 0.6 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  switch: { flexDirection: "row", gap: 8, alignSelf: "flex-start", borderWidth: 1, borderColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  switchOn: { backgroundColor: colors.primary },
  switchText: { color: colors.primary, fontWeight: "600" },
  switchTextOn: { color: "#ffffff" },
  secondary: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  secondaryText: { color: colors.text },
});
