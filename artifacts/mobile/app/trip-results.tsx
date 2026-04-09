import { Feather } from "@expo/vector-icons";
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

import { TripCard } from "@/components/TripCard";
import { Trip } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";
import { MOCK_TRIPS } from "@/data/mockTrips";

type SortMode = "recommended" | "price" | "time";

export default function TripResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { from, to, passengers } = useLocalSearchParams<{
    from: string;
    to: string;
    passengers: string;
  }>();

  const [sortMode, setSortMode] = useState<SortMode>("recommended");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const fromParam = from ?? "Cairo";
  const toParam = to ?? "Alexandria";

  const trips = MOCK_TRIPS.filter(
    (t) =>
      t.from.toLowerCase() === fromParam.toLowerCase() &&
      t.to.toLowerCase() === toParam.toLowerCase()
  );

  const sorted = [...trips].sort((a, b) => {
    if (sortMode === "price") return a.price - b.price;
    if (sortMode === "time") return a.departureTime.localeCompare(b.departureTime);
    return b.rating - a.rating;
  });

  const allTrips = trips.length === 0 ? MOCK_TRIPS.slice(0, 4) : sorted;

  const handleSelect = (trip: Trip) => {
    router.push({
      pathname: "/booking-details",
      params: {
        tripId: trip.id,
        passengers: passengers ?? "1",
      },
    });
  };

  const SORT_BUTTONS: { key: SortMode; label: string }[] = [
    { key: "recommended", label: "Recommended" },
    { key: "price", label: "Price ↑" },
    { key: "time", label: "Earliest" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            backgroundColor: "rgba(255,255,255,0.95)",
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>
          <View style={styles.routeTitle}>
            <Text style={[styles.routeText, { color: colors.primary }]}>
              {fromParam}
            </Text>
            <Feather name="arrow-right" size={14} color={colors.mutedForeground} />
            <Text style={[styles.routeText, { color: colors.primary }]}>
              {toParam}
            </Text>
          </View>
          <Pressable style={[styles.filterBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="sliders" size={18} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.subRow}>
          <Text style={[styles.resultCount, { color: colors.foreground }]}>
            {allTrips.length} trips found
          </Text>
          <Text style={[styles.dateText, { color: colors.mutedForeground }]}>Today</Text>
        </View>

        {/* Sort Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortScroll}>
          {SORT_BUTTONS.map((btn) => (
            <Pressable
              key={btn.key}
              onPress={() => setSortMode(btn.key)}
              style={[
                styles.sortChip,
                {
                  backgroundColor:
                    sortMode === btn.key ? colors.primary : colors.surfaceContainerHigh,
                },
              ]}
            >
              <Text
                style={[
                  styles.sortLabel,
                  { color: sortMode === btn.key ? "#fff" : colors.onSurfaceVariant },
                ]}
              >
                {btn.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {allTrips.map((trip) => (
          <TripCard key={trip.id} trip={trip} onPress={() => handleSelect(trip)} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  routeTitle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  routeText: {
    fontSize: 16,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  subRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultCount: {
    fontSize: 18,
    fontWeight: "800",
  },
  dateText: {
    fontSize: 13,
    fontWeight: "500",
  },
  sortScroll: {
    marginHorizontal: -4,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginHorizontal: 4,
  },
  sortLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  list: {
    padding: 16,
  },
});
