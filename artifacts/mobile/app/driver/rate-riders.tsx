import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";
import { api, type ApiBookingRider } from "@/lib/api";

export default function RateRidersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { driver, activeTrip, endTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [bookings, setBookings] = useState<ApiBookingRider[]>([]);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const dbTripId = tripId ? parseInt(tripId) : (activeTrip?.dbId ?? null);

  useEffect(() => {
    if (!dbTripId) { setLoading(false); return; }
    api.trips.getById(dbTripId)
      .then((data) => setBookings(data.bookings ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [dbTripId]);

  const handleSkip = async () => {
    await endTrip();
    router.replace("/driver");
  };

  const handleSubmit = async () => {
    if (!driver?.dbId || !dbTripId) {
      await endTrip();
      router.replace("/driver");
      return;
    }
    setSubmitting(true);
    try {
      const driverUserId = parseInt(driver.id);
      await Promise.allSettled(
        bookings.map(async (b) => {
          const score = ratings[b.id];
          if (!score) return;
          await api.ratings.submit({
            raterId: driverUserId,
            rateeId: b.riderId,
            tripId: dbTripId,
            bookingId: b.id,
            score,
            raterRole: "driver",
          });
        })
      );
    } catch {}
    await endTrip();
    router.replace("/driver");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[styles.arrivedBadge, { backgroundColor: "#dcfce7" }]}>
          <Feather name="map-pin" size={16} color="#16a34a" />
          <Text style={{ color: "#166534", fontSize: 13, fontWeight: "700" }}>Arrived at Destination · تم الوصول</Text>
        </View>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Rate Your Passengers</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Help maintain service quality by rating your riders
        </Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          {bookings.length === 0 ? (
            <View style={styles.empty}>
              <Feather name="users" size={48} color={colors.border} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No passengers to rate</Text>
            </View>
          ) : (
            bookings.map((booking) => (
              <View key={booking.id} style={[styles.riderCard, { backgroundColor: colors.card }]}>
                <View style={styles.riderInfo}>
                  <View style={[styles.avatar, { backgroundColor: "#e8f0fe" }]}>
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                      {(booking.riderName ?? "?")[0].toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.riderName, { color: colors.foreground }]}>{booking.riderName ?? "Rider"}</Text>
                    <Text style={[styles.riderSub, { color: colors.mutedForeground }]}>
                      {booking.seats} seat{booking.seats > 1 ? "s" : ""}{booking.seatNumbers ? ` · #${booking.seatNumbers}` : ""}
                    </Text>
                  </View>
                </View>

                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable
                      key={star}
                      onPress={() => setRatings((prev) => ({ ...prev, [booking.id]: star }))}
                      style={styles.starBtn}
                    >
                      <Feather
                        name="star"
                        size={32}
                        color={star <= (ratings[booking.id] ?? 0) ? "#f59e0b" : colors.border}
                      />
                    </Pressable>
                  ))}
                </View>

                {ratings[booking.id] && (
                  <Text style={[styles.ratingLabel, { color: colors.primary }]}>
                    {ratings[booking.id] === 5 ? "Excellent!" : ratings[booking.id] === 4 ? "Very Good" : ratings[booking.id] === 3 ? "Good" : ratings[booking.id] === 2 ? "Fair" : "Poor"}
                  </Text>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}

      <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          onPress={handleSkip}
          style={({ pressed }) => [styles.skipBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.skipText, { color: colors.mutedForeground }]}>Skip & End Trip</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [styles.submitBtn, { backgroundColor: colors.primary, opacity: pressed || submitting ? 0.85 : 1 }]}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit & End Trip</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 20, borderBottomWidth: 1, gap: 10 },
  arrivedBadge: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, marginTop: 12 },
  headerTitle: { fontSize: 26, fontWeight: "800", lineHeight: 32 },
  headerSub: { fontSize: 14, fontWeight: "400" },
  content: { padding: 16, gap: 12 },
  empty: { alignItems: "center", justifyContent: "center", padding: 48, gap: 12 },
  emptyText: { fontSize: 16, fontWeight: "600" },
  riderCard: { borderRadius: 16, padding: 18, gap: 16, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  riderInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18, fontWeight: "800" },
  riderName: { fontSize: 16, fontWeight: "700" },
  riderSub: { fontSize: 13, fontWeight: "400", marginTop: 2 },
  starsRow: { flexDirection: "row", justifyContent: "center", gap: 6 },
  starBtn: { padding: 4 },
  ratingLabel: { textAlign: "center", fontSize: 14, fontWeight: "700" },
  bottomBar: { padding: 16, borderTopWidth: 1, flexDirection: "row", gap: 10 },
  skipBtn: { flex: 1, alignItems: "center", paddingVertical: 16, borderRadius: 14, borderWidth: 1.5 },
  skipText: { fontSize: 14, fontWeight: "600" },
  submitBtn: { flex: 2, alignItems: "center", paddingVertical: 16, borderRadius: 14 },
  submitText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
