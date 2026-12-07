import { NativeTabs } from "expo-router/native-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet } from "react-native";
import "@/lib/alerts"; // registra la tarea en segundo plano al arrancar
import { ConnectionBanner } from "@/components/ConnectionBanner";
import { colors } from "@/components/theme";
import { ConnectionProvider } from "@/lib/connection";
import { SessionProvider } from "@/lib/session";

export default function RootLayout() {
  return (
    <SessionProvider>
      <ConnectionProvider>
        <SafeAreaView edges={["top"]} style={styles.top}>
          <ConnectionBanner />
        </SafeAreaView>
        <NativeTabs backgroundColor={colors.card} labelStyle={{ selected: { color: colors.primary } }}>
          <NativeTabs.Trigger name="index">
            <NativeTabs.Trigger.Label>Perfil comodín</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon src={require("@/assets/images/tabIcons/home.png")} renderingMode="template" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="ofertas">
            <NativeTabs.Trigger.Label>Ofertas</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon src={require("@/assets/images/tabIcons/explore.png")} renderingMode="template" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="cuenta">
            <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon src={require("@/assets/images/tabIcons/home.png")} renderingMode="template" />
          </NativeTabs.Trigger>
        </NativeTabs>
      </ConnectionProvider>
    </SessionProvider>
  );
}

const styles = StyleSheet.create({ top: { backgroundColor: colors.card } });
