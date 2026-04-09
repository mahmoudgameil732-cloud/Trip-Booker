import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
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
import { MOCK_TRIPS } from "@/data/mockTrips";
import { Trip } from "@/context/BookingContext";

const SEAT_ROWS = 5;
const SEATS_PER_ROW = 4;

function generateSeats(): { id: string; row: number; col: number; taken: boolean }[] {
  const taken = ["A1", "A3", "B2", "C4", "D1", "E3"];
  const seats = [];
  const cols = ["A", "B", "C", "D"];
  for (let row = 1; row <= SEAT_ROWS; row++) {
    for (let i = 0; i < cols.length; i++) {
      const id = `${cols[i]}${row}`;
      seats.push({ id, row, col: i, taken: taken.includes(id) });
    }
  }
  return seats;
}

function SeatItem({
  seat,
  selected,
  onPress,
  colors,
}: {
  seat: ReturnType<typeof generateSeats>[0];
  selected: boolean;
  onPress: () => void;
  colors: any;
}) {
  return (
    <Pressable
      onPress={seat.taken ? undefined : onPress}
      style={[
        styles.seat,
        {
          backgroundColor: seat.taken
            ? colors.border
            : selected
            ? colors.primary
            : colors.surfaceContainerLow,
          borderColor: seat.taken
            ? colors.border
            : selected
            ? colors.primary
            : colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.seatLabel,
          {
            color: seat.taken
              ? colors.mutedForeground
              : selected
              ? "#fff"
              : colors.foreground,
          },
        ]}
      >
        {seat.id}
      </Text>
    </Pressable>
  );
}

export default function BookingDetailsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId, passengers } = useLocalSearchParams<{ tripId: string; passengers: string }>();

  const trip: Trip = MOCK_TRIPS.find((t) => t.id === tripId) ?? MOCK_TRIPS[0];
  const numPassengers = parseInt(passengers ?? "1", 10);

  const seats = generateSeats();
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [activeSection, setActiveSection] = useState<"details" | "seats">("details");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const toggleSeat = (id: string) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (selectedSeats.includes(id)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== id));
    } else if (selectedSeats.length < numPassengers) {
      setSelectedSeats([...selectedSeats, id]);
    }
  };

  const canProceed = selectedSeats.length === numPassengers;

  const handleProceed = () => {
    if (!canProceed) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/payment",
      params: {
        tripId: trip.id,
        seats: selectedSeats.join(","),
        passengers: String(numPassengers),
      },
    });
  };

  const cols = ["A", "B", "C", "D"];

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Trip Details</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]}
      >
        {/* Trip Info Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.badge, { backgroundColor: colors.secondaryContainer }]}>
            <Text style={[styles.badgeText, { color: colors.secondaryContainerForeground }]}>
              {trip.busType} · {trip.operator}
            </Text>
          </View>

          <View style={styles.timeRow}>
            <View>
              <Text style={[styles.bigTime, { color: colors.foreground }]}>{trip.departureTime}</Text>
              <Text style={[styles.city, { color: colors.mutedForeground }]}>{trip.from}</Text>
            </View>
            <View style={styles.durationCenter}>
              <Text style={[styles.duration, { color: colors.mutedForeground }]}>{trip.duration}</Text>
              <Feather name="arrow-right" size={22} color={colors.primary} />
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.bigTime, { color: colors.foreground }]}>{trip.arrivalTime}</Text>
              <Text style={[styles.city, { color: colors.mutedForeground }]}>{trip.to}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.detailGrid}>
            <View style={styles.detailItem}>
              <Feather name="calendar" size={16} color={colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Date</Text>
                <Text style={[styles.detailValue, { color: colors.foreground }]}>{trip.date}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Feather name="users" size={16} color={colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Passengers</Text>
                <Text style={[styles.detailValue, { color: colors.foreground }]}>{numPassengers}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Feather name="star" size={16} color={colors.warning} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Rating</Text>
                <Text style={[styles.detailValue, { color: colors.foreground }]}>{trip.rating}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Feather name="tag" size={16} color={colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>Price/seat</Text>
                <Text style={[styles.detailValue, { color: colors.primary }]}>EGP {trip.price}</Text>
              </View>
            </View>
          </View>

          {/* Amenities */}
          <View style={styles.amenitiesRow}>
            {trip.amenities.map((a) => (
              <View key={a} style={[styles.amenityPill, { backgroundColor: colors.surfaceContainerLow }]}>
                <Text style={[styles.amenityText, { color: colors.mutedForeground }]}>
                  {a === "wifi" ? "Wi-Fi" : a === "ac" ? "A/C" : a === "usb" ? "USB" : "Meals"}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Seat Selection */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Select Seats
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Choose {numPassengers} {numPassengers === 1 ? "seat" : "seats"} · {selectedSeats.length}/{numPassengers} selected
          </Text>

          {/* Legend */}
          <View style={styles.legend}>
            {[
              { color: colors.surfaceContainerLow, label: "Available", border: colors.border },
              { color: colors.primary, label: "Selected", border: colors.primary },
              { color: colors.border, label: "Taken", border: colors.border },
            ].map((item) => (
              <View key={item.label} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: item.color, borderColor: item.border }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{item.label}</Text>
              </View>
            ))}
          </View>

          {/* Seats Grid */}
          <View style={styles.busOutline}>
            {/* Column labels */}
            <View style={styles.colLabels}>
              {cols.map((c) => (
                <Text key={c} style={[styles.colLabel, { color: colors.mutedForeground }]}>{c}</Text>
              ))}
            </View>

            {Array.from({ length: SEAT_ROWS }, (_, row) => (
              <View key={row} style={styles.seatRow}>
                {cols.map((col, colIdx) => {
                  const seatId = `${col}${row + 1}`;
                  const seat = seats.find((s) => s.id === seatId)!;
                  return (
                    <React.Fragment key={seatId}>
                      <SeatItem
                        seat={seat}
                        selected={selectedSeats.includes(seatId)}
                        onPress={() => toggleSeat(seatId)}
                        colors={colors}
                      />
                      {colIdx === 1 && <View style={{ width: 16 }} />}
                    </React.Fragment>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <View>
          <Text style={[styles.totalLabel, { color: colors.mutedForeground }]}>Total</Text>
          <Text style={[styles.totalPrice, { color: colors.primary }]}>
            EGP {trip.price * numPassengers}
          </Text>
        </View>
        <Pressable
          onPress={handleProceed}
          disabled={!canProceed}
          style={({ pressed }) => [
            styles.proceedBtn,
            { backgroundColor: colors.primary },
            !canProceed && { opacity: 0.4 },
            pressed && { opacity: 0.8 },
          ]}
          testID="proceed-payment-btn"
        >
          <Text style={styles.proceedBtnText}>
            {canProceed ? "Proceed to Payment" : `Select ${numPassengers - selectedSeats.length} more seat${numPassengers - selectedSeats.length !== 1 ? "s" : ""}`}
          </Text>
          <Feather name="arrow-right" size={18} color="#fff" />
        </Pressable>
      </View>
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
  content: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  badge: {
    alignSelf: "flex-start",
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
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bigTime: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  city: {
    fontSize: 13,
    fontWeight: "600",
  },
  durationCenter: {
    alignItems: "center",
    gap: 6,
  },
  duration: {
    fontSize: 12,
    fontWeight: "600",
  },
  divider: { height: 1 },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "45%",
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  amenitiesRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  amenityPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  amenityText: {
    fontSize: 12,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  sectionSub: {
    fontSize: 13,
    fontWeight: "500",
  },
  legend: {
    flexDirection: "row",
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 14,
    height: 14,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: "600",
  },
  busOutline: {
    alignItems: "center",
    gap: 6,
  },
  colLabels: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 4,
  },
  colLabel: {
    width: 48,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "700",
  },
  seatRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  seat: {
    width: 48,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  seatLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 2,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: "800",
  },
  proceedBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 999,
  },
  proceedBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
});
