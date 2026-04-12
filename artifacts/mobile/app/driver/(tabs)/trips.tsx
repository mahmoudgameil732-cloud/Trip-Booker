import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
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
import { api, type ApiBookingRider, type ApiTrip } from "@/lib/api";

type RiderInfo = ApiBookingRider;

export default function DriverTripsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, activeTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const [tripData, setTripData] = useState<ApiTrip | null>(null);
  const [upcomingTrips, setUpcomingTrips] = useState<ApiTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRider, setSelectedRider] = useState<RiderInfo | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchActiveTrip = useCallback(async () => {
    if (!activeTrip?.dbId) return;
    try {
      const data = await api.trips.getById(activeTrip.dbId);
      setTripData(data);
    } catch {}
  }, [activeTrip?.dbId]);

  const fetchDriverTrips = useCallback(async () => {
    if (!driver?.dbId) return;
    try {
      const data = await api.trips.getDriverTrips(driver.dbId);
      setUpcomingTrips(data.filter((t) => t.status === "scheduled" || t.status === "active"));
    } catch {}
  }, [driver?.dbId]);

  useEffect(() => {
    setLoading(true);
    if (activeTrip?.dbId) {
      fetchActiveTrip().finally(() => setLoading(false));
      intervalRef.current = setInterval(fetchActiveTrip, 10000);
    } else {
      fetchDriverTrips().finally(() => setLoading(false));
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeTrip?.dbId, fetchActiveTrip, fetchDriverTrips]);

  const currentTrip = tripData;
  const bookings: RiderInfo[] = (currentTrip?.bookings ?? []) as RiderInfo[];
  const totalSeats = currentTrip?.totalSeats ?? activeTrip?.totalSeats ?? 14;
  const bookedSeats = currentTrip?.bookedSeats ?? activeTrip?.bookedSeats ?? 0;
  const takenNums = new Set<number>(
    (currentTrip as (ApiTrip & { takenSeatNums?: number[] }) | null)?.takenSeatNums ?? []
  );

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading trip data…</Text>
      </View>
    );
  }

  if (!activeTrip) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.pageTitle, { color: colors.foreground, marginBottom: 6 }]}>My Trip Schedule</Text>
          <Text style={[styles.pageSub, { color: colors.mutedForeground, marginBottom: 20 }]}>
            Start a shift to view your active trip live seat map.
          </Text>

          {upcomingTrips.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLowest }]}>
              <Feather name="calendar" size={36} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No scheduled trips</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                No trips are currently assigned to you. Contact admin to add trips to your schedule.
              </Text>
            </View>
          ) : (
            upcomingTrips.map((t) => (
              <View key={t.id} style={[styles.upcomingCard, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.border }]}>
                <View style={styles.upcomingTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.upcomingRoute, { color: colors.foreground }]}>{t.routeName}</Text>
                    <Text style={[styles.upcomingCities, { color: colors.mutedForeground }]}>{t.fromCity} → {t.toCity}</Text>
                  </View>
                  <View style={[styles.statusPill, {
                    backgroundColor: t.status === "active" ? "#dcfce7" : "#e8f0fe"
                  }]}>
                    <Text style={{ color: t.status === "active" ? "#166534" : colors.primary, fontSize: 11, fontWeight: "700" }}>
                      {t.status === "active" ? "Active" : "Scheduled"}
                    </Text>
                  </View>
                </View>
                <View style={styles.upcomingMeta}>
                  <View style={styles.metaItem}>
                    <Feather name="clock" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{t.departureTime}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="users" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{t.bookedSeats}/{t.totalSeats} seats</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="dollar-sign" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>EGP {t.price}</Text>
                  </View>
                </View>
              </View>
            ))
          )}

          <Pressable
            onPress={() => router.push("/driver/shift")}
            style={({ pressed }) => [styles.startShiftBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
          >
            <Feather name="play" size={18} color="#fff" />
            <Text style={styles.startShiftBtnText}>Start Shift to Go Live</Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Live Booking</Text>
          <Pressable
            onPress={() => router.push("/driver/trip-active")}
            style={({ pressed }) => [styles.viewMapBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          >
            <Feather name="activity" size={14} color="#fff" />
            <Text style={styles.viewMapText}>Live Details</Text>
          </Pressable>
        </View>

        {/* Route Banner — real data */}
        <View style={[styles.routeBanner, { backgroundColor: colors.primary }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.routeLabel}>ACTIVE ROUTE</Text>
            <Text style={styles.routeName}>
              {currentTrip?.routeName ?? activeTrip.route ?? "—"}
            </Text>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>
                Live · {bookedSeats}/{totalSeats} Seats Booked
              </Text>
            </View>
          </View>
          <View style={styles.occupancyBadge}>
            <Text style={styles.occupancyNum}>{bookedSeats}</Text>
            <Text style={styles.occupancyLabel}>Booked</Text>
          </View>
        </View>

        {/* Trip Meta */}
        <View style={[styles.metaRow, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.metaBlock}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Departure</Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>{currentTrip?.departureTime ?? activeTrip.departureTime}</Text>
          </View>
          <Feather name="arrow-right" size={16} color={colors.mutedForeground} />
          <View style={styles.metaBlock}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Arrival</Text>
            <Text style={[styles.metaValue, { color: colors.foreground }]}>{currentTrip?.arrivalTime ?? activeTrip.arrivalTime ?? "—"}</Text>
          </View>
          <View style={[styles.dividerV, { backgroundColor: colors.border }]} />
          <View style={styles.metaBlock}>
            <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Free Seats</Text>
            <Text style={[styles.metaValue, { color: (totalSeats - bookedSeats) === 0 ? colors.destructive : "#16a34a" }]}>
              {totalSeats - bookedSeats}
            </Text>
          </View>
        </View>

        {/* Real Seat Map */}
        <View style={[styles.seatMapCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.seatMapHeader}>
            <Text style={[styles.seatMapTitle, { color: colors.foreground }]}>Seat Plan</Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.surfaceContainerHighest }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Free</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Booked</Text>
              </View>
            </View>
          </View>

          <View style={[styles.busShell, { borderColor: colors.surfaceContainerHigh }]}>
            <View style={[styles.driverArea, { borderBottomColor: colors.border }]}>
              <View style={[styles.steeringBox, { backgroundColor: colors.surfaceContainerHigh }]}>
                <Feather name="circle" size={18} color={colors.outline} />
              </View>
              <View style={[styles.driverBox, { backgroundColor: "#e8f0fe", borderColor: colors.primary }]}>
                <Feather name="user" size={16} color={colors.primary} />
              </View>
            </View>

            <View style={styles.seatsGrid}>
              {Array.from({ length: totalSeats }, (_, i) => i + 1).map((num) => {
                const booked = takenNums.has(num);
                const booking = bookings.find((b) =>
                  b.seatNumbers ? b.seatNumbers.split(",").map(Number).includes(num) : false
                );
                return (
                  <Pressable
                    key={num}
                    onPress={() => booked && booking && setSelectedRider(booking)}
                    style={[
                      styles.seat,
                      booked
                        ? { backgroundColor: colors.primary }
                        : { backgroundColor: colors.surfaceContainerHighest, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.seatNum, { color: booked ? "#fff" : colors.onSurfaceVariant }]}>{num}</Text>
                    {booked && booking && (
                      <Text style={styles.seatName} numberOfLines={1}>
                        {(booking.riderName ?? "?").split(" ")[0]}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Booked Passengers List */}
        <View style={[styles.passengerCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.passengerHeader}>
            <Text style={[styles.passengerTitle, { color: colors.foreground }]}>Booked Passengers</Text>
            <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.countBadgeText}>{bookings.length}</Text>
            </View>
          </View>
          {bookings.length === 0 ? (
            <Text style={[styles.noPassengers, { color: colors.mutedForeground }]}>No bookings yet</Text>
          ) : (
            bookings.map((b, idx) => (
              <Pressable
                key={b.id}
                onPress={() => setSelectedRider(b)}
                style={[styles.passengerRow, idx < bookings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
              >
                <View style={[styles.riderAvatar, { backgroundColor: "#e8f0fe" }]}>
                  <Text style={[styles.riderAvatarText, { color: colors.primary }]}>
                    {(b.riderName ?? "?")[0].toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.riderName, { color: colors.foreground }]}>{b.riderName ?? "Unknown Rider"}</Text>
                  <Text style={[styles.riderSub, { color: colors.mutedForeground }]}>
                    {b.seats} seat{b.seats > 1 ? "s" : ""}
                    {b.seatNumbers ? ` · Seats ${b.seatNumbers}` : ""}
                  </Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
              </Pressable>
            ))
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/driver/departure")}
            style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
          >
            <Feather name="send" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Depart Station</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/driver/end-trip")}
            style={({ pressed }) => [styles.actionBtnOutline, { borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="check-circle" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnOutlineText, { color: colors.primary }]}>End Trip</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Rider Detail Modal — real data */}
      <Modal visible={!!selectedRider} transparent animationType="slide" onRequestClose={() => setSelectedRider(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedRider(null)}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Rider Details</Text>
            {selectedRider && (
              <View style={styles.modalContent}>
                <View style={[styles.avatarCircle, { backgroundColor: "#e8f0fe" }]}>
                  <Feather name="user" size={30} color={colors.primary} />
                </View>
                <Text style={[styles.riderNameLarge, { color: colors.foreground }]}>{selectedRider.riderName ?? "Unknown Rider"}</Text>
                <Text style={[styles.riderSeat, { color: colors.mutedForeground }]}>
                  {selectedRider.seats} seat{selectedRider.seats > 1 ? "s" : ""}
                  {selectedRider.seatNumbers ? ` · Seats ${selectedRider.seatNumbers}` : ""}
                </Text>

                <View style={[styles.riderInfoRow, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name="phone" size={16} color={colors.primary} />
                  <Text style={[styles.riderInfoText, { color: colors.foreground }]}>
                    {selectedRider.riderPhone ?? "Phone not available"}
                  </Text>
                </View>
                <View style={[styles.riderInfoRow, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name="dollar-sign" size={16} color={colors.primary} />
                  <Text style={[styles.riderInfoText, { color: colors.foreground }]}>
                    EGP {selectedRider.totalPrice?.toFixed(0) ?? "—"}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setSelectedRider(null)}
                  style={({ pressed }) => [styles.closeBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                >
                  <Text style={[styles.closeBtnText, { color: colors.mutedForeground }]}>Close</Text>
                </Pressable>
              </View>
            )}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  pageTitle: { fontSize: 28, fontWeight: "800" },
  pageSub: { fontSize: 14, fontWeight: "400" },
  viewMapBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  viewMapText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  routeBanner: {
    borderRadius: 20, padding: 20, flexDirection: "row",
    justifyContent: "space-between", alignItems: "center", marginBottom: 12,
  },
  routeLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 4 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#4ade80" },
  liveText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "600" },
  occupancyBadge: { alignItems: "center" },
  occupancyNum: { color: "#fff", fontSize: 36, fontWeight: "900" },
  occupancyLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  metaRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-around",
    borderRadius: 16, padding: 16, marginBottom: 12, gap: 8,
  },
  metaBlock: { alignItems: "center", gap: 4 },
  metaLabel: { fontSize: 11, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  metaValue: { fontSize: 16, fontWeight: "800" },
  dividerV: { width: 1, height: 36 },
  seatMapCard: { borderRadius: 20, padding: 20, marginBottom: 12 },
  seatMapHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  seatMapTitle: { fontSize: 16, fontWeight: "800" },
  legend: { flexDirection: "row", gap: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  legendText: { fontSize: 12, fontWeight: "600" },
  busShell: { borderRadius: 24, borderWidth: 4, padding: 16, alignSelf: "center", width: "100%", maxWidth: 300 },
  driverArea: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingBottom: 14, marginBottom: 14, borderBottomWidth: 1,
  },
  steeringBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  driverBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  seatsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  seat: { width: 56, height: 56, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, gap: 2 },
  seatNum: { fontSize: 14, fontWeight: "800" },
  seatName: { fontSize: 8, fontWeight: "700", color: "rgba(255,255,255,0.9)" },
  passengerCard: { borderRadius: 20, padding: 20, marginBottom: 12, gap: 12 },
  passengerHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  passengerTitle: { fontSize: 17, fontWeight: "800", flex: 1 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  countBadgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  noPassengers: { textAlign: "center", paddingVertical: 16, fontSize: 14 },
  passengerRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  riderAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  riderAvatarText: { fontSize: 15, fontWeight: "800" },
  riderName: { fontSize: 14, fontWeight: "700" },
  riderSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },
  actions: { gap: 10 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 16, borderRadius: 16,
  },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  actionBtnOutline: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 14, borderRadius: 16, borderWidth: 1.5,
  },
  actionBtnOutlineText: { fontSize: 16, fontWeight: "700" },
  emptyCard: { borderRadius: 20, padding: 32, alignItems: "center", gap: 12, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "800" },
  emptySub: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  upcomingCard: { borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, gap: 10 },
  upcomingTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  upcomingRoute: { fontSize: 15, fontWeight: "700" },
  upcomingCities: { fontSize: 12, fontWeight: "400", marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  upcomingMeta: { flexDirection: "row", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontWeight: "500" },
  startShiftBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 16, borderRadius: 16, marginTop: 8,
  },
  startShiftBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: "800", marginBottom: 20 },
  modalContent: { alignItems: "center", gap: 10 },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  riderNameLarge: { fontSize: 22, fontWeight: "800" },
  riderSeat: { fontSize: 14, fontWeight: "600" },
  riderInfoRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, width: "100%" },
  riderInfoText: { fontSize: 15, fontWeight: "600" },
  closeBtn: { width: "100%", alignItems: "center", paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, marginTop: 10 },
  closeBtnText: { fontSize: 15, fontWeight: "700" },
});
