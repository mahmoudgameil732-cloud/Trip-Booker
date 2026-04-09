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

export default function BookingDetailsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId, passengers } = useLocalSearchParams<{ tripId: string; passengers: string }>();

  const trip = MOCK_TRIPS.find((t) => t.id === tripId) ?? MOCK_TRIPS[0];
  const numPassengers = parseInt(passengers ?? "1", 10);
  const [count, setCount] = useState(numPassengers);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const totalPrice = trip.price * count;

  const handleContinue = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/seat-selection",
      params: {
        tripId: trip.id,
        passengers: String(count),
      },
    });
  };

  const InfoRow = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: colors.surfaceContainerLow }]}>
        <Feather name={icon as "map-pin"} size={16} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
      </View>
    </View>
  );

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
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Trip Details</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {trip.from} → {trip.to}
          </Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Route Banner */}
        <View style={[styles.routeBanner, { backgroundColor: colors.primary }]}>
          <View style={styles.routeEndpoint}>
            <Text style={styles.routeCity}>{trip.from}</Text>
            <Text style={styles.routeTime}>{trip.departureTime}</Text>
          </View>
          <View style={styles.routeMiddle}>
            <View style={[styles.routeLine, { backgroundColor: "rgba(255,255,255,0.4)" }]} />
            <View style={[styles.routeArrow, { borderColor: "rgba(255,255,255,0.4)" }]}>
              <MaterialIcons name="directions-bus" size={24} color="#fff" />
            </View>
            <View style={[styles.routeLine, { backgroundColor: "rgba(255,255,255,0.4)" }]} />
          </View>
          <View style={styles.routeEndpoint}>
            <Text style={styles.routeCity}>{trip.to}</Text>
            <Text style={styles.routeTime}>{trip.arrivalTime}</Text>
          </View>
        </View>

        {/* Operator Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.operatorRow}>
            <View style={[styles.operatorIcon, { backgroundColor: colors.surfaceContainerLow }]}>
              <MaterialIcons name="directions-bus" size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.operatorName, { color: colors.foreground }]}>{trip.operator}</Text>
              <Text style={[styles.operatorBus, { color: colors.mutedForeground }]}>{trip.busType}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Feather name="star" size={12} color="#f59e0b" />
              <Text style={[styles.ratingText, { color: colors.foreground }]}>{trip.rating}</Text>
            </View>
          </View>
        </View>

        {/* Trip Info */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Journey Info</Text>
          <InfoRow icon="map-pin" label="From" value={`${trip.from} Bus Station`} />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <InfoRow icon="navigation" label="To" value={`${trip.to} Bus Station`} />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <InfoRow icon="clock" label="Duration" value={trip.duration} />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <InfoRow icon="calendar" label="Date" value={trip.date} />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <InfoRow icon="tag" label="Seats Available" value={`${trip.seatsAvailable} seats`} />
        </View>

        {/* Amenities */}
        {trip.amenities.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>Amenities</Text>
            <View style={styles.amenitiesRow}>
              {trip.amenities.map((a) => (
                <View key={a} style={[styles.amenityChip, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name="check" size={12} color={colors.success} />
                  <Text style={[styles.amenityText, { color: colors.foreground }]}>{a}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Passenger Count */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Passengers</Text>
          <View style={styles.passengerRow}>
            <View style={styles.passLeft}>
              <Feather name="users" size={20} color={colors.primary} />
              <Text style={[styles.passText, { color: colors.foreground }]}>
                {count} {count === 1 ? "Passenger" : "Passengers"}
              </Text>
            </View>
            <View style={styles.passControls}>
              <Pressable
                onPress={() => setCount(Math.max(1, count - 1))}
                style={[styles.passBtn, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}
              >
                <Feather name="minus" size={16} color={colors.primary} />
              </Pressable>
              <Text style={[styles.passCount, { color: colors.foreground }]}>{count}</Text>
              <Pressable
                onPress={() => setCount(Math.min(10, count + 1))}
                style={[styles.passBtn, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}
              >
                <Feather name="plus" size={16} color={colors.primary} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Price Summary */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Price Summary</Text>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>
              EGP {trip.price} × {count} passenger{count !== 1 ? "s" : ""}
            </Text>
            <Text style={[styles.priceValue, { color: colors.foreground }]}>EGP {totalPrice}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={[styles.priceLabel, { color: colors.mutedForeground }]}>Service fee</Text>
            <Text style={[styles.priceValue, { color: colors.foreground }]}>EGP 5</Text>
          </View>
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <View style={styles.priceRow}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Estimated Total</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>EGP {totalPrice + 5}</Text>
          </View>
        </View>
      </ScrollView>

      {/* CTA Bar */}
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
          <Text style={[styles.ctaLabel, { color: colors.mutedForeground }]}>Next step</Text>
          <Text style={[styles.ctaNote, { color: colors.foreground }]}>Choose your seats</Text>
        </View>
        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
          testID="continue-to-seats-btn"
        >
          <Feather name="arrow-right" size={18} color="#fff" />
          <Text style={styles.ctaBtnText}>Select Seats</Text>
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
  routeBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderRadius: 20,
    gap: 12,
  },
  routeEndpoint: {
    alignItems: "center",
    gap: 4,
    minWidth: 70,
  },
  routeCity: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },
  routeTime: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontWeight: "600",
  },
  routeMiddle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  routeLine: {
    flex: 1,
    height: 1.5,
  },
  routeArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderRadius: 16,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  operatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  operatorIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  operatorName: {
    fontSize: 16,
    fontWeight: "700",
  },
  operatorBus: {
    fontSize: 13,
    fontWeight: "500",
    marginTop: 2,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#fef3c7",
  },
  ratingText: {
    fontSize: 13,
    fontWeight: "700",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
  },
  sep: {
    height: 1,
    marginVertical: -2,
  },
  amenitiesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  amenityText: {
    fontSize: 13,
    fontWeight: "600",
  },
  passengerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  passLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  passText: {
    fontSize: 15,
    fontWeight: "600",
  },
  passControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  passBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  passCount: {
    fontSize: 18,
    fontWeight: "800",
    minWidth: 24,
    textAlign: "center",
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  priceValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800",
  },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
  },
  ctaLabel: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  ctaNote: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 999,
  },
  ctaBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});
