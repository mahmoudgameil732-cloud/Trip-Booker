import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

function formatDuration(minutes?: number | null) {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;
}

const OPERATIONAL_INSTRUCTIONS = [
  { icon: "check-circle" as const, text: "Verify all booked passengers have boarded before departure" },
  { icon: "clock" as const, text: "Depart exactly on schedule — punctuality builds trust" },
  { icon: "alert-circle" as const, text: "Do not start trip under 50% capacity unless time has passed" },
  { icon: "phone" as const, text: "Keep emergency contact accessible throughout the trip" },
];

export default function DriverDepartureScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, activeTrip, selectTripForDeparture, startTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [trips, setTrips] = useState<ApiTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [departing, setDeparting] = useState(false);

  useEffect(() => {
    if (!driver?.dbId) { setLoading(false); return; }
    api.trips.getDriverTrips(driver.dbId)
      .then((data) => {
        const scheduled = data.filter((t) => t.status === "scheduled" || t.status === "active");
        setTrips(scheduled);
        if (scheduled.length > 0 && !activeTrip?.dbId) {
          selectTripForDeparture(scheduled[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [driver?.dbId]);

  const currentTrip: ApiTrip | null = trips[0] ?? null;
  const nextTrip: ApiTrip | null = trips[1] ?? null;

  const bookedSeats = currentTrip?.bookedSeats ?? activeTrip?.bookedSeats ?? 0;
  const totalSeats = currentTrip?.totalSeats ?? activeTrip?.totalSeats ?? 14;
  const bookings = currentTrip?.bookings ?? [];

  async function handleDepart() {
    if (currentTrip) selectTripForDeparture(currentTrip);
    setDeparting(true);
    try {
      await startTrip();
      router.replace("/driver/trip-active");
    } catch {
      setDeparting(false);
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 40, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Feather name="arrow-left" size={22} color={colors.primary} />
      </Pressable>

      <View style={[styles.statusPill, { backgroundColor: "#e8f0fe", borderColor: colors.primary, alignSelf: "flex-start", marginBottom: 20 }]}>
        <View style={[styles.pulseDot, { backgroundColor: colors.primary }]} />
        <Text style={[{ color: colors.primary, fontSize: 13, fontWeight: "700" }]}>Ready for Departure · جاهز للمغادرة</Text>
      </View>

      {/* Trip Info Card */}
      {currentTrip ? (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.cardLabel, { color: colors.primary }]}>YOUR ASSIGNED TRIP</Text>
          <Text style={[styles.routeName, { color: colors.foreground }]}>
            {currentTrip.routeName ?? `${currentTrip.fromCity} → ${currentTrip.toCity}`}
          </Text>

          <View style={styles.timesGrid}>
            <View style={styles.timeBox}>
              <Feather name="navigation" size={16} color={colors.primary} />
              <Text style={[styles.timeBoxLabel, { color: colors.mutedForeground }]}>Departure</Text>
              <Text style={[styles.timeBoxValue, { color: colors.foreground }]}>{currentTrip.departureTime}</Text>
              <Text style={[styles.timeBoxCity, { color: colors.mutedForeground }]}>{currentTrip.fromCity}</Text>
            </View>
            <View style={[styles.timeBoxMiddle]}>
              <Text style={[styles.durationBadge, { color: colors.primary, backgroundColor: "#e8f0fe" }]}>
                {formatDuration(currentTrip.durationMinutes)}
              </Text>
              <View style={[styles.durationLine, { backgroundColor: colors.border }]} />
            </View>
            <View style={[styles.timeBox, { alignItems: "flex-end" }]}>
              <Feather name="map-pin" size={16} color="#602100" />
              <Text style={[styles.timeBoxLabel, { color: colors.mutedForeground }]}>Arrival</Text>
              <Text style={[styles.timeBoxValue, { color: colors.foreground }]}>{currentTrip.arrivalTime ?? "—"}</Text>
              <Text style={[styles.timeBoxCity, { color: colors.mutedForeground }]}>{currentTrip.toCity}</Text>
            </View>
          </View>

          {nextTrip && (
            <View style={[styles.nextTripRow, { backgroundColor: colors.surfaceContainerLow }]}>
              <Feather name="refresh-cw" size={14} color={colors.mutedForeground} />
              <Text style={[styles.nextTripText, { color: colors.mutedForeground }]}>
                Next trip: <Text style={{ color: colors.foreground, fontWeight: "700" }}>{nextTrip.departureTime}</Text> — {nextTrip.fromCity} → {nextTrip.toCity}
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest, alignItems: "center", paddingVertical: 32 }]}>
          <Feather name="calendar" size={40} color={colors.border} />
          <Text style={[{ color: colors.mutedForeground, marginTop: 12, fontSize: 15, fontWeight: "600" }]}>
            No trips assigned yet
          </Text>
          <Text style={[{ color: colors.mutedForeground, marginTop: 4, fontSize: 13, textAlign: "center" }]}>
            Contact dispatch or wait for admin to assign a trip.
          </Text>
        </View>
      )}

      {/* Capacity */}
      <View style={[styles.capacityCard, { backgroundColor: currentTrip ? colors.surfaceContainerLowest : colors.surfaceContainerLow }]}>
        <View style={styles.capacityHeader}>
          <Feather name="users" size={20} color={colors.primary} />
          <Text style={[styles.capacityTitle, { color: colors.foreground }]}>Passenger Manifest</Text>
          <View style={[styles.capacityBadge, { backgroundColor: bookedSeats >= totalSeats ? "#16a34a" : "#f59e0b" }]}>
            <Text style={styles.capacityBadgeText}>{bookedSeats}/{totalSeats}</Text>
          </View>
        </View>

        {bookings.length > 0 ? (
          bookings.map((b) => (
            <View key={b.id} style={[styles.passengerRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.passengerAvatar, { backgroundColor: "#e8f0fe" }]}>
                <Text style={[styles.passengerAvatarText, { color: colors.primary }]}>
                  {(b.riderName ?? "?")[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.passengerName, { color: colors.foreground }]}>{b.riderName ?? "Rider"}</Text>
                <Text style={[styles.passengerSub, { color: colors.mutedForeground }]}>
                  {b.seats} seat{b.seats > 1 ? "s" : ""}{b.seatNumbers ? ` · #${b.seatNumbers}` : ""}
                </Text>
              </View>
              {b.riderPhone && (
                <Text style={[styles.passengerPhone, { color: colors.primary }]}>📞</Text>
              )}
            </View>
          ))
        ) : (
          <Text style={[styles.noPassengers, { color: colors.mutedForeground }]}>
            {currentTrip ? "No bookings yet — waiting for riders..." : "—"}
          </Text>
        )}
      </View>

      {/* Operational Instructions */}
      <View style={[styles.instructionsCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.instructionsHeader}>
          <View style={[styles.instructionsIcon, { backgroundColor: "#fef3c7" }]}>
            <Feather name="clipboard" size={18} color="#d97706" />
          </View>
          <Text style={[styles.instructionsTitle, { color: colors.foreground }]}>Operational Instructions</Text>
        </View>
        {OPERATIONAL_INSTRUCTIONS.map((inst, i) => (
          <View key={i} style={styles.instructionRow}>
            <Feather name={inst.icon} size={15} color={colors.primary} />
            <Text style={[styles.instructionText, { color: colors.onSurfaceVariant }]}>{inst.text}</Text>
          </View>
        ))}
      </View>

      {/* Depart Button */}
      <View style={[styles.departCard, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.departCardTitle, { color: colors.foreground }]}>Ready for Departure?</Text>
        <Text style={[styles.departCardSub, { color: colors.onSurfaceVariant }]}>
          Scheduled departure at <Text style={{ fontWeight: "700", color: colors.foreground }}>{currentTrip?.departureTime ?? "—"}</Text> from {currentTrip?.fromCity ?? driver?.station ?? "—"}
        </Text>

        <Pressable
          onPress={handleDepart}
          disabled={departing || !currentTrip}
          style={({ pressed }) => [
            styles.departBtn,
            { backgroundColor: colors.primary, opacity: pressed || departing || !currentTrip ? 0.75 : 1 },
          ]}
        >
          {departing ? (
            <ActivityIndicator color="#fff" size="large" />
          ) : (
            <>
              <View>
                <Text style={styles.departBtnTitle}>Depart Station</Text>
                <Text style={styles.departBtnSub}>مغادرة المحطة</Text>
              </View>
              <Feather name="send" size={28} color="rgba(255,255,255,0.25)" />
            </>
          )}
        </Pressable>

        <View style={[styles.noteBox, { backgroundColor: "#ffdbcd", borderColor: "#853100" }]}>
          <Feather name="info" size={16} color="#602100" />
          <Text style={[styles.noteText, { color: "#602100" }]}>
            Confirming departure will start the trip and update all riders.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 16 },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  pulseDot: { width: 8, height: 8, borderRadius: 4 },
  card: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 14 },
  cardLabel: { fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { fontSize: 18, fontWeight: "800", lineHeight: 24 },
  timesGrid: { flexDirection: "row", alignItems: "center" },
  timeBox: { flex: 1, gap: 4 },
  timeBoxMiddle: { alignItems: "center", paddingHorizontal: 8, gap: 6 },
  durationBadge: { fontSize: 11, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  durationLine: { width: 40, height: 2, borderRadius: 999 },
  timeBoxLabel: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 6 },
  timeBoxValue: { fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  timeBoxCity: { fontSize: 12, fontWeight: "600" },
  nextTripRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12 },
  nextTripText: { fontSize: 13, fontWeight: "400", flex: 1 },
  capacityCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 12 },
  capacityHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  capacityTitle: { flex: 1, fontSize: 16, fontWeight: "700" },
  capacityBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  capacityBadgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  passengerRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  passengerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  passengerAvatarText: { fontSize: 14, fontWeight: "800" },
  passengerName: { fontSize: 14, fontWeight: "700" },
  passengerSub: { fontSize: 12, fontWeight: "400", marginTop: 1 },
  passengerPhone: { fontSize: 18 },
  noPassengers: { textAlign: "center", paddingVertical: 12, fontSize: 13 },
  instructionsCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 12 },
  instructionsHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  instructionsIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  instructionsTitle: { fontSize: 16, fontWeight: "700" },
  instructionRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  instructionText: { flex: 1, fontSize: 13, fontWeight: "400", lineHeight: 18 },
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
    minHeight: 80,
  },
  departBtnTitle: { color: "#fff", fontSize: 22, fontWeight: "900" },
  departBtnSub: { color: "rgba(255,255,255,0.85)", fontSize: 18, fontWeight: "600", marginTop: 2 },
  noteBox: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
  noteText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
});
