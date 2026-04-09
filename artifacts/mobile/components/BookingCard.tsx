import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Booking } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  booking: Booking;
  onPress: () => void;
}

export function BookingCard({ booking, onPress }: Props) {
  const colors = useColors();

  const statusColor =
    booking.status === "upcoming"
      ? colors.primary
      : booking.status === "completed"
      ? colors.success
      : colors.destructive;

  const statusBg =
    booking.status === "upcoming"
      ? colors.secondaryContainer
      : booking.status === "completed"
      ? colors.successContainer
      : "#ffdad6";

  const statusLabel =
    booking.status === "upcoming"
      ? "Upcoming"
      : booking.status === "completed"
      ? "Completed"
      : "Cancelled";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, shadowColor: colors.primary },
        pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
      ]}
      testID={`booking-card-${booking.id}`}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.ref, { color: colors.mutedForeground }]}>
            {booking.bookingRef}
          </Text>
          <View style={styles.routeRow}>
            <Text style={[styles.city, { color: colors.foreground }]}>{booking.trip.from}</Text>
            <Feather name="arrow-right" size={14} color={colors.mutedForeground} />
            <Text style={[styles.city, { color: colors.foreground }]}>{booking.trip.to}</Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Feather name="calendar" size={14} color={colors.mutedForeground} />
          <Text style={[styles.detailText, { color: colors.mutedForeground }]}>
            {booking.trip.date} · {booking.trip.departureTime}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="users" size={14} color={colors.mutedForeground} />
          <Text style={[styles.detailText, { color: colors.mutedForeground }]}>
            {booking.passengers} {booking.passengers === 1 ? "Passenger" : "Passengers"}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.price, { color: colors.primary }]}>
          EGP {booking.totalPrice}
        </Text>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  ref: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  city: {
    fontSize: 16,
    fontWeight: "700",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    marginBottom: 12,
  },
  details: {
    gap: 6,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    fontSize: 18,
    fontWeight: "800",
  },
});
