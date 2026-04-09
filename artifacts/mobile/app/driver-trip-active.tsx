import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

export default function DriverTripActiveScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const progress = 73;
  const distanceDone = 6.2;
  const distanceTotal = 8.5;
  const passengers = activeTrip?.bookedSeats ?? 14;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 40, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Back */}
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Feather name="arrow-left" size={22} color={colors.primary} />
      </Pressable>

      {/* Top status bar */}
      <View style={styles.topRow}>
        <View style={[styles.routeCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.routeLabel, { color: colors.primary }]}>CURRENT ROUTE</Text>
          <Text style={[styles.routeName, { color: colors.foreground }]}>{activeTrip?.route ?? "Maadi — Tahrir Square"}</Text>
          <View style={styles.etaRow}>
            <Feather name="clock" size={13} color={colors.mutedForeground} />
            <Text style={[styles.etaText, { color: colors.mutedForeground }]}>ETA: 12 mins</Text>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <View style={[styles.gpsPill, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.gpsDot} />
            <Text style={[styles.gpsText, { color: colors.foreground }]}>GPS: Strong</Text>
          </View>
          <View style={[styles.passengerCard, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={[styles.passengerIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name="users" size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.passengerLabel, { color: colors.mutedForeground }]}>OCCUPANCY</Text>
              <Text style={[styles.passengerNum, { color: colors.foreground }]}>{passengers} Pass.</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Map placeholder */}
      <View style={[styles.mapBox, { backgroundColor: colors.surfaceContainerHigh }]}>
        <Feather name="map" size={48} color={colors.border} />
        <Text style={[styles.mapLabel, { color: colors.mutedForeground }]}>Live Map · GPS Active</Text>
        <View style={[styles.mapOverlay, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Feather name="navigation" size={16} color={colors.foreground} />
          <Text style={[styles.mapOverlayText, { color: colors.foreground }]}>Verify GPS Location</Text>
        </View>
      </View>

      {/* Progress Card */}
      <View style={[styles.progressCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.progressHeader}>
          <View>
            <Text style={[styles.progressTitle, { color: colors.foreground }]}>Trip Progress</Text>
            <Text style={[styles.progressSub, { color: colors.mutedForeground }]}>
              {distanceDone} km / {distanceTotal} km completed
            </Text>
          </View>
          <Text style={[styles.progressPercent, { color: colors.primary }]}>{progress}%</Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: colors.surfaceContainerHighest }]}>
          <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${progress}%` }]} />
        </View>
        <View style={styles.progressStats}>
          {[
            { icon: "activity" as const, label: "SPEED", value: "45 km/h" },
            { icon: "dollar-sign" as const, label: "EARNINGS", value: `EGP ${((distanceDone / distanceTotal) * 720).toFixed(0)}` },
            { icon: "clock" as const, label: "ELAPSED", value: "47 min" },
          ].map((s) => (
            <View key={s.label} style={styles.progressStat}>
              <View style={[styles.progressStatIcon, { backgroundColor: colors.surfaceContainerLow }]}>
                <Feather name={s.icon} size={16} color={colors.onSurfaceVariant} />
              </View>
              <View>
                <Text style={[styles.progressStatLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
                <Text style={[styles.progressStatValue, { color: colors.foreground }]}>{s.value}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <Pressable
          style={({ pressed }) => [
            styles.quickActionBtn,
            { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="bell" size={20} color={colors.primary} />
          <Text style={[styles.quickActionText, { color: colors.foreground }]}>Remind Rider</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.quickActionBtn,
            { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="message-circle" size={20} color={colors.primary} />
          <Text style={[styles.quickActionText, { color: colors.foreground }]}>Message</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.quickActionBtn,
            { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
          ]}
          onPress={() => router.push("/(driver-tabs)/trips")}
        >
          <Feather name="list" size={20} color={colors.primary} />
          <Text style={[styles.quickActionText, { color: colors.foreground }]}>Seat Map</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.quickActionBtn,
            { backgroundColor: "#fef3c7", opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="shield" size={20} color="#d97706" />
          <Text style={[styles.quickActionText, { color: "#92400e" }]}>Safety</Text>
        </Pressable>
      </View>

      {/* End Trip */}
      <Pressable
        onPress={() => router.push("/driver-end-trip")}
        style={({ pressed }) => [styles.endTripBtn, { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
      >
        <Feather name="check-circle" size={18} color={colors.primary} />
        <Text style={[styles.endTripText, { color: colors.primary }]}>End Trip / إنهاء الرحلة</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 16 },
  topRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  routeCard: { flex: 1, borderRadius: 16, padding: 16, gap: 6 },
  routeLabel: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { fontSize: 15, fontWeight: "800", lineHeight: 20 },
  etaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  etaText: { fontSize: 13, fontWeight: "500" },
  gpsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  gpsDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#22c55e" },
  gpsText: { fontSize: 11, fontWeight: "700" },
  passengerCard: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, padding: 12 },
  passengerIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  passengerLabel: { fontSize: 9, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 },
  passengerNum: { fontSize: 15, fontWeight: "800" },
  mapBox: {
    height: 180,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    gap: 8,
    position: "relative",
  },
  mapLabel: { fontSize: 14, fontWeight: "500" },
  mapOverlay: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    position: "absolute",
    bottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  mapOverlayText: { fontSize: 13, fontWeight: "700" },
  progressCard: { borderRadius: 20, padding: 20, marginBottom: 16, gap: 16 },
  progressHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  progressTitle: { fontSize: 18, fontWeight: "800" },
  progressSub: { fontSize: 13, fontWeight: "400", marginTop: 2 },
  progressPercent: { fontSize: 28, fontWeight: "900" },
  progressBar: { height: 10, borderRadius: 999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 999 },
  progressStats: { flexDirection: "row", gap: 16 },
  progressStat: { flexDirection: "row", alignItems: "center", gap: 10 },
  progressStatIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  progressStatLabel: { fontSize: 9, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  progressStatValue: { fontSize: 13, fontWeight: "700" },
  quickActions: { flexDirection: "row", gap: 8, marginBottom: 16 },
  quickActionBtn: { flex: 1, alignItems: "center", gap: 8, padding: 14, borderRadius: 14 },
  quickActionText: { fontSize: 11, fontWeight: "600", textAlign: "center" },
  endTripBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  endTripText: { fontSize: 16, fontWeight: "700" },
});
