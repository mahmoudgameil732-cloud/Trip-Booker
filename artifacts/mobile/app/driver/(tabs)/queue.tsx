import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { QUEUE_ENABLED, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";
import { api, type ApiTrip } from "@/lib/api";

const STATUS_COLOR: Record<string, string> = {
  scheduled: "#003178",
  active: "#16a34a",
  arrived: "#d97706",
  completed: "#64748b",
  cancelled: "#dc2626",
};

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  active: "In Progress",
  arrived: "Arrived",
  completed: "Completed",
  cancelled: "Cancelled",
};

function fmt12(t?: string | null) {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function formatDuration(min?: number | null) {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;
}

export default function DriverScheduleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, activeTrip, selectTripForDeparture, isLoading: driverLoading } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const [trips, setTrips] = useState<ApiTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!driver?.dbId) { setLoading(false); return; }
    try {
      const data = await api.trips.getDriverTrips(driver.dbId);
      // Sort: active first, then scheduled by departure time, then arrived/completed
      const sorted = [...data].sort((a, b) => {
        const order = { active: 0, scheduled: 1, arrived: 2, completed: 3, cancelled: 4 };
        const ao = order[a.status as keyof typeof order] ?? 5;
        const bo = order[b.status as keyof typeof order] ?? 5;
        if (ao !== bo) return ao - bo;
        return a.departureTime.localeCompare(b.departureTime);
      });
      setTrips(sorted);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [driver?.dbId]);

  useEffect(() => { loadTrips(); }, [loadTrips]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTrips();
  }, [loadTrips]);

  const currentTrip = trips.find(t => t.status === "active") ?? null;
  const upcomingTrips = trips.filter(t => t.status === "scheduled");
  const pastTrips = trips.filter(t => t.status === "completed" || t.status === "arrived" || t.status === "cancelled");

  function handleSelectTrip(trip: ApiTrip) {
    selectTripForDeparture(trip);
    router.push("/driver/departure");
  }

  if (loading || driverLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading schedule...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Trip Schedule</Text>
          <Text style={[styles.sub, { color: colors.mutedForeground }]}>
            جدول الرحلات · {trips.length} trip{trips.length !== 1 ? "s" : ""} total
          </Text>
        </View>
        <Pressable
          onPress={onRefresh}
          style={[styles.refreshBtn, { backgroundColor: colors.surfaceContainerLow }]}
        >
          <Feather name="refresh-cw" size={18} color={colors.primary} />
        </Pressable>
      </View>

      {/* Queue Disabled Notice */}
      {!QUEUE_ENABLED && (
        <View style={[styles.noticeBanner, { backgroundColor: "#e8f0fe", borderColor: "#93c5fd" }]}>
          <Feather name="info" size={15} color={colors.primary} />
          <Text style={[styles.noticeText, { color: colors.primary }]}>
            Schedule mode active — trips are assigned directly without queue
          </Text>
        </View>
      )}

      {/* Active Trip Card */}
      {currentTrip ? (
        <View style={[styles.activeTripCard, { backgroundColor: "#16a34a" }]}>
          <View style={styles.activeTripHeader}>
            <View style={styles.activeBadge}>
              <View style={styles.pulsingDot} />
              <Text style={styles.activeBadgeText}>TRIP IN PROGRESS · جاري الآن</Text>
            </View>
            <Text style={styles.activeTripRoute}>
              {currentTrip.fromCity} → {currentTrip.toCity}
            </Text>
            <View style={styles.activeTripMeta}>
              <Text style={styles.activeMetaText}>Departed: {fmt12(currentTrip.departureTime)}</Text>
              <Text style={styles.activeMetaText}>·</Text>
              <Text style={styles.activeMetaText}>{formatDuration(currentTrip.durationMinutes)}</Text>
              <Text style={styles.activeMetaText}>·</Text>
              <Text style={styles.activeMetaText}>{currentTrip.bookedSeats ?? 0}/{currentTrip.totalSeats ?? 14} riders</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/driver/trip-active")}
            style={({ pressed }) => [styles.activeViewBtn, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Feather name="navigation" size={16} color="#16a34a" />
            <Text style={[styles.activeViewBtnText, { color: "#16a34a" }]}>View Live Trip</Text>
          </Pressable>
        </View>
      ) : upcomingTrips.length === 0 && pastTrips.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={[styles.emptyIcon, { backgroundColor: "#e8f0fe" }]}>
            <Feather name="calendar" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Trips Assigned</Text>
          <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
            لم تُعيَّن لك رحلات بعد{"\n"}Contact dispatch or wait for admin to assign a trip.
          </Text>
        </View>
      ) : null}

      {/* Upcoming Trips */}
      {upcomingTrips.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Upcoming · القادمة ({upcomingTrips.length})
          </Text>
          {upcomingTrips.map((trip, idx) => (
            <Pressable
              key={trip.id}
              onPress={() => handleSelectTrip(trip)}
              style={({ pressed }) => [
                styles.tripCard,
                {
                  backgroundColor: colors.surfaceContainerLowest,
                  borderColor: idx === 0 ? colors.primary : colors.border,
                  borderWidth: idx === 0 ? 2 : 1,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              {idx === 0 && (
                <View style={[styles.nextBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.nextBadgeText}>NEXT TRIP · التالية</Text>
                </View>
              )}
              <View style={styles.tripCardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tripRoute, { color: colors.foreground }]}>
                    {trip.fromCity} → {trip.toCity}
                  </Text>
                  <Text style={[styles.tripTime, { color: colors.primary }]}>
                    {fmt12(trip.departureTime)}
                    {trip.arrivalTime ? ` → ${fmt12(trip.arrivalTime)}` : ""}
                  </Text>
                </View>
                <View style={[styles.tripStatusBadge, { backgroundColor: STATUS_COLOR[trip.status] + "22" }]}>
                  <Text style={[styles.tripStatusText, { color: STATUS_COLOR[trip.status] }]}>
                    {STATUS_LABEL[trip.status] ?? trip.status}
                  </Text>
                </View>
              </View>

              <View style={[styles.tripStats, { borderTopColor: colors.border }]}>
                <View style={styles.tripStat}>
                  <Feather name="users" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.tripStatText, { color: colors.mutedForeground }]}>
                    {trip.bookedSeats ?? 0}/{trip.totalSeats ?? 14} booked
                  </Text>
                </View>
                <View style={styles.tripStat}>
                  <Feather name="clock" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.tripStatText, { color: colors.mutedForeground }]}>
                    {formatDuration(trip.durationMinutes)}
                  </Text>
                </View>
                <View style={styles.tripStat}>
                  <Feather name="dollar-sign" size={13} color={colors.mutedForeground} />
                  <Text style={[styles.tripStatText, { color: colors.mutedForeground }]}>
                    EGP {trip.price ?? "—"}
                  </Text>
                </View>
              </View>

              {idx === 0 && (
                <View style={[styles.departRow]}>
                  <Pressable
                    onPress={() => handleSelectTrip(trip)}
                    style={({ pressed }) => [styles.departBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
                  >
                    <Feather name="send" size={15} color="#fff" />
                    <Text style={styles.departBtnText}>Go to Departure</Text>
                  </Pressable>
                </View>
              )}
            </Pressable>
          ))}
        </>
      )}

      {/* Past Trips */}
      {pastTrips.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 8 }]}>
            History · السابقة ({pastTrips.length})
          </Text>
          {pastTrips.slice(0, 5).map((trip) => (
            <Pressable
              key={trip.id}
              onPress={() => router.push({ pathname: "/driver/trip-report", params: { tripId: trip.id } })}
              style={({ pressed }) => [
                styles.pastCard,
                { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.pastRoute, { color: colors.foreground }]}>
                  {trip.fromCity} → {trip.toCity}
                </Text>
                <Text style={[styles.pastTime, { color: colors.mutedForeground }]}>
                  {fmt12(trip.departureTime)} · {trip.bookedSeats ?? 0} riders
                </Text>
              </View>
              <View style={[styles.tripStatusBadge, { backgroundColor: STATUS_COLOR[trip.status] + "22" }]}>
                <Text style={[styles.tripStatusText, { color: STATUS_COLOR[trip.status] }]}>
                  {STATUS_LABEL[trip.status] ?? trip.status}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.mutedForeground} style={{ marginLeft: 6 }} />
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 },
  title: { fontSize: 26, fontWeight: "800" },
  sub: { fontSize: 13, fontWeight: "500", marginTop: 3 },
  refreshBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  noticeText: { fontSize: 12, fontWeight: "600", flex: 1 },
  activeTripCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    gap: 14,
  },
  activeTripHeader: { gap: 6 },
  activeBadge: { flexDirection: "row", alignItems: "center", gap: 8 },
  pulsingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" },
  activeBadgeText: { color: "rgba(255,255,255,0.85)", fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  activeTripRoute: { color: "#fff", fontSize: 20, fontWeight: "800" },
  activeTripMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  activeMetaText: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontWeight: "500" },
  activeViewBtn: {
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  activeViewBtnText: { fontSize: 15, fontWeight: "700" },
  emptyCard: { borderRadius: 20, padding: 32, alignItems: "center", gap: 14, marginBottom: 20 },
  emptyIcon: { width: 72, height: 72, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 20, fontWeight: "800" },
  emptySub: { fontSize: 14, fontWeight: "500", textAlign: "center", lineHeight: 22 },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10, marginTop: 4 },
  tripCard: { borderRadius: 18, padding: 16, marginBottom: 12, gap: 12 },
  nextBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  nextBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  tripCardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  tripRoute: { fontSize: 16, fontWeight: "700" },
  tripTime: { fontSize: 14, fontWeight: "600", marginTop: 3 },
  tripStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  tripStatusText: { fontSize: 11, fontWeight: "700" },
  tripStats: { flexDirection: "row", gap: 16, paddingTop: 10, borderTopWidth: 1 },
  tripStat: { flexDirection: "row", alignItems: "center", gap: 5 },
  tripStatText: { fontSize: 12, fontWeight: "500" },
  departRow: { marginTop: 2 },
  departBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  departBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  pastCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  pastRoute: { fontSize: 14, fontWeight: "700" },
  pastTime: { fontSize: 12, fontWeight: "500", marginTop: 2 },
});
