import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import {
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

export default function BookingConfirmationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { getBooking } = useBookings();

  const booking = getBooking(bookingId ?? "");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, []);

  if (!booking) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ padding: 20, color: colors.foreground }}>Booking not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 20, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Icon */}
        <View style={[styles.successCircle, { backgroundColor: colors.successContainer }]}>
          <View style={[styles.checkCircle, { backgroundColor: colors.success }]}>
            <Feather name="check" size={32} color="#fff" />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>Booking Confirmed!</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Your trip has been successfully booked
        </Text>

        {/* Booking Reference */}
        <View style={[styles.refCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.refLabel}>BOOKING REFERENCE</Text>
          <Text style={styles.refNumber}>{booking.bookingRef}</Text>
          <Text style={styles.refHint}>Show this at the departure point</Text>
        </View>

        {/* Trip Details Card */}
        <View style={[styles.detailCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Trip Details</Text>

          <View style={styles.routeRow}>
            <View style={styles.routeEnd}>
              <Text style={[styles.routeTime, { color: colors.foreground }]}>
                {booking.trip.departureTime}
              </Text>
              <Text style={[styles.routeCity, { color: colors.mutedForeground }]}>
                {booking.trip.from}
              </Text>
            </View>
            <View style={styles.routeCenter}>
              <Text style={[styles.duration, { color: colors.mutedForeground }]}>
                {booking.trip.duration}
              </Text>
              <View style={[styles.routeLine, { borderColor: colors.border }]}>
                <View style={[styles.routeDot, { backgroundColor: colors.primary }]} />
                <View style={[styles.routeBar, { backgroundColor: colors.border }]} />
                <Feather name="map-pin" size={14} color={colors.destructive} />
              </View>
            </View>
            <View style={[styles.routeEnd, { alignItems: "flex-end" }]}>
              <Text style={[styles.routeTime, { color: colors.foreground }]}>
                {booking.trip.arrivalTime}
              </Text>
              <Text style={[styles.routeCity, { color: colors.mutedForeground }]}>
                {booking.trip.to}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.infoGrid}>
            {[
              { label: "Passenger", value: booking.passengerName },
              { label: "Seats", value: booking.seats.join(", ") },
              { label: "Operator", value: booking.trip.operator },
              { label: "Bus Type", value: booking.trip.busType },
              { label: "Date", value: booking.trip.date },
              { label: "Payment", value: booking.paymentMethod === "card" ? "Card ••••4242" : booking.paymentMethod },
            ].map((item) => (
              <View key={item.label} style={styles.infoItem}>
                <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
                  {item.label}
                </Text>
                <Text style={[styles.infoValue, { color: colors.foreground }]}>
                  {item.value}
                </Text>
              </View>
            ))}
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Total Paid</Text>
            <Text style={[styles.totalAmount, { color: colors.primary }]}>
              EGP {booking.totalPrice + 5}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            onPress={() =>
              router.push({ pathname: "/digital-ticket", params: { bookingId: booking.id } })
            }
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="view-ticket-btn"
          >
            <Feather name="smartphone" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>View Digital Ticket</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push({ pathname: "/live-tracking", params: { bookingId: booking.id } })}
            style={({ pressed }) => [
              styles.outlineBtn,
              { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="map-pin" size={18} color={colors.primary} />
            <Text style={[styles.outlineBtnText, { color: colors.primary }]}>Track Trip</Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/(tabs)/")}
            style={({ pressed }) => [styles.ghostBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.ghostBtnText, { color: colors.mutedForeground }]}>
              Back to Home
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 20,
    alignItems: "center",
    gap: 20,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: -12,
  },
  refCard: {
    width: "100%",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    gap: 8,
  },
  refLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  refNumber: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 2,
  },
  refHint: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
  },
  detailCard: {
    width: "100%",
    borderRadius: 20,
    padding: 20,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  routeEnd: { gap: 4 },
  routeTime: { fontSize: 22, fontWeight: "800" },
  routeCity: { fontSize: 12, fontWeight: "600" },
  routeCenter: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  duration: { fontSize: 12, fontWeight: "600" },
  routeLine: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    gap: 4,
  },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeBar: { flex: 1, height: 1.5 },
  divider: { height: 1 },
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  infoItem: { width: "45%", gap: 2 },
  infoLabel: { fontSize: 11, fontWeight: "600" },
  infoValue: { fontSize: 14, fontWeight: "700" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 15, fontWeight: "600" },
  totalAmount: { fontSize: 22, fontWeight: "800" },
  actions: {
    width: "100%",
    gap: 10,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  outlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  outlineBtnText: {
    fontSize: 16,
    fontWeight: "700",
  },
  ghostBtn: {
    alignItems: "center",
    paddingVertical: 12,
  },
  ghostBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
