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

export default function DriverDepartureScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeTrip, startTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  function handleDepart() {
    startTrip();
    router.replace("/driver-trip-active");
  }

  const occupancy = activeTrip?.bookedSeats ?? 9;
  const total = activeTrip?.totalSeats ?? 14;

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

      {/* Status indicator */}
      <View style={styles.statusRow}>
        <View style={[styles.statusPill, { backgroundColor: "#e8f0fe", borderColor: colors.primary }]}>
          <View style={[styles.pulseDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.statusText, { color: colors.primary }]}>Ready for Departure</Text>
        </View>
      </View>

      {/* Status Bento Grid */}
      <View style={styles.statsGrid}>
        {/* Queue Status */}
        <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.statCardLabel, { color: colors.mutedForeground }]}>Queue Status</Text>
          <Text style={[styles.statCardNum, { color: colors.primary }]}>#1</Text>
          <Text style={[styles.statCardSub, { color: colors.mutedForeground }]}>at Station</Text>
          <View style={styles.activeRow}>
            <Feather name="check-circle" size={13} color="#16a34a" />
            <Text style={[styles.activeText, { color: "#16a34a" }]}>Active Loading</Text>
          </View>
        </View>

        {/* Capacity */}
        <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest, borderLeftWidth: 4, borderLeftColor: colors.primary }]}>
          <Text style={[styles.statCardLabel, { color: colors.mutedForeground }]}>Current Occupancy</Text>
          <Text style={[styles.statCardNum, { color: colors.primary }]}>{occupancy}</Text>
          <Text style={[styles.statCardSub, { color: colors.mutedForeground }]}>/ {total} Seats</Text>
          {occupancy >= total && (
            <View style={[styles.fullBadge, { backgroundColor: "#e8f0fe" }]}>
              <Text style={[styles.fullBadgeText, { color: colors.primary }]}>VEHICLE FULL</Text>
            </View>
          )}
        </View>
      </View>

      {/* Station Card */}
      <View style={[styles.stationCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.stationHeader}>
          <View style={[styles.stationIcon, { backgroundColor: "#e8f0fe" }]}>
            <Feather name="map-pin" size={28} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.stationBadge, { color: "#602100" }]}>Departure Station</Text>
            <Text style={[styles.stationName, { color: colors.foreground }]}>
              {activeTrip?.from ?? "Ramses Square Central"}
            </Text>
          </View>
        </View>

        {[
          { label: "Route", value: activeTrip?.route ?? "Cairo — Alexandria Express" },
          { label: "Departure Time", value: activeTrip?.departureTime ?? "10:30 AM" },
          { label: "Platform", value: "Zone B-12" },
        ].map((item) => (
          <View key={item.label} style={[styles.detailRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>{item.label}</Text>
            <Text style={[styles.detailValue, { color: colors.foreground }]}>{item.value}</Text>
          </View>
        ))}
      </View>

      {/* Rider Status */}
      <View style={[styles.riderCard, { backgroundColor: colors.surfaceContainerLow }]}>
        <View style={[styles.riderIcon, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Feather name="users" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.riderLabel, { color: colors.foreground }]}>Booked Riders</Text>
          <Text style={[styles.riderValue, { color: colors.mutedForeground }]}>{occupancy} / {total} Seats filled</Text>
        </View>
        <View style={[styles.nearbyBadge, { backgroundColor: "#e8f0fe" }]}>
          <Text style={[styles.nearbyBadgeText, { color: colors.primary }]}>NEARBY</Text>
        </View>
      </View>

      {/* DEPART Button */}
      <View style={[styles.departCard, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.departCardTitle, { color: colors.foreground }]}>Ready for Departure?</Text>
        <Text style={[styles.departCardSub, { color: colors.onSurfaceVariant }]}>
          The vehicle has reached maximum capacity. Your scheduled departure time was {activeTrip?.departureTime ?? "10:30 AM"}.
        </Text>

        <Pressable
          onPress={handleDepart}
          style={({ pressed }) => [
            styles.departBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
          ]}
        >
          <View>
            <Text style={styles.departBtnTitle}>Depart Station</Text>
            <Text style={styles.departBtnSub}>مغادرة المحطة</Text>
          </View>
          <Feather name="send" size={28} color="rgba(255,255,255,0.2)" />
        </Pressable>

        {/* Protocol note */}
        <View style={[styles.noteBox, { backgroundColor: "#ffdbcd", borderColor: "#853100" }]}>
          <View style={[styles.noteIcon, { backgroundColor: "#ffdbcd" }]}>
            <Feather name="info" size={18} color="#602100" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.noteTitle, { color: colors.foreground }]}>Queue Protocol Notification</Text>
            <Text style={[styles.noteBody, { color: colors.onSurfaceVariant }]}>
              Confirming departure will remove you from the current queue. The next driver in line will be automatically notified.
            </Text>
          </View>
        </View>
      </View>

      {/* Send Reminder */}
      <Pressable
        onPress={() => {}}
        style={({ pressed }) => [
          styles.reminderBtn,
          { borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
        ]}
      >
        <Feather name="bell" size={18} color={colors.primary} />
        <View>
          <Text style={[styles.reminderBtnTitle, { color: colors.foreground }]}>Send reminder to riders</Text>
          <Text style={[styles.reminderBtnSub, { color: colors.mutedForeground }]}>إرسال تنبيه للركاب</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 16 },
  statusRow: { marginBottom: 16 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  pulseDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: "700" },
  statsGrid: { flexDirection: "row", gap: 12, marginBottom: 16 },
  statCard: { flex: 1, borderRadius: 16, padding: 16, gap: 4 },
  statCardLabel: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 },
  statCardNum: { fontSize: 36, fontWeight: "900" },
  statCardSub: { fontSize: 13, fontWeight: "500" },
  activeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  activeText: { fontSize: 12, fontWeight: "600" },
  fullBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginTop: 4 },
  fullBadgeText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  stationCard: { borderRadius: 20, padding: 20, marginBottom: 12 },
  stationHeader: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 },
  stationIcon: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  stationBadge: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  stationName: { fontSize: 20, fontWeight: "800", marginTop: 2 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  detailLabel: { fontSize: 14, fontWeight: "500" },
  detailValue: { fontSize: 14, fontWeight: "700" },
  riderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  riderIcon: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  riderLabel: { fontSize: 15, fontWeight: "700" },
  riderValue: { fontSize: 13, fontWeight: "500", marginTop: 2 },
  nearbyBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  nearbyBadgeText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  departCard: { borderRadius: 24, padding: 24, gap: 16, marginBottom: 12 },
  departCardTitle: { fontSize: 20, fontWeight: "800" },
  departCardSub: { fontSize: 14, fontWeight: "400", lineHeight: 20 },
  departBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 24,
  },
  departBtnTitle: { color: "#fff", fontSize: 22, fontWeight: "900" },
  departBtnSub: { color: "rgba(255,255,255,0.85)", fontSize: 18, fontWeight: "600", marginTop: 2 },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  noteIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  noteTitle: { fontSize: 13, fontWeight: "700" },
  noteBody: { fontSize: 12, fontWeight: "400", lineHeight: 17, marginTop: 3 },
  reminderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  reminderBtnTitle: { fontSize: 16, fontWeight: "700" },
  reminderBtnSub: { fontSize: 13, fontWeight: "500", marginTop: 2 },
});
