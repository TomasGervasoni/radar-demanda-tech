import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ZodError } from "zod";
import { colors } from "./theme";

/**
 * Error para el usuario: siempre un mensaje claro en español. En desarrollo (__DEV__) se suma un
 * "Ver detalle técnico" desplegable con el error crudo, para aprender a leerlo. En producción
 * (el APK) el detalle no se muestra.
 */
export function ErrorBox({ message, detail }: { message: string; detail?: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <View accessibilityRole="alert" style={styles.box}>
      <Text style={styles.message}>{message}</Text>
      {__DEV__ && detail !== null && detail !== undefined && detail !== "" && (
        <>
          <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
            <Text style={styles.toggle}>{open ? "Ocultar detalle técnico" : "Ver detalle técnico"}</Text>
          </Pressable>
          {open && <Text selectable style={styles.detail}>{detail}</Text>}
        </>
      )}
    </View>
  );
}

/** Convierte cualquier error en { message claro, detail crudo }. */
export function describeError(err: unknown): { message: string; detail: string } {
  if (err instanceof ZodError) {
    return {
      message: "La API respondió con datos que la app no esperaba. Puede que la app y el servidor estén en versiones distintas.",
      detail: JSON.stringify(err.issues, null, 2),
    };
  }
  if (err instanceof Error) {
    return { message: err.message, detail: `${err.name}: ${err.message}` };
  }
  return { message: "Algo salió mal. Probá de nuevo.", detail: String(err) };
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#fef2f2", borderColor: "#fecaca", borderWidth: 1, borderRadius: 8, padding: 10, gap: 6 },
  message: { color: colors.danger, fontSize: 14 },
  toggle: { color: colors.primary, fontSize: 13, textDecorationLine: "underline" },
  detail: { fontFamily: "monospace", fontSize: 11, color: colors.text },
});
