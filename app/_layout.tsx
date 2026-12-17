import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { PixelifySans_700Bold } from "@expo-google-fonts/pixelify-sans/700Bold";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { Head } from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppShell } from "../src/shell";
import { AppProvider } from "../src/state";
import { Busy, colors, KeyboardViewport } from "../src/ui";

export default function Layout() {
  const [loaded, error] = useFonts({ DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, PixelifySans_700Bold });
  if (!loaded && !error) {
    return <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.paper }}><Busy /></View>;
  }
  return <SafeAreaProvider style={{ backgroundColor: colors.paper }}>
    <Head><title>GimmeChocolate</title></Head>
    <StatusBar style="dark" />
    <AppProvider>
      <KeyboardViewport>
        <AppShell><Slot /></AppShell>
      </KeyboardViewport>
    </AppProvider>
  </SafeAreaProvider>;
}
