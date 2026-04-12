import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Trip } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  trip: Trip;
  onPress: () => void;
}

function seatColor(available: number): string {
  if (available === 0) return "#dc2626";
  if (available <= 3) return "#d97706";
  return "#16a34a";
}

export function TripCard({ trip, onPress }: Props) {
  const colors = useColors();
  const seats = trip.seatsAvailable;
  const sc = seatColor(seats);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, shadowColor: colors.primary },
        pressed && { transform: [{ scale: 0.99 }], opacity: 0.95 },
      ]}
      testID={`trip-card-${trip.id}`}
    >
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: colors.secondaryContainer }]}>
          <Text style={[styles.badgeText, { color: colors.secondaryContainerForeground }]}>
            {trip.busType} · {trip.operator}
          </Text>
        </View>
        <View style={[styles.seatBadge, { backgroundColor: sc + "18", borderColor: sc }]}>
          <Feather name="users" size={12} color={sc} />
          <Text style={[styles.seatText, { color: sc }]}>
            {seats === 0 ? "Full" : `${seats} left`}
          </Text>
        </View>
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timeBlock}>
          <Text style={[styles.time, { color: colors.foreground }]}>{trip.departureTime}</Text>
          <Text style={[styles.city, { color: colors.mutedForeground }]}>{trip.from}</Text>
        </View>

        <View style={styles.durationBlock}>
          <Text style={[styles.duration, { color: colors.mutedForeground }]}>{trip.duration}</Text>
          <View style={styles.line}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <View style={[styles.lineBar, { backgroundColor: colors.border }]} />
            <View style={[styles.dotDest, { borderColor: colors.destructive }]} />
          </View>
        </View>

        <View style={[styles.timeBlock, { alignItems: "flex-end" }]}>
          <Text style={[styles.time, { color: colors.foreground }]}>{trip.arrivalTime}</Text>
          <Text style={[styles.city, { color: colors.mutedForeground }]}>{trip.to}</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color="#f59e0b" />
            <Text style={[styles.rating, { color: colors.foreground }]}>{trip.rating}</Text>
          </View>
          {seats > 0 && seats <= 3 && (
            <View style={[styles.urgencyChip, { backgroundColor: "#fef3c7" }]}>
              <Text style={{ color: "#92400e", fontSize: 10, fontWeight: "700" }}>Only {seats} left!</Text>
            </View>
          )}
        </View>

        <View style={styles.priceBlock}>
          <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>from</Text>
          <Text style={[styles.price, { color: colors.primary }]}>EGP {trip.price}</Text>
        </View>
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
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  seatBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  seatText: { fontSize: 12, fontWeight: "800" },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  timeBlock: { gap: 4 },
  time: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  city: { fontSize: 12, fontWeight: "600" },
  durationBlock: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 12 },
  duration: { fontSize: 11, fontWeight: "600" },
  line: { flexDirection: "row", alignItems: "center", width: "100%" },
  dot: { width: 6, height: 6, borderRadius: 3 },
  lineBar: { flex: 1, height: 1.5 },
  dotDest: { width: 6, height: 6, borderRadius: 3, borderWidth: 2 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  rating: { fontSize: 12, fontWeight: "700" },
  urgencyChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  priceBlock: { alignItems: "flex-end" },
  priceLabel: { fontSize: 10, fontWeight: "600" },
  price: { fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
});
