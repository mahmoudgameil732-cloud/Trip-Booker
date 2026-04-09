import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/manrope";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { Text, TextInput } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { BookingProvider } from "@/context/BookingContext";
import { DriverProvider } from "@/context/DriverContext";
import { NotificationProvider } from "@/context/NotificationContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const oldTextRender = (Text as { defaultProps?: Record<string, unknown> }).defaultProps ?? {};
(Text as { defaultProps?: Record<string, unknown> }).defaultProps = {
  ...oldTextRender,
  style: [{ fontFamily: "Manrope_400Regular" }, (oldTextRender.style as object | undefined)],
};
const oldInputRender = (TextInput as { defaultProps?: Record<string, unknown> }).defaultProps ?? {};
(TextInput as { defaultProps?: Record<string, unknown> }).defaultProps = {
  ...oldInputRender,
  style: [{ fontFamily: "Manrope_400Regular" }, (oldInputRender.style as object | undefined)],
};
const FIRST_LAUNCH_KEY = "@muasla_first_launch_done";

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [firstLaunchChecked, setFirstLaunchChecked] = useState(false);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(FIRST_LAUNCH_KEY).then((val) => {
      if (!val) {
        setIsFirstLaunch(true);
        AsyncStorage.setItem(FIRST_LAUNCH_KEY, "done");
      }
      setFirstLaunchChecked(true);
    });
  }, []);

  useEffect(() => {
    if (isLoading || !firstLaunchChecked) return;

    const publicAuthScreens = new Set(["login", "signup", "splash"]);
    const driverScreens = new Set([
      "driver-splash",
      "driver-login",
      "driver-signup",
      "driver-waiting",
      "(driver-tabs)",
      "driver-shift",
      "driver-queue",
      "driver-departure",
      "driver-trip-active",
      "driver-end-trip",
    ]);

    const seg = segments[0] as string | undefined;
    const inDriverScreen = driverScreens.has(seg ?? "");
    const inPublicAuthScreen = publicAuthScreens.has(seg ?? "");
    const inRoleSelectScreen = seg === "role-select";
    const inProtectedRiderScreen =
      !inPublicAuthScreen && !inRoleSelectScreen && !inDriverScreen && seg !== undefined;

    if (inDriverScreen) return;

    if (inRoleSelectScreen) {
      if (!user) {
        router.replace("/login");
      }
      return;
    }

    if (!user && inProtectedRiderScreen) {
      router.replace(isFirstLaunch ? "/splash" : "/login");
    } else if (user && !user.roleConfirmed && !inPublicAuthScreen) {
      router.replace("/role-select");
    } else if (user && user.roleConfirmed && inPublicAuthScreen) {
      if (user.role === "driver") {
        router.replace("/(driver-tabs)/");
      } else {
        router.replace("/");
      }
    }
  }, [user, isLoading, segments, firstLaunchChecked, isFirstLaunch]);

  if (isLoading || !firstLaunchChecked) return null;

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(driver-tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="trip-results" />
      <Stack.Screen name="booking-details" />
      <Stack.Screen name="payment" />
      <Stack.Screen name="booking-confirmation" />
      <Stack.Screen name="digital-ticket" />
      <Stack.Screen name="live-tracking" />
      <Stack.Screen name="booking-detail" />
      <Stack.Screen name="rating" />
      <Stack.Screen name="splash" />
      <Stack.Screen name="role-select" />
      <Stack.Screen name="seat-selection" />
      <Stack.Screen name="driver-login" />
      <Stack.Screen name="driver-signup" />
      <Stack.Screen name="driver-waiting" />
      <Stack.Screen name="driver-shift" />
      <Stack.Screen name="driver-departure" />
      <Stack.Screen name="driver-trip-active" />
      <Stack.Screen name="driver-end-trip" />
      <Stack.Screen name="driver-splash" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <DriverProvider>
                <AuthProvider>
                  <BookingProvider>
                    <NotificationProvider>
                      <AuthGate>
                        <RootLayoutNav />
                      </AuthGate>
                    </NotificationProvider>
                  </BookingProvider>
                </AuthProvider>
              </DriverProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
