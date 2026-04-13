import { Stack } from "expo-router";
import React from "react";

export default function DriverRootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="waiting" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="shift" />
      <Stack.Screen name="departure" />
      <Stack.Screen name="trip-active" />
      <Stack.Screen name="end-trip" />
      <Stack.Screen name="trip-report" />
    </Stack>
  );
}
