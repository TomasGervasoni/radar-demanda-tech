import { StyleSheet } from "react-native";

export const colors = {
  primary: "#047857",
  primarySoft: "#ecfdf5",
  text: "#111827",
  muted: "#4b5563",
  border: "#e5e7eb",
  background: "#f9fafb",
  card: "#ffffff",
  warning: "#92400e",
  warningSoft: "#fffbeb",
  danger: "#b91c1c",
} as const;

export const common = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 6 },
  skeleton: { backgroundColor: colors.border, borderRadius: 10, height: 80 },
  error: { color: colors.danger, fontSize: 14 },
});
