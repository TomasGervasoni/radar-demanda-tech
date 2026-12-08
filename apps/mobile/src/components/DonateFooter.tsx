import { Linking, Pressable, Text } from "react-native";
import { colors } from "@/components/theme";

/** Bloque discreto al final de cada pantalla. Solo aparece si EXPO_PUBLIC_DONATE_URL está configurada. */
export function DonateFooter() {
  const url = process.env.EXPO_PUBLIC_DONATE_URL;
  if (url === undefined || url === "") return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(url)} style={{ paddingVertical: 16 }}>
      <Text style={{ textAlign: "center", fontSize: 12, color: colors.muted }}>
        ¿Te sirvió? <Text style={{ textDecorationLine: "underline" }}>Apoyá el proyecto</Text> con una donación (opcional)
      </Text>
    </Pressable>
  );
}
