import { Feather, MaterialIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Trip } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  trip: Trip;
  onPress: () => void;
}

function AmenityIcon({ name, color }: { name: string; color: string }) {
  if (name === "wifi") return <Feather name="wifi" size={12} color={color} />;
  if (name === "ac") return <MaterialIcons name="ac-unit" size={12} color={color} />;
  if (name === "usb") return <MaterialIcons name="usb" size={12} color={color} />;
  if (name === "meals") return <MaterialIcons name="restaurant" size={12} color={color} />;
  return null;
}

export function TripCard({ trip, onPress }: Props) {
  const colors = useColors();

  const busTypeColor =
    trip.busType === "VIP"
      ? colors.primary
      : trip.busType === "Express"
      ? "#0d47a1"
      : colors.secondary;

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
        <View style={styles.seatRow}>
          <Feather name="users" size={12} color={colors.primary} />
          <Text style={[styles.seatText, { color: colors.primary }]}>
            {trip.seatsAvailable} seats left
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
        <View style={styles.amenities}>
          {trip.amenities.map((a) => (
            <View key={a} style={[styles.amenityChip, { backgroundColor: colors.surfaceContainerLow }]}>
              <AmenityIcon name={a} color={colors.mutedForeground} />
            </View>
          ))}
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color="#f59e0b" />
            <Text style={[styles.rating, { color: colors.foreground }]}>{trip.rating}</Text>
          </View>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  seatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  seatText: {
    fontSize: 12,
    fontWeight: "700",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  timeBlock: {
    gap: 4,
  },
  time: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  city: {
    fontSize: 12,
    fontWeight: "600",
  },
  durationBlock: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
  },
  duration: {
    fontSize: 11,
    fontWeight: "600",
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  lineBar: {
    flex: 1,
    height: 1.5,
  },
  dotDest: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 2,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  amenities: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  amenityChip: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginLeft: 4,
  },
  rating: {
    fontSize: 12,
    fontWeight: "700",
  },
  priceBlock: {
    alignItems: "flex-end",
  },
  priceLabel: {
    fontSize: 10,
    fontWeight: "600",
  },
  price: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
});
