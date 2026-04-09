import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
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

import { useColors } from "@/hooks/useColors";
import { useBookings } from "@/context/BookingContext";

export default function BookingDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getBooking, cancelBooking } = useBookings();

  const booking = getBooking(id ?? "");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleCancel = () => {
    if (Platform.OS === "web") {
      cancelBooking(booking!.id);
      router.back();
      return;
    }
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking?",
      [
        { text: "Keep Booking", style: "cancel" },
        {
          text: "Cancel Booking",
          style: "destructive",
          onPress: async () => {
            await cancelBooking(booking!.id);
            router.back();
          },
        },
      ]
    );
  };

  if (!booking) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ padding: 20, color: colors.foreground }}>Booking not found.</Text>
      </View>
    );
  }

  const statusColor =
    booking.status === "upcoming"
      ? colors.primary
      : booking.status === "completed"
      ? colors.success
      : colors.destructive;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Booking Details</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: statusColor }]}>
          <Text style={styles.statusRef}>{booking.bookingRef}</Text>
          <Text style={styles.statusLabel}>
            {booking.status === "upcoming"
              ? "Upcoming Trip"
              : booking.status === "completed"
              ? "Completed"
              : "Cancelled"}
          </Text>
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
            { label: "Subtotal", value: `EGP ${booking.totalPrice}` },
            { label: "Service Fee", value: "EGP 5" },
          ].map((item) => (
            <View key={item.label} style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          ))}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.foreground, fontWeight: "700" }]}>Total</Text>
            <Text style={[styles.infoValue, { color: colors.primary, fontSize: 18 }]}>
              EGP {booking.totalPrice + 5}
            </Text>
          </View>
        </View>

        {/* Actions */}
        {booking.status === "upcoming" && (
          <View style={styles.actions}>
            <Pressable
              onPress={() =>
                router.push({ pathname: "/digital-ticket", params: { bookingId: booking.id } })
              }
              style={({ pressed }) => [
                styles.actionBtn,
                { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Feather name="smartphone" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>View Ticket</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                router.push({ pathname: "/live-tracking", params: { bookingId: booking.id } })
              }
              style={({ pressed }) => [
                styles.outlineBtn,
                { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Feather name="map-pin" size={18} color={colors.primary} />
              <Text style={[styles.outlineBtnText, { color: colors.primary }]}>Track Trip</Text>
            </Pressable>

            <Pressable
              onPress={handleCancel}
              style={({ pressed }) => [
                styles.cancelBtn,
                { borderColor: colors.destructive, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={[styles.cancelBtnText, { color: colors.destructive }]}>
                Cancel Booking
              </Text>
            </Pressable>
          </View>
        )}

        {booking.status === "completed" && (
          <Pressable
            onPress={() =>
              router.push({ pathname: "/rating", params: { bookingId: booking.id } })
            }
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Feather name="star" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Rate Your Trip</Text>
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
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
  },
  content: { padding: 16, gap: 12 },
  statusBanner: {
    borderRadius: 16,
    padding: 20,
    gap: 4,
  },
  statusRef: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  statusLabel: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
  },
  card: {
    borderRadius: 16,
    padding: 18,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  routeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bigTime: { fontSize: 24, fontWeight: "800" },
  city: { fontSize: 12, fontWeight: "600" },
  center: { alignItems: "center", gap: 6 },
  duration: { fontSize: 12, fontWeight: "600" },
  divider: { height: 1 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  infoLabel: { fontSize: 14, fontWeight: "500" },
  infoValue: { fontSize: 14, fontWeight: "700" },
  actions: { gap: 10 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
  },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  outlineBtnText: { fontSize: 16, fontWeight: "700" },
  cancelBtn: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  cancelBtnText: { fontSize: 15, fontWeight: "700" },
});
