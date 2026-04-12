import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useBookings } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";
import { api } from "@/lib/api";

export default function BookingDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id, tripId, tripStatus: paramTripStatus, driverId } = useLocalSearchParams<{
    id: string;
    tripId?: string;
    tripStatus?: string;
    driverId?: string;
  }>();
  const { getBooking, cancelBooking } = useBookings();
  const { user } = useAuth();

  const booking = getBooking(id ?? "");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [tripStatus, setTripStatus] = useState<string>(paramTripStatus ?? "scheduled");
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (tripId) {
      api.trips.getById(parseInt(tripId))
        .then((t) => setTripStatus(t.status))
        .catch(() => {});
    }
  }, [tripId]);

  const canCancel = tripStatus === "scheduled" || tripStatus === "arrived";
  const isActive = tripStatus === "active";

  const handleCancel = () => {
    if (!booking || !user?.id) return;

    const doCancel = async () => {
      setCancelling(true);
      try {
        const bookingIdNum = parseInt(booking.id);
        if (!isNaN(bookingIdNum)) {
          await api.bookings.cancel(bookingIdNum, user.id);
        }
        await cancelBooking(booking.id);
        router.back();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to cancel booking";
        if (Platform.OS === "web") {
          alert(msg);
        } else {
          Alert.alert("Cannot Cancel", msg);
        }
      } finally {
        setCancelling(false);
      }
    };

    if (Platform.OS === "web") {
      doCancel();
      return;
    }
    Alert.alert(
      "Cancel Booking",
      tripStatus === "arrived"
        ? "The driver has arrived. Would you like to cancel this booking?"
        : "Are you sure you want to cancel this booking?",
      [
        { text: "Keep Booking", style: "cancel" },
        { text: "Cancel Booking", style: "destructive", onPress: doCancel },
      ]
    );
  };

  if (!booking) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Booking Details</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 20 }}>
          <Feather name="inbox" size={40} color={colors.border} />
          <Text style={{ padding: 12, color: colors.foreground, fontSize: 15 }}>Booking not found.</Text>
        </View>
      </View>
    );
  }

  const statusColor =
    tripStatus === "arrived"
      ? "#16a34a"
      : tripStatus === "active"
      ? colors.primary
      : booking.status === "cancelled"
      ? colors.destructive
      : booking.status === "completed"
      ? "#64748b"
      : colors.primary;

  const statusLabel =
    tripStatus === "arrived"
      ? "Arrived · تم الوصول"
      : tripStatus === "active"
      ? "Trip Active · نشط"
      : tripStatus === "completed"
      ? "Completed · مكتمل"
      : booking.status === "cancelled"
      ? "Cancelled · ملغي"
      : "Upcoming · قادم";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Booking Details</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: statusColor }]}>
          <Text style={styles.statusRef}>{booking.bookingRef}</Text>
          <Text style={styles.statusLabel}>{statusLabel}</Text>
        </View>

        {/* Trip Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Trip Details</Text>
          <View style={styles.routeRow}>
            <View>
              <Text style={[styles.bigTime, { color: colors.foreground }]}>{booking.trip.departureTime}</Text>
              <Text style={[styles.city, { color: colors.mutedForeground }]}>{booking.trip.from}</Text>
            </View>
            <View style={styles.center}>
              <Text style={[styles.duration, { color: colors.mutedForeground }]}>{booking.trip.duration}</Text>
              <Feather name="arrow-right" size={20} color={colors.primary} />
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.bigTime, { color: colors.foreground }]}>{booking.trip.arrivalTime}</Text>
              <Text style={[styles.city, { color: colors.mutedForeground }]}>{booking.trip.to}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {[
            { label: "Date", value: booking.trip.date },
            { label: "Operator", value: booking.trip.operator },
            { label: "Bus Type", value: booking.trip.busType },
            { label: "Seats", value: booking.seats.join(", ") },
            { label: "Passengers", value: String(booking.passengers) },
          ].map((item) => (
            <View key={item.label} style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Payment Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Payment</Text>
          {[
            { label: "Method", value: booking.paymentMethod === "card" ? "Card ••••4242" : booking.paymentMethod },
            { label: "Total", value: `EGP ${booking.totalPrice}` },
          ].map((item) => (
            <View key={item.label} style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Active trip info */}
        {isActive && (
          <View style={[styles.infoBox, { backgroundColor: "#e8f0fe", borderColor: colors.primary }]}>
            <Feather name="navigation" size={16} color={colors.primary} />
            <Text style={[styles.infoBoxText, { color: colors.primary }]}>
              Your trip is in progress. Cancel is disabled while the vehicle is en route.
            </Text>
          </View>
        )}

        {/* Actions */}
        {booking.status !== "cancelled" && tripStatus !== "completed" && (
          <View style={styles.actions}>
            {(tripStatus === "arrived" || tripStatus === "scheduled") && (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/rating",
                    params: {
                      bookingId: booking.id,
                      tripId: tripId ?? String(parseInt(booking.trip.id)),
                      driverUserId: driverId ?? "",
                    },
                  })
                }
                style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
              >
                <Feather name="star" size={18} color="#fff" />
                <Text style={styles.actionBtnText}>Rate Your Trip</Text>
              </Pressable>
            )}

            {canCancel && booking.status !== "cancelled" && (
              <Pressable
                onPress={handleCancel}
                disabled={cancelling}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  { borderColor: colors.destructive, opacity: pressed || cancelling ? 0.7 : 1 },
                ]}
              >
                <Text style={[styles.cancelBtnText, { color: colors.destructive }]}>
                  {cancelling ? "Cancelling..." : "Cancel Booking / إلغاء الحجز"}
                </Text>
              </Pressable>
            )}

            {!canCancel && !isActive && tripStatus !== "arrived" && booking.status !== "cancelled" && (
              <View style={[styles.infoBox, { backgroundColor: "#fef3c7", borderColor: "#d97706" }]}>
                <Feather name="info" size={15} color="#d97706" />
                <Text style={[styles.infoBoxText, { color: "#92400e" }]}>
                  Cancellation is available only before departure or after the driver marks arrival.
                </Text>
              </View>
            )}
          </View>
        )}

        {tripStatus === "arrived" && (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/rating",
                params: {
                  bookingId: booking.id,
                  tripId: tripId ?? String(parseInt(booking.trip.id)),
                  driverUserId: driverId ?? "",
                },
              })
            }
            style={({ pressed }) => [
              styles.rateBtn,
              { backgroundColor: "#16a34a", opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Feather name="star" size={18} color="#fff" />
            <View>
              <Text style={styles.rateBtnTitle}>Rate Your Driver</Text>
              <Text style={styles.rateBtnSub}>قيّم السائق</Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "700" },
  content: { padding: 16, gap: 12 },
  statusBanner: { borderRadius: 16, padding: 20, gap: 4 },
  statusRef: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  statusLabel: { color: "#fff", fontSize: 20, fontWeight: "800" },
  card: { borderRadius: 16, padding: 18, gap: 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  routeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bigTime: { fontSize: 24, fontWeight: "800" },
  city: { fontSize: 12, fontWeight: "600" },
  center: { alignItems: "center", gap: 6 },
  duration: { fontSize: 12, fontWeight: "600" },
  divider: { height: 1 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  infoLabel: { fontSize: 14, fontWeight: "500" },
  infoValue: { fontSize: 14, fontWeight: "700" },
  infoBox: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  infoBoxText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
  actions: { gap: 10 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 999 },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cancelBtn: { alignItems: "center", paddingVertical: 14, borderRadius: 999, borderWidth: 1.5 },
  cancelBtnText: { fontSize: 15, fontWeight: "700" },
  rateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 20,
    borderRadius: 18,
  },
  rateBtnTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  rateBtnSub: { color: "rgba(255,255,255,0.85)", fontSize: 14, fontWeight: "600" },
});
