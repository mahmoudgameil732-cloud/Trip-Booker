import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { api, type ApiTrip } from "@/lib/api";

function formatDuration(minutes?: number) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;
}

export default function DriverTripActiveScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeTrip, arriveAtDestination, endTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [tripData, setTripData] = useState<ApiTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [arriving, setArriving] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchTrip = useCallback(async () => {
    if (!activeTrip?.dbId) return;
    try {
      const data = await api.trips.getById(activeTrip.dbId);
      setTripData(data);
    } catch {}
  }, [activeTrip?.dbId]);

  useEffect(() => {
    fetchTrip().finally(() => setLoading(false));
    intervalRef.current = setInterval(fetchTrip, 10000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchTrip]);

  const bookedSeats = tripData?.bookedSeats ?? activeTrip?.bookedSeats ?? 0;
  const totalSeats = tripData?.totalSeats ?? activeTrip?.totalSeats ?? 14;
  const availableSeats = tripData?.availableSeats ?? (totalSeats - bookedSeats);
  const bookings = tripData?.bookings ?? [];
  const occupancyPct = Math.round((bookedSeats / totalSeats) * 100);
  const duration = formatDuration(tripData?.durationMinutes ?? activeTrip?.durationMinutes);

  const handleArrived = () => {
    Alert.alert(
      "Mark as Arrived / تم الوصول",
      "This will notify all passengers that you've arrived at the destination. Are you sure?",
      [
        { text: "Not yet", style: "cancel" },
        {
          text: "Yes, Arrived",
          style: "default",
          onPress: async () => {
            setArriving(true);
            try {
              await arriveAtDestination();
              router.replace({
                pathname: "/driver/rate-riders",
                params: { tripId: String(activeTrip?.dbId ?? "") },
              });
            } catch {
              setArriving(false);
              Alert.alert("Error", "Could not update trip status. Please try again.");
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 40, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Feather name="arrow-left" size={22} color={colors.primary} />
      </Pressable>

      <View style={[styles.statusPill, { backgroundColor: "#dcfce7", alignSelf: "flex-start", marginBottom: 20 }]}>
        <View style={[styles.pulseDot, { backgroundColor: "#16a34a" }]} />
        <Text style={{ color: "#166534", fontSize: 13, fontWeight: "700" }}>Trip In Progress · نشط</Text>
      </View>

      {/* Route & Times */}
      <View style={[styles.tripInfoCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <Text style={[styles.routeLabel, { color: colors.primary }]}>ACTIVE ROUTE</Text>
        <Text style={[styles.routeName, { color: colors.foreground }]}>
          {tripData?.routeName ?? activeTrip?.route ?? "—"}
        </Text>
        <View style={styles.timesRow}>
          <View style={styles.timeBlock}>
            <Text style={[styles.timeValue, { color: colors.foreground }]}>{tripData?.departureTime ?? activeTrip?.departureTime ?? "—"}</Text>
            <Text style={[styles.timeLabel, { color: colors.mutedForeground }]}>{tripData?.fromCity ?? activeTrip?.from ?? "—"}</Text>
          </View>
          <View style={styles.durationBlock}>
            <Feather name="arrow-right" size={18} color={colors.primary} />
            <Text style={[styles.durationText, { color: colors.mutedForeground }]}>{duration}</Text>
          </View>
          <View style={[styles.timeBlock, { alignItems: "flex-end" }]}>
            <Text style={[styles.timeValue, { color: colors.foreground }]}>{tripData?.arrivalTime ?? activeTrip?.arrivalTime ?? "—"}</Text>
            <Text style={[styles.timeLabel, { color: colors.mutedForeground }]}>{tripData?.toCity ?? activeTrip?.to ?? "—"}</Text>
          </View>
        </View>
      </View>

      {/* Seat Occupancy */}
      <View style={[styles.seatsCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.seatsHeader}>
          <View>
            <Text style={[styles.seatsTitle, { color: colors.foreground }]}>Seat Occupancy</Text>
            <Text style={[styles.seatsSub, { color: colors.mutedForeground }]}>Real-time updates every 10s</Text>
          </View>
          {loading && <ActivityIndicator size="small" color={colors.primary} />}
        </View>
        <View style={styles.seatsStats}>
          <View style={styles.seatStat}>
            <Text style={[styles.seatStatNum, { color: colors.primary }]}>{bookedSeats}</Text>
            <Text style={[styles.seatStatLabel, { color: colors.mutedForeground }]}>Booked</Text>
          </View>
          <View style={[styles.seatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.seatStat}>
            <Text style={[styles.seatStatNum, { color: availableSeats === 0 ? colors.destructive : "#16a34a" }]}>{availableSeats}</Text>
            <Text style={[styles.seatStatLabel, { color: colors.mutedForeground }]}>Available</Text>
          </View>
          <View style={[styles.seatDivider, { backgroundColor: colors.border }]} />
          <View style={styles.seatStat}>
            <Text style={[styles.seatStatNum, { color: colors.foreground }]}>{totalSeats}</Text>
            <Text style={[styles.seatStatLabel, { color: colors.mutedForeground }]}>Total</Text>
          </View>
        </View>
        <View style={[styles.occupancyBar, { backgroundColor: colors.surfaceContainerHighest }]}>
          <View
            style={[
              styles.occupancyFill,
              {
                backgroundColor: occupancyPct >= 90 ? "#16a34a" : occupancyPct >= 60 ? colors.primary : "#f59e0b",
                width: `${Math.min(occupancyPct, 100)}%`,
              },
            ]}
          />
        </View>
        <Text style={[styles.occupancyLabel, { color: colors.mutedForeground }]}>{occupancyPct}% full</Text>
      </View>

      {/* Live Bookings */}
      <View style={[styles.bookingsCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.bookingsHeader}>
          <Text style={[styles.bookingsTitle, { color: colors.foreground }]}>Booked Passengers</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.countBadgeText}>{bookings.length}</Text>
          </View>
        </View>
        {bookings.length === 0 ? (
          <Text style={[styles.noBookings, { color: colors.mutedForeground }]}>No bookings yet</Text>
        ) : (
          bookings.map((b, idx) => (
            <View key={b.id} style={[styles.riderRow, idx < bookings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
              <View style={[styles.riderAvatar, { backgroundColor: "#e8f0fe" }]}>
                <Text style={[styles.riderAvatarText, { color: colors.primary }]}>{(b.riderName ?? "?")[0].toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.riderName, { color: colors.foreground }]}>{b.riderName ?? "Unknown Rider"}</Text>
                <Text style={[styles.riderSub, { color: colors.mutedForeground }]}>
                  {b.seats} seat{b.seats > 1 ? "s" : ""}{b.seatNumbers ? ` · Seats ${b.seatNumbers}` : ""}
                </Text>
              </View>
              <Text style={[styles.riderPhone, { color: colors.mutedForeground }]}>
                {b.riderPhone ? b.riderPhone.slice(-4).padStart(b.riderPhone.length, "·") : ""}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* ARRIVED button */}
      <Pressable
        onPress={handleArrived}
        disabled={arriving}
        style={({ pressed }) => [
          styles.arrivedBtn,
          { backgroundColor: "#16a34a", opacity: pressed || arriving ? 0.85 : 1 },
        ]}
      >
        {arriving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Feather name="map-pin" size={22} color="#fff" />
            <View>
              <Text style={styles.arrivedBtnTitle}>Mark as Arrived</Text>
              <Text style={styles.arrivedBtnSub}>تم الوصول</Text>
            </View>
          </>
        )}
      </Pressable>

      <Pressable
        onPress={() => router.push("/driver/end-trip")}
        style={({ pressed }) => [styles.endTripBtn, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
      >
        <Feather name="check-circle" size={18} color={colors.primary} />
        <Text style={[styles.endTripText, { color: colors.primary }]}>End Trip / إنهاء الرحلة</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 16 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  pulseDot: { width: 8, height: 8, borderRadius: 4 },
  tripInfoCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 12 },
  routeLabel: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { fontSize: 18, fontWeight: "800", lineHeight: 24 },
  timesRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  timeBlock: { gap: 3 },
  timeValue: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  timeLabel: { fontSize: 11, fontWeight: "600" },
  durationBlock: { alignItems: "center", gap: 3 },
  durationText: { fontSize: 11, fontWeight: "600" },
  seatsCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 14 },
  seatsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  seatsTitle: { fontSize: 17, fontWeight: "800" },
  seatsSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },
  seatsStats: { flexDirection: "row", alignItems: "center", justifyContent: "space-around" },
  seatStat: { alignItems: "center", gap: 4 },
  seatStatNum: { fontSize: 36, fontWeight: "900" },
  seatStatLabel: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  seatDivider: { width: 1, height: 50 },
  occupancyBar: { height: 10, borderRadius: 999, overflow: "hidden" },
  occupancyFill: { height: "100%", borderRadius: 999 },
  occupancyLabel: { fontSize: 12, fontWeight: "600", textAlign: "right" },
  bookingsCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 12 },
  bookingsHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  bookingsTitle: { fontSize: 17, fontWeight: "800", flex: 1 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  countBadgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  noBookings: { textAlign: "center", paddingVertical: 16, fontSize: 14 },
  riderRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  riderAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  riderAvatarText: { fontSize: 15, fontWeight: "800" },
  riderName: { fontSize: 14, fontWeight: "700" },
  riderSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },
  riderPhone: { fontSize: 12, fontWeight: "500" },
  arrivedBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 22,
    borderRadius: 20,
    marginBottom: 12,
  },
  arrivedBtnTitle: { color: "#fff", fontSize: 22, fontWeight: "900" },
  arrivedBtnSub: { color: "rgba(255,255,255,0.85)", fontSize: 17, fontWeight: "700" },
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
