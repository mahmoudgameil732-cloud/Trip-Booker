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

import { QUEUE_ENABLED, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

const SHIFT_LABELS: Record<string, string> = {
  morning: "Morning · 06:00 AM – 02:00 PM",
  afternoon: "Afternoon · 02:00 PM – 10:00 PM",
  night: "Night · 10:00 PM – 06:00 AM",
};

export default function DriverHomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, queue, activeTrip, shiftEndedExternally, clearEndedShift } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  // Treat driver as offline if their shift was ended externally
  const isOnShift = !shiftEndedExternally && queue.status !== "idle";
  const tripActive = activeTrip?.startedAt != null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: bottomPad }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.primary }]}>
        <View>
          <Text style={styles.greeting}>
            Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"},
          </Text>
          <Text style={styles.driverName}>{driver?.name ?? "Captain"}</Text>
          <Text style={styles.driverSub}>{driver?.vehicleType === "microbus" ? "Microbus" : "Car"} · {driver?.vehicleNumber}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: isOnShift ? "#22c55e" : "rgba(255,255,255,0.2)" }]}>
          <View style={[styles.statusDot, { backgroundColor: isOnShift ? "#fff" : "rgba(255,255,255,0.5)" }]} />
          <Text style={styles.statusText}>{isOnShift ? "On Shift" : "Offline"}</Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* Shift ended externally — full CTA to request new shift */}
        {shiftEndedExternally ? (
          <>
            <View style={[styles.shiftEndedCard, { backgroundColor: "#fef2f2", borderColor: "#fca5a5" }]}>
              <View style={styles.shiftEndedIcon}>
                <Feather name="alert-octagon" size={22} color="#dc2626" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.shiftEndedTitle, { color: "#dc2626" }]}>Shift Ended by Admin</Text>
                <Text style={[styles.shiftEndedSub, { color: "#b91c1c" }]}>
                  تم إنهاء شيفتك من قِبل المشرف{"\n"}You must request a new shift to continue working.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push("/driver/shift")}
              style={({ pressed }) => [
                styles.startShiftBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <View>
                <Text style={styles.startShiftTitle}>Request New Shift</Text>
                <Text style={styles.startShiftSub}>طلب شيفت جديد من المشرف</Text>
              </View>
              <View style={styles.playIcon}>
                <Feather name="send" size={22} color={colors.primary} />
              </View>
            </Pressable>
          </>
        ) : !isOnShift ? (
          <Pressable
            onPress={() => router.push("/driver/shift")}
            style={({ pressed }) => [
              styles.startShiftBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <View>
              <Text style={styles.startShiftTitle}>Request Shift</Text>
              <Text style={styles.startShiftSub}>طلب شيفت · بدء العمل</Text>
            </View>
            <View style={styles.playIcon}>
              <Feather name="play" size={24} color={colors.primary} />
            </View>
          </Pressable>
        ) : tripActive ? (
          <Pressable
            onPress={() => router.push("/driver/trip-active")}
            style={({ pressed }) => [
              styles.activeTripBtn,
              { backgroundColor: "#16a34a", opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Feather name="navigation" size={22} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.activeTripTitle}>Trip In Progress</Text>
              <Text style={styles.activeTripSub}>{activeTrip?.route}</Text>
            </View>
            <Feather name="chevron-right" size={22} color="#fff" />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => router.push("/driver/departure")}
            style={({ pressed }) => [
              styles.activeTripBtn,
              { backgroundColor: colors.primaryContainer, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Feather name="clock" size={22} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.activeTripTitle}>Ready to Depart</Text>
              <Text style={styles.activeTripSub}>Tap to view departure screen</Text>
            </View>
            <Feather name="chevron-right" size={22} color="#fff" />
          </Pressable>
        )}

        {/* Bento stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest }]}>
            <Feather name="map-pin" size={22} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>{driver?.station?.split(" ")[0]}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Station</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest }]}>
            <Feather name="calendar" size={22} color={colors.secondary} />
            <Text style={[styles.statValue, { color: colors.foreground }]}>
              {QUEUE_ENABLED ? (queue.status === "idle" ? "—" : `#${queue.position}`) : "On"}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
              {QUEUE_ENABLED ? "Queue" : "Schedule"}
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest }]}>
            <Feather name="star" size={22} color="#f59e0b" />
            <Text style={[styles.statValue, { color: colors.foreground }]}>{driver?.rating?.toFixed(1) ?? "—"}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Rating</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest }]}>
            <Feather name="navigation" size={22} color="#16a34a" />
            <Text style={[styles.statValue, { color: colors.foreground }]}>{driver?.totalTrips ?? 0}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Trips</Text>
          </View>
        </View>

        {/* Shift info */}
        <View style={[styles.shiftCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.shiftCardHeader}>
            <View style={[styles.shiftIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name="clock" size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.shiftLabel, { color: colors.mutedForeground }]}>Current Shift</Text>
              <Text style={[styles.shiftValue, { color: colors.foreground }]}>
                {SHIFT_LABELS[driver?.shift ?? "morning"]}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/driver/shift")}
            style={({ pressed }) => [styles.changeShiftBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.changeShiftText, { color: colors.primary }]}>Change Shift</Text>
          </Pressable>
        </View>

        {/* Quick Actions */}
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {[
            QUEUE_ENABLED
              ? { icon: "list" as const, label: "View Queue", sub: queue.status === "idle" ? "Not in queue" : `Position #${queue.position}`, route: "/driver/queue" as const }
              : { icon: "calendar" as const, label: "My Schedule", sub: "View upcoming trips", route: "/driver/queue" as const },
            { icon: "navigation" as const, label: "Active Trip", sub: activeTrip ? activeTrip.route : "No active trip", route: "/driver/trip-active" as const },
            { icon: "dollar-sign" as const, label: "Earnings", sub: "Today's summary", route: "/driver/end-trip" as const },
            { icon: "user" as const, label: "My Profile", sub: "View & edit", route: "/driver/profile" as const },
          ].map((action) => (
            <Pressable
              key={action.label}
              onPress={() => router.push(action.route)}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: colors.surfaceContainerLowest }]}>
                <Feather name={action.icon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.foreground }]}>{action.label}</Text>
              <Text style={[styles.actionSub, { color: colors.mutedForeground }]} numberOfLines={1}>{action.sub}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  greeting: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontWeight: "500" },
  driverName: { color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 2 },
  driverSub: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: "500", marginTop: 2 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  body: { padding: 20, gap: 16 },
  startShiftBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 20,
    paddingVertical: 28,
    paddingHorizontal: 28,
  },
  startShiftTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  startShiftSub: { color: "rgba(255,255,255,0.8)", fontSize: 16, fontWeight: "600", marginTop: 2 },
  playIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  activeTripBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 22,
  },
  activeTripTitle: { color: "#fff", fontSize: 17, fontWeight: "700" },
  activeTripSub: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: "500" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    flex: 1,
    minWidth: "44%",
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  shiftCard: {
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  shiftCardHeader: { flexDirection: "row", alignItems: "center", gap: 14, flex: 1 },
  shiftIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  shiftLabel: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  shiftValue: { fontSize: 13, fontWeight: "700", marginTop: 2 },
  changeShiftBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  changeShiftText: { fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 18, fontWeight: "800", marginTop: 4 },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  actionCard: {
    flex: 1,
    minWidth: "44%",
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  actionLabel: { fontSize: 14, fontWeight: "700" },
  actionSub: { fontSize: 12, fontWeight: "500" },
  shiftEndedCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
  },
  shiftEndedIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
  },
  shiftEndedTitle: { fontSize: 15, fontWeight: "800", marginBottom: 3 },
  shiftEndedSub: { fontSize: 12, fontWeight: "500", lineHeight: 18 },
});
