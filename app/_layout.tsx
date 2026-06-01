import {
    DarkTheme,
    DefaultTheme,
    ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PaperProvider } from "react-native-paper";

import { buildPaperTheme } from "@/lib/theme";
import { useAuthBootstrap } from "../hooks/use-auth-bootstrap";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme() ?? "light";
  const paperTheme = buildPaperTheme(colorScheme);

  useAuthBootstrap();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <PaperProvider theme={paperTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="login" />
            <Stack.Screen name="register" />
            <Stack.Screen name="verification-pending" />
            <Stack.Screen name="trips-history" />
            <Stack.Screen name="trip/[id]" />
            <Stack.Screen name="booking-requests" />
            <Stack.Screen name="live-tracking/[tripId]" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="sos" />
            <Stack.Screen name="admin/index" />
          </Stack>
        </PaperProvider>
      </ThemeProvider>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}
