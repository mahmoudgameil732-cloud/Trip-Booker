import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type ShiftPeriod, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

const STATIONS = [
  "Ramses Square Central",
  "Giza Main Station",
  "Heliopolis Transit Hub",
  "Maadi Metro Interchange",
  "October City Terminal",
  "Alexandria Sidi Gaber",
];

const SHIFTS: { value: ShiftPeriod; label: string; labelAr: string; sub: string; icon: "sun" | "sunset" | "moon" }[] = [
  { value: "morning", label: "Morning", labelAr: "صباحي", sub: "06:00 AM – 02:00 PM", icon: "sun" },
  { value: "afternoon", label: "Afternoon", labelAr: "ظهر", sub: "02:00 PM – 10:00 PM", icon: "sunset" },
  { value: "night", label: "Night", labelAr: "ليل", sub: "10:00 PM – 06:00 AM", icon: "moon" },
];

export default function DriverShiftScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, updateShift, joinQueue } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [selectedShift, setSelectedShift] = useState<ShiftPeriod>(driver?.shift ?? "morning");
  const [selectedStation, setSelectedStation] = useState(driver?.station ?? "Ramses Square Central");

  function handleStartShift() {
    updateShift(selectedShift);
    joinQueue();
    router.replace("/(driver-tabs)/queue");
  }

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

      {/* Header */}
      <Text style={[styles.title, { color: colors.primary }]}>Shift Selection</Text>
      <Text style={[styles.subtitle, { color: colors.secondary }]}>
        Ready to start? Select your station and preferred shift period below.
      </Text>

      {/* Station Selection */}
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
            <Feather name="map-pin" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>Select Station</Text>
            <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>Choose your starting point</Text>
          </View>
        </View>

        <View style={styles.stationList}>
          {STATIONS.map((s) => {
            const active = selectedStation === s;
            return (
              <Pressable
                key={s}
                onPress={() => setSelectedStation(s)}
                style={[
                  styles.stationOption,
                  {
                    backgroundColor: active ? "#e8f0fe" : colors.surfaceContainerLow,
                    borderColor: active ? colors.primary : "transparent",
                  },
                ]}
              >
                <Feather name="navigation" size={14} color={active ? colors.primary : colors.outline} />
                <Text style={[styles.stationText, { color: active ? colors.primary : colors.onSurface }]}>
                  {s}
                </Text>
                {active && <Feather name="check" size={14} color={colors.primary} style={{ marginLeft: "auto" }} />}
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.nearbyNote, { backgroundColor: colors.surfaceContainerLow }]}>
          <Feather name="info" size={14} color="#602100" />
          <Text style={[styles.nearbyText, { color: colors.onSurfaceVariant }]}>
            Your current location is nearest to{" "}
            <Text style={{ color: colors.foreground, fontWeight: "700" }}>{selectedStation}</Text>.
          </Text>
        </View>
      </View>

      {/* Shift Period */}
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardHeaderIcon, { backgroundColor: colors.secondaryContainer }]}>
            <Feather name="clock" size={18} color={colors.secondary} />
          </View>
          <View>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>Shift Period</Text>
            <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>Choose your timing</Text>
          </View>
        </View>

        <View style={styles.shiftList}>
          {SHIFTS.map((s) => {
            const active = selectedShift === s.value;
            return (
              <Pressable
                key={s.value}
                onPress={() => setSelectedShift(s.value)}
                style={[
                  styles.shiftOption,
                  {
                    backgroundColor: active ? "#e8f0fe" : colors.surfaceContainerLow,
                    borderColor: active ? colors.primary : "transparent",
                  },
                ]}
              >
                <Feather name={s.icon} size={20} color={active ? colors.primary : colors.onSurfaceVariant} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.shiftLabel, { color: active ? colors.primary : colors.onSurface }]}>
                    {s.label} ({s.labelAr})
                  </Text>
                  <Text style={[styles.shiftSub, { color: active ? "#4f5e82" : colors.mutedForeground }]}>{s.sub}</Text>
                </View>
                {active && <Feather name="check-circle" size={18} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Start Shift CTA */}
      <Pressable
        onPress={handleStartShift}
        style={({ pressed }) => [styles.startBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
      >
        <Feather name="play" size={20} color="#fff" />
        <View>
          <Text style={styles.startBtnTitle}>Start Shift</Text>
          <Text style={styles.startBtnSub}>بدء الشيفت</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 20 },
  title: { fontSize: 36, fontWeight: "800", lineHeight: 42, marginBottom: 8 },
  subtitle: { fontSize: 15, fontWeight: "500", marginBottom: 24, lineHeight: 20 },
  card: { borderRadius: 20, padding: 20, marginBottom: 16, gap: 16 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 14 },
  cardHeaderIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSub: { fontSize: 13, fontWeight: "400", marginTop: 2 },
  stationList: { gap: 8 },
  stationOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  stationText: { fontSize: 14, fontWeight: "600", flex: 1 },
  nearbyNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  nearbyText: { fontSize: 13, fontWeight: "400", flex: 1, lineHeight: 18 },
  shiftList: { gap: 8 },
  shiftOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  shiftLabel: { fontSize: 14, fontWeight: "700" },
  shiftSub: { fontSize: 12, fontWeight: "500", marginTop: 2 },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 22,
    borderRadius: 20,
    marginTop: 8,
  },
  startBtnTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  startBtnSub: { color: "rgba(255,255,255,0.8)", fontSize: 15, fontWeight: "600" },
});
