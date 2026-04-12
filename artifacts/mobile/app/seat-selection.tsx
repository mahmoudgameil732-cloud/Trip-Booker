import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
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

import { useColors } from "@/hooks/useColors";
import { api, type ApiTrip } from "@/lib/api";

interface SeatData {
  num: number;
  taken: boolean;
}

interface SeatButtonProps {
  seat: SeatData;
  selected: boolean;
  onPress: () => void;
  primaryColor: string;
  borderColor: string;
  availableBg: string;
  takenBg: string;
  foreground: string;
  mutedForeground: string;
}

function SeatButton({
  seat,
  selected,
  onPress,
  primaryColor,
  borderColor,
  availableBg,
  takenBg,
  foreground,
  mutedForeground,
}: SeatButtonProps) {
  return (
    <Pressable
      onPress={seat.taken ? undefined : onPress}
      disabled={seat.taken}
      style={[
        styles.seat,
        {
          backgroundColor: seat.taken ? takenBg : selected ? primaryColor : availableBg,
          borderColor: seat.taken ? borderColor : selected ? primaryColor : borderColor,
        },
      ]}
    >
      <Text
        style={[
          styles.seatLabel,
          {
            color: seat.taken ? mutedForeground : selected ? "#fff" : foreground,
          },
        ]}
      >
        {seat.num}
      </Text>
    </Pressable>
  );
}

export default function SeatSelectionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId, passengers } = useLocalSearchParams<{
    tripId: string;
    passengers: string;
  }>();

  const numPassengers = parseInt(passengers ?? "1", 10);
  const [trip, setTrip] = useState<(ApiTrip & { takenSeatNums?: number[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    if (!tripId) { setLoading(false); return; }
    api.trips.getById(parseInt(tripId, 10))
      .then((t) => setTrip(t as ApiTrip & { takenSeatNums?: number[] }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [tripId]);

  const totalSeats = trip?.totalSeats ?? 14;
  const takenNums = new Set<number>(trip?.takenSeatNums ?? []);

  const seats: SeatData[] = Array.from({ length: totalSeats }, (_, i) => ({
    num: i + 1,
    taken: takenNums.has(i + 1),
  }));

  const canProceed = selectedSeats.length === numPassengers;

  const toggleSeat = (num: number) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedSeats((prev) => {
      if (prev.includes(num)) return prev.filter((s) => s !== num);
      if (prev.length < numPassengers) return [...prev, num];
      return prev;
    });
  };

  const handleConfirm = () => {
    if (!canProceed) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/payment",
      params: {
        tripId,
        seats: selectedSeats.join(","),
        passengers: String(numPassengers),
      },
    });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading seat map…</Text>
      </View>
    );
  }

  const price = trip?.price ?? 0;
  const seatRows: SeatData[][] = [];
  for (let i = 0; i < seats.length; i += 2) {
    seatRows.push(seats.slice(i, i + 2));
  }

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
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Select Seats
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {trip?.fromCity ?? "—"} → {trip?.toCity ?? "—"} · {trip?.departureTime ?? ""}
          </Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress */}
        <View style={[styles.progressCard, { backgroundColor: colors.card }]}>
          <View style={styles.progressInfo}>
            <Text style={[styles.progressTitle, { color: colors.foreground }]}>
              {selectedSeats.length} of {numPassengers} seats selected
            </Text>
            <Text style={[styles.progressSub, { color: colors.mutedForeground }]}>
              {canProceed
                ? `Seats: ${selectedSeats.sort((a, b) => a - b).join(", ")}`
                : `Select ${numPassengers - selectedSeats.length} more seat${numPassengers - selectedSeats.length !== 1 ? "s" : ""}`}
            </Text>
          </View>
          <View
            style={[styles.progressBar, { backgroundColor: colors.border }]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.primary,
                  width: `${(selectedSeats.length / numPassengers) * 100}%`,
                },
              ]}
            />
          </View>
        </View>

        {/* Legend */}
        <View style={[styles.legendRow]}>
          {[
            { bg: colors.surfaceContainerLow, border: colors.border, label: "Available" },
            { bg: colors.primary, border: colors.primary, label: "Selected" },
            { bg: colors.border, border: colors.border, label: "Taken" },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: item.bg, borderColor: item.border },
                ]}
              />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Bus layout */}
        <View style={[styles.busCard, { backgroundColor: colors.card }]}>
          {/* Bus front */}
          <View style={[styles.busFront, { borderColor: colors.border }]}>
            <Feather name="navigation" size={20} color={colors.primary} />
            <Text style={[styles.busFrontText, { color: colors.mutedForeground }]}>Front · Driver</Text>
          </View>

          {/* Seat grid — 2 columns with aisle gap */}
          <View style={styles.seatsWrapper}>
            {seatRows.map((row, rowIdx) => (
              <View key={rowIdx} style={styles.seatRow}>
                <Text style={[styles.rowNum, { color: colors.mutedForeground }]}>{rowIdx + 1}</Text>
                {row.map((seat, colIdx) => (
                  <React.Fragment key={seat.num}>
                    <SeatButton
                      seat={seat}
                      selected={selectedSeats.includes(seat.num)}
                      onPress={() => toggleSeat(seat.num)}
                      primaryColor={colors.primary}
                      borderColor={colors.border}
                      availableBg={colors.surfaceContainerLow}
                      takenBg={colors.border}
                      foreground={colors.foreground}
                      mutedForeground={colors.mutedForeground}
                    />
                    {colIdx === 0 && <View style={{ width: 24 }} />}
                  </React.Fragment>
                ))}
              </View>
            ))}
          </View>

          <View style={[styles.busBack, { borderColor: colors.border }]}>
            <Text style={[styles.busFrontText, { color: colors.mutedForeground }]}>{totalSeats} Seats Total</Text>
          </View>
        </View>

        {/* Price breakdown */}
        <View style={[styles.priceCard, { backgroundColor: colors.card }]}>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>
              {numPassengers} × EGP {price}
            </Text>
            <Text style={[styles.priceValue, { color: colors.foreground }]}>
              EGP {price * numPassengers}
            </Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>
              Service fee
            </Text>
            <Text style={[styles.priceValue, { color: colors.foreground }]}>EGP 5</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.priceRow}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>
              EGP {price * numPassengers + 5}
            </Text>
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
        <Pressable
          onPress={handleConfirm}
          disabled={!canProceed}
          style={({ pressed }) => [
            styles.confirmBtn,
            { backgroundColor: colors.primary },
            !canProceed && { opacity: 0.4 },
            pressed && { opacity: 0.8 },
          ]}
          testID="confirm-seats-btn"
        >
          <Feather name="arrow-right" size={18} color="#fff" />
          <Text style={styles.confirmBtnText}>
            {canProceed
              ? "Proceed to Payment"
              : `Select ${numPassengers - selectedSeats.length} more`}
          </Text>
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
  headerCenter: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  headerSub: {
    fontSize: 12,
    fontWeight: "500",
  },
  content: {
    padding: 16,
    gap: 12,
  },
  progressCard: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  progressInfo: { gap: 2 },
  progressTitle: { fontSize: 15, fontWeight: "700" },
  progressSub: { fontSize: 13, fontWeight: "500" },
  progressBar: { height: 6, borderRadius: 3 },
  progressFill: { height: "100%", borderRadius: 3 },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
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
  busCard: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  busFront: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    borderStyle: "dashed",
  },
  busBack: {
    alignItems: "center",
    paddingVertical: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    borderStyle: "dashed",
  },
  busFrontText: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  seatsWrapper: { gap: 8 },
  seatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "center",
  },
  rowNum: {
    width: 20,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  seat: {
    width: 52,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  seatLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  priceCard: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceLabel: { fontSize: 14, fontWeight: "500" },
  priceValue: { fontSize: 14, fontWeight: "700" },
  divider: { height: 1 },
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 20, fontWeight: "800" },
  bottomBar: {
    padding: 16,
    borderTopWidth: 1,
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 999,
  },
  confirmBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
