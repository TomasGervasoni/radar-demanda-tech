import { NativeTabs } from "expo-router/native-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet } from "react-native";
import "@/lib/alerts"; // registra la tarea en segundo plano al arrancar
import { ConnectionBanner } from "@/components/ConnectionBanner";
import { colors } from "@/components/theme";
import { badgeText } from "@/lib/badge";
import { CompatibleProvider, useCompatible } from "@/lib/compatible";
import { ConnectionProvider } from "@/lib/connection";
import { SessionProvider } from "@/lib/session";

export default function RootLayout() {
  return (
    <SessionProvider>
      <ConnectionProvider>
        <CompatibleProvider>
        <Tabs />
        </CompatibleProvider>
      </ConnectionProvider>
    </SessionProvider>
  );
}

function Tabs() {
  const { count } = useCompatible();
  const badge = badgeText(count);
  return (
    <>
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
            <NativeTabs.Trigger.Badge hidden={badge === null}>{badge ?? ""}</NativeTabs.Trigger.Badge>
            <NativeTabs.Trigger.Icon src={require("@/assets/images/tabIcons/explore.png")} renderingMode="template" />
          </NativeTabs.Trigger>
          <NativeTabs.Trigger name="cuenta">
            <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
            <NativeTabs.Trigger.Icon src={require("@/assets/images/tabIcons/home.png")} renderingMode="template" />
          </NativeTabs.Trigger>
        </NativeTabs>
    </>
  );
}

const styles = StyleSheet.create({ top: { backgroundColor: colors.card } });
