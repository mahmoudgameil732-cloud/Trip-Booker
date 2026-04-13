import { Feather } from "@expo/vector-icons";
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

import { TripCard } from "@/components/TripCard";
import { Trip } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";
import { api, ApiTrip } from "@/lib/api";

type SortMode = "recommended" | "price" | "time";

function apiTripToTrip(t: ApiTrip): Trip {
  const h = Math.floor((t.durationMinutes ?? 0) / 60);
  const m = (t.durationMinutes ?? 0) % 60;
  const duration = h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;

  return {
    id: String(t.id),
    from: t.fromCity ?? "",
    to: t.toCity ?? "",
    departureTime: t.departureTime,
    arrivalTime: t.arrivalTime ?? "",
    duration,
    price: t.price ?? 0,
    operator: t.vehicleLabel ?? "Muasla",
    busType: t.shiftPeriod === "morning" ? "Morning" : t.shiftPeriod === "evening" ? "Evening" : "Microbus",
    seatsAvailable: t.availableSeats ?? 0,
    amenities: [],
    rating: 4.5,
    date: new Date().toISOString().slice(0, 10),
    vehicleLabel: t.vehicleLabel,
    shiftPeriod: t.shiftPeriod,
    direction: t.direction,
    loadingMinutes: t.loadingMinutes,
    durationMinutes: t.durationMinutes,
  };
}

export default function TripResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { from, to, passengers } = useLocalSearchParams<{
    from: string;
    to: string;
    passengers: string;
  }>();

  const [sortMode, setSortMode] = useState<SortMode>("time");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const fromParam = from ?? "";
  const toParam = to ?? "";

  useEffect(() => {
    setLoading(true);
    setError("");
    api.trips.search(fromParam || undefined, toParam || undefined)
      .then((results: ApiTrip[]) => {
        setTrips(results.map(apiTripToTrip));
      })
      .catch((e: Error) => {
        setError(e.message || "Failed to load trips");
      })
      .finally(() => setLoading(false));
  }, [fromParam, toParam]);

  const sorted = [...trips].sort((a, b) => {
    if (sortMode === "price") return a.price - b.price;
    if (sortMode === "time") return a.departureTime.localeCompare(b.departureTime);
    return b.seatsAvailable - a.seatsAvailable;
  });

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
    { key: "time", label: "Earliest" },
    { key: "price", label: "Price ↑" },
    { key: "recommended", label: "Most Seats" },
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
              {fromParam || "Any"}
            </Text>
            <Feather name="arrow-right" size={14} color={colors.mutedForeground} />
            <Text style={[styles.routeText, { color: colors.primary }]}>
              {toParam || "Any"}
            </Text>
          </View>
          <View style={[styles.filterBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="sliders" size={18} color={colors.primary} />
          </View>
        </View>

        <View style={styles.subRow}>
          <Text style={[styles.resultCount, { color: colors.foreground }]}>
            {loading ? "Searching..." : `${sorted.length} trips found`}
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
                  { color: sortMode === btn.key ? "#fff" : colors.mutedForeground },
                ]}
              >
                {btn.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>
            Finding trips...
          </Text>
        </View>
      ) : error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="wifi-off" size={44} color={colors.destructive} />
          <Text style={{ marginTop: 16, fontWeight: "800", fontSize: 17, color: colors.foreground, textAlign: "center" }}>
            Connection Problem
          </Text>
          <Text style={{ marginTop: 6, color: colors.mutedForeground, fontSize: 14, textAlign: "center", lineHeight: 22 }}>
            Could not reach the server.{"\n"}Please check your connection and try again.
          </Text>
          <Pressable
            onPress={() => {
              setLoading(true); setError("");
              api.trips.search(fromParam || undefined, toParam || undefined)
                .then((r: ApiTrip[]) => setTrips(r.map(apiTripToTrip)))
                .catch((e: Error) => setError(e.message))
                .finally(() => setLoading(false));
            }}
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Retry</Text>
          </Pressable>
        </View>
      ) : sorted.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.surfaceContainerHigh, alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
            <Feather name="map" size={36} color={colors.mutedForeground} />
          </View>
          <Text style={{ fontWeight: "800", fontSize: 18, color: colors.foreground, textAlign: "center" }}>
            No trips available right now
          </Text>
          <Text style={{ fontSize: 15, color: colors.mutedForeground, marginTop: 4, textAlign: "center" }}>
            لا توجد رحلات متاحة حاليًا
          </Text>
          <Text style={{ marginTop: 14, color: colors.mutedForeground, fontSize: 14, textAlign: "center", lineHeight: 22 }}>
            No scheduled trips from {fromParam} to {toParam}.{"\n"}Try another time or check again later.
          </Text>
          <Text style={{ marginTop: 4, color: colors.mutedForeground, fontSize: 13, textAlign: "center" }}>
            جرّب وقتًا آخر أو عد لاحقًا
          </Text>
          <Pressable onPress={() => router.back()} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Change Search / تغيير البحث</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          {sorted.map((trip) => (
            <TripCard key={trip.id} trip={trip} onPress={() => handleSelect(trip)} />
          ))}
        </ScrollView>
      )}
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
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
