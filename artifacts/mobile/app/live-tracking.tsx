import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useBookings } from "@/context/BookingContext";

const PROGRESS_STEPS = [
  { label: "Departed", icon: "check-circle" as const, done: true },
  { label: "En Route", icon: "navigation" as const, done: true, active: true },
  { label: "Near Destination", icon: "map-pin" as const, done: false },
  { label: "Arrived", icon: "flag" as const, done: false },
];

export default function LiveTrackingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { getBooking } = useBookings();

  const booking = getBooking(bookingId ?? "");
  const [eta, setEta] = useState(87);
  const [progress, setProgress] = useState(38);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setEta((prev) => Math.max(0, prev - 1));
      setProgress((prev) => Math.min(100, prev + 0.5));
    }, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const trip = booking?.trip;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad, backgroundColor: colors.primary },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <Pressable style={styles.backBtn}>
          <Feather name="more-vertical" size={20} color="#fff" />
        </Pressable>
      </View>

      {/* Map Placeholder */}
      <View style={[styles.mapArea, { backgroundColor: colors.surfaceContainerLow }]}>
        <View style={styles.mapContent}>
          {/* Simulated map with route line */}
          <View style={[styles.mapCard, { backgroundColor: colors.card }]}>
            <View style={styles.mapRoute}>
              <View style={[styles.mapDot, { backgroundColor: colors.primary }]} />
              <View style={[styles.mapLine, { backgroundColor: colors.primary }]}>
                <View style={[styles.busMarker, { backgroundColor: colors.primary }]}>
                  <Feather name="truck" size={12} color="#fff" />
                </View>
              </View>
              <View style={[styles.mapDotEnd, { backgroundColor: colors.destructive }]} />
            </View>
            <View style={styles.mapLabels}>
              <Text style={[styles.mapLabel, { color: colors.foreground }]}>{trip?.from ?? "Cairo"}</Text>
              <Text style={[styles.mapLabel, { color: colors.foreground }]}>{trip?.to ?? "Alexandria"}</Text>
            </View>
          </View>

          {/* Live Indicator */}
          <View style={[styles.liveChip, { backgroundColor: "#ff4444" }]}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>
      </View>

      {/* Info Panel */}
      <View style={[styles.panel, { backgroundColor: colors.card }]}>
        {/* ETA */}
        <View style={styles.etaRow}>
          <View>
            <Text style={[styles.etaLabel, { color: colors.mutedForeground }]}>Estimated Arrival</Text>
            <Text style={[styles.etaValue, { color: colors.foreground }]}>
              {eta} min
            </Text>
          </View>
          <View style={[styles.etaBadge, { backgroundColor: colors.successContainer }]}>
            <Feather name="clock" size={14} color={colors.success} />
            <Text style={[styles.etaBadgeText, { color: colors.success }]}>On Time</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <View
            style={[styles.progressFill, { width: `${progress}%`, backgroundColor: colors.primary }]}
          />
        </View>
        <View style={styles.progressLabels}>
          <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>{trip?.from ?? "Cairo"}</Text>
          <Text style={[styles.progressPct, { color: colors.primary }]}>{Math.round(progress)}%</Text>
          <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>{trip?.to ?? "Alexandria"}</Text>
        </View>

        {/* Steps */}
        <View style={styles.steps}>
          {PROGRESS_STEPS.map((step, idx) => (
            <View key={step.label} style={styles.step}>
              <View
                style={[
                  styles.stepIcon,
                  {
                    backgroundColor: step.done
                      ? step.active
                        ? colors.primary
                        : colors.successContainer
                      : colors.surfaceContainerLow,
                  },
                ]}
              >
                <Feather
                  name={step.icon}
                  size={14}
                  color={step.done ? (step.active ? "#fff" : colors.success) : colors.mutedForeground}
                />
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  {
                    color: step.done
                      ? step.active
                        ? colors.primary
                        : colors.success
                      : colors.mutedForeground,
                    fontWeight: step.active ? "700" : "500",
                  },
                ]}
              >
                {step.label}
              </Text>
              {idx < PROGRESS_STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepConnector,
                    { backgroundColor: step.done ? colors.success : colors.border },
                  ]}
                />
              )}
            </View>
          ))}
        </View>

        {/* Trip Info */}
        {booking && (
          <View style={[styles.tripInfo, { backgroundColor: colors.surfaceContainerLow }]}>
            <View style={styles.tripInfoRow}>
              <Feather name="tag" size={14} color={colors.mutedForeground} />
              <Text style={[styles.tripInfoText, { color: colors.mutedForeground }]}>
                {booking.bookingRef}
              </Text>
            </View>
            <View style={styles.tripInfoRow}>
              <Feather name="users" size={14} color={colors.mutedForeground} />
              <Text style={[styles.tripInfoText, { color: colors.mutedForeground }]}>
                Seats: {booking.seats.join(", ")}
              </Text>
            </View>
          </View>
        )}

        {/* Driver Profile Card */}
        <View style={[styles.driverCard, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
          <View style={[styles.driverAvatar, { backgroundColor: colors.primary }]}>
            <Feather name="user" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.driverName, { color: colors.foreground }]}>Ahmed Hassan</Text>
            <Text style={[styles.driverSub, { color: colors.mutedForeground }]}>
              {booking?.trip.operator ?? "East Delta"} · Plate: ABC-1234
            </Text>
            <View style={styles.driverRatingRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Feather key={s} name="star" size={11} color={s <= 4 ? "#f59e0b" : colors.border} />
              ))}
              <Text style={[styles.driverRatingText, { color: colors.mutedForeground }]}>4.8 · 312 trips</Text>
            </View>
          </View>
          <Pressable style={[styles.callBtn, { backgroundColor: colors.primary }]}>
            <Feather name="phone" size={16} color="#fff" />
          </Pressable>
        </View>

        {/* Safety Hub */}
        <Pressable
          style={({ pressed }) => [
            styles.safetyBtn,
            { backgroundColor: "#ffdad6", borderColor: colors.destructive, opacity: pressed ? 0.85 : 1 },
          ]}
          testID="safety-hub-btn"
        >
          <Feather name="shield" size={20} color={colors.destructive} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.safetyTitle, { color: colors.destructive }]}>Safety Hub</Text>
            <Text style={[styles.safetySub, { color: colors.destructive, opacity: 0.7 }]}>
              Emergency contacts · Share trip · Report issue
            </Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.destructive} />
        </Pressable>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="phone" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Driver</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              booking &&
              router.push({ pathname: "/rating", params: { bookingId: booking.id } })
            }
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="star" size={18} color={colors.warning} />
            <Text style={[styles.actionBtnText, { color: colors.warning }]}>Rate</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="share-2" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Share</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  mapArea: {
    flex: 1,
    minHeight: 200,
    maxHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  mapContent: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  mapCard: {
    width: "100%",
    padding: 24,
    borderRadius: 20,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  mapRoute: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  mapDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  mapLine: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  busMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#003178",
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  mapDotEnd: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  mapLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  mapLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  liveChip: {
    position: "absolute",
    top: 12,
    right: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#fff",
  },
  liveText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  panel: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  etaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  etaLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  etaValue: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  etaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  etaBadgeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: -8,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  progressPct: {
    fontSize: 11,
    fontWeight: "800",
  },
  steps: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  step: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLabel: {
    fontSize: 10,
    textAlign: "center",
  },
  stepConnector: {
    position: "absolute",
    top: 16,
    left: "60%",
    right: "-60%",
    height: 2,
    zIndex: -1,
  },
  tripInfo: {
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  tripInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tripInfoText: {
    fontSize: 13,
    fontWeight: "600",
  },
  driverCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  driverAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  driverName: {
    fontSize: 15,
    fontWeight: "700",
  },
  driverSub: {
    fontSize: 12,
    fontWeight: "500",
  },
  driverRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  driverRatingText: {
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 2,
  },
  callBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  safetyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  safetyTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  safetySub: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
