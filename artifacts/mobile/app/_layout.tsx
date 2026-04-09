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
    const publicScreens = new Set(["login", "signup", "splash"]);
    const inPublicScreen = publicScreens.has(segments[0] as string);
    const inProtectedScreen = !inPublicScreen && segments[0] !== undefined;

    if (!user && inProtectedScreen) {
      router.replace(isFirstLaunch ? "/splash" : "/login");
    } else if (user && inPublicScreen) {
      router.replace("/");
    }
  }, [user, isLoading, segments, firstLaunchChecked, isFirstLaunch]);

  if (isLoading || !firstLaunchChecked) return null;

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
      <Stack.Screen name="trip-results" options={{ headerShown: false }} />
      <Stack.Screen name="booking-details" options={{ headerShown: false }} />
      <Stack.Screen name="payment" options={{ headerShown: false }} />
      <Stack.Screen name="booking-confirmation" options={{ headerShown: false }} />
      <Stack.Screen name="digital-ticket" options={{ headerShown: false }} />
      <Stack.Screen name="live-tracking" options={{ headerShown: false }} />
      <Stack.Screen name="booking-detail" options={{ headerShown: false }} />
      <Stack.Screen name="rating" options={{ headerShown: false }} />
      <Stack.Screen name="splash" options={{ headerShown: false }} />
      <Stack.Screen name="seat-selection" options={{ headerShown: false }} />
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
              <AuthProvider>
                <BookingProvider>
                  <NotificationProvider>
                    <AuthGate>
                      <RootLayoutNav />
                    </AuthGate>
                  </NotificationProvider>
                </BookingProvider>
              </AuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
