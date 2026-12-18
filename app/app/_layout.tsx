import React from "react";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Login } from "@/components/Login";
import { Shell } from "@/components/Shell";
import { StoreProvider, useStore } from "@/lib/store";
import { fontFiles, PrefsContext, useColors } from "@/lib/theme";

function Gate() {
  const c = useColors();
  const { ready, session } = useStore();
  if (!ready) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}><ActivityIndicator color={c.violet} /></View>;
  }
  if (!session) return <Login />;
  return (
    <Shell>
      <Slot />
    </Shell>
  );
}

function Themed({ children }: { children: React.ReactNode }) {
  const { prefs } = useStore();
  return <PrefsContext.Provider value={prefs}>{children}</PrefsContext.Provider>;
}

export default function RootLayout() {
  const [loaded] = useFonts(fontFiles);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Themed>
          <StatusBar style="auto" />
          <Gate />
        </Themed>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
