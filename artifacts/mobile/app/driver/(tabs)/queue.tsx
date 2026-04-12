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

export default function DriverQueueScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, queue, joinQueue, leaveQueue, markArrived, endShift } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const isIdle = queue.status === "idle";
  const isInQueue = queue.status === "in_queue";
  const isLoading = queue.status === "loading";
  const isDeparted = queue.status === "departed";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.statusBadge, { backgroundColor: colors.secondaryContainer }]}>
          <Text style={[styles.statusBadgeText, { color: colors.primary }]}>
            {isIdle ? "Not In Queue" : isInQueue ? "Active Queue" : isLoading ? "At Station" : "Departed"}
          </Text>
        </View>
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>
          {driver?.station ?? "Cairo Gateway Terminal"}
        </Text>
        <Text style={[styles.pageSub, { color: colors.mutedForeground }]}>
          {isIdle ? "You are not in the queue yet" : "Updated just now"}
        </Text>
      </View>

      {/* Position Hero */}
      {!isIdle && (
        <View style={styles.positionHero}>
          <View style={[styles.positionCircle, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.border }]}>
            <Text style={[styles.positionLabel, { color: colors.mutedForeground }]}>Position</Text>
            <Text style={[styles.positionNum, { color: colors.primary }]}>
              {isLoading ? "1" : isDeparted ? "—" : String(queue.position)}
            </Text>
            {isLoading && (
              <View style={styles.loadingRow}>
                <Feather name="trending-down" size={12} color="#16a34a" />
                <Text style={[styles.loadingText, { color: "#16a34a" }]}>Loading now</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Stats Grid */}
      {!isIdle && (
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="users" size={20} color={colors.primary} />
            <Text style={[styles.statNum, { color: colors.foreground }]}>{queue.totalDrivers}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Drivers Total</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="clock" size={20} color="#602100" />
            <Text style={[styles.statNum, { color: colors.foreground }]}>
              {queue.estimatedWaitMinutes > 0 ? `~${queue.estimatedWaitMinutes}m` : "—"}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Est. Wait</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="navigation" size={20} color="#16a34a" />
            <Text style={[styles.statNum, { color: colors.foreground }]}>
              {queue.position > 0 ? queue.position - 1 : 0}
            </Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Ahead</Text>
          </View>
        </View>
      )}

      {/* Idle state - Join CTA */}
      {isIdle && (
        <View style={[styles.idleCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={[styles.idleIcon, { backgroundColor: "#e8f0fe" }]}>
            <Feather name="list" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.idleTitle, { color: colors.foreground }]}>Not in Queue</Text>
          <Text style={[styles.idleSub, { color: colors.mutedForeground }]}>
            Drive to your station and tap "I have arrived" to join the queue.
          </Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        {isIdle && (
          <Pressable
            onPress={joinQueue}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={styles.primaryBtnTitle}>I have arrived</Text>
            <Text style={styles.primaryBtnSub}>لقد وصلت</Text>
            <Feather name="arrow-right" size={24} color="#fff" />
          </Pressable>
        )}

        {isInQueue && (
          <>
            <Pressable
              onPress={markArrived}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <Text style={styles.primaryBtnTitle}>At the station</Text>
              <Text style={styles.primaryBtnSub}>وصلت للمحطة</Text>
              <Feather name="map-pin" size={24} color="#fff" />
            </Pressable>
            <Pressable
              onPress={endShift}
              style={({ pressed }) => [styles.ghostBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Text style={[styles.ghostBtnText, { color: colors.mutedForeground }]}>End Shift</Text>
            </Pressable>
          </>
        )}

        {isLoading && (
          <>
            <View style={[styles.loadingCard, { backgroundColor: "#dcfce7", borderColor: "#16a34a" }]}>
              <Feather name="check-circle" size={20} color="#16a34a" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.loadingCardTitle, { color: "#166534" }]}>You're at the gate!</Text>
                <Text style={[styles.loadingCardSub, { color: "#15803d" }]}>
                  Start loading passengers. Tap "Depart Station" when ready.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push("/driver/departure")}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: "#16a34a", opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <Text style={styles.primaryBtnTitle}>Depart Station</Text>
              <Text style={styles.primaryBtnSub}>مغادرة المحطة</Text>
              <Feather name="send" size={22} color="#fff" />
            </Pressable>
          </>
        )}

        {isDeparted && (
          <View style={[styles.departedCard, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="navigation" size={28} color={colors.primary} />
            <Text style={[styles.departedTitle, { color: colors.foreground }]}>Trip in Progress</Text>
            <Text style={[styles.departedSub, { color: colors.mutedForeground }]}>
              You have left the queue. Complete your trip to re-join.
            </Text>
            <Pressable
              onPress={() => router.push("/driver/trip-active")}
              style={({ pressed }) => [
                styles.viewTripBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.viewTripBtnText}>View Live Trip</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { gap: 8, marginBottom: 24 },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  pageTitle: { fontSize: 26, fontWeight: "800" },
  pageSub: { fontSize: 14, fontWeight: "500" },
  positionHero: { alignItems: "center", marginBottom: 24, paddingVertical: 16 },
  positionCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    gap: 4,
  },
  positionLabel: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  positionNum: { fontSize: 80, fontWeight: "900", lineHeight: 88 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  loadingText: { fontSize: 12, fontWeight: "700" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "flex-start",
    gap: 6,
  },
  statNum: { fontSize: 22, fontWeight: "800" },
  statLabel: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  idleCard: { borderRadius: 20, padding: 28, alignItems: "center", gap: 14, marginBottom: 24 },
  idleIcon: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  idleTitle: { fontSize: 20, fontWeight: "800" },
  idleSub: { fontSize: 14, fontWeight: "500", textAlign: "center", lineHeight: 20 },
  actions: { gap: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 24,
  },
  primaryBtnTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  primaryBtnSub: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: "600", flex: 1, marginLeft: 8 },
  ghostBtn: { alignItems: "center", paddingVertical: 14 },
  ghostBtnText: { fontSize: 14, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  loadingCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  loadingCardTitle: { fontSize: 15, fontWeight: "700" },
  loadingCardSub: { fontSize: 13, fontWeight: "500", marginTop: 2, lineHeight: 18 },
  departedCard: { borderRadius: 20, padding: 24, alignItems: "center", gap: 12 },
  departedTitle: { fontSize: 20, fontWeight: "800" },
  departedSub: { fontSize: 14, fontWeight: "500", textAlign: "center", lineHeight: 20 },
  viewTripBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 14 },
  viewTripBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
