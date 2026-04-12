import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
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

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { api, type ApiBooking } from "@/lib/api";

type TabType = "upcoming" | "active" | "arrived" | "completed" | "cancelled";

const TABS: TabType[] = ["upcoming", "active", "arrived", "completed", "cancelled"];
const TAB_LABELS: Record<TabType, string> = {
  upcoming: "Upcoming",
  active: "Active",
  arrived: "Arrived",
  completed: "Done",
  cancelled: "Cancelled",
};

function getBookingCategory(b: ApiBooking): TabType {
  if (b.status === "cancelled") return "cancelled";
  if (b.tripStatus === "completed") return "completed";
  if (b.tripStatus === "arrived") return "arrived";
  if (b.tripStatus === "active") return "active";
  return "upcoming";
}

const STATUS_COLORS: Record<TabType, string> = {
  upcoming: "#003178",
  active: "#0d47a1",
  arrived: "#16a34a",
  completed: "#64748b",
  cancelled: "#dc2626",
};

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 0;

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("upcoming");
  const [bookings, setBookings] = useState<ApiBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = TAB_BAR_HEIGHT + (Platform.OS === "web" ? 0 : insets.bottom || 34);

  const fetchBookings = useCallback(() => {
    if (!user?.id) { setLoading(false); return; }
    setLoading(true);
    api.bookings.getMy(user.id)
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  useFocusEffect(fetchBookings);

  const categorized: Record<TabType, ApiBooking[]> = {
    upcoming: [],
    active: [],
    arrived: [],
    completed: [],
    cancelled: [],
  };
  for (const b of bookings) {
    categorized[getBookingCategory(b)].push(b);
  }
  const filtered = categorized[activeTab];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.primary }]}>My Bookings</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll} contentContainerStyle={styles.tabRow}>
          {TABS.map((t) => {
            const count = categorized[t].length;
            const isActive = activeTab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setActiveTab(t)}
                style={[
                  styles.tabBtn,
                  { backgroundColor: isActive ? colors.primary : colors.surfaceContainerLow },
                ]}
              >
                <Text style={[styles.tabLabel, { color: isActive ? "#fff" : colors.mutedForeground }]}>
                  {TAB_LABELS[t]}
                </Text>
                {count > 0 && (
                  <View style={[styles.tabBadge, { backgroundColor: isActive ? "rgba(255,255,255,0.25)" : colors.border }]}>
                    <Text style={[styles.tabBadgeText, { color: isActive ? "#fff" : colors.mutedForeground }]}>{count}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="inbox" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No {TAB_LABELS[activeTab]} Bookings</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {activeTab === "upcoming" ? "Search for trips and book your next journey." : `Your ${TAB_LABELS[activeTab].toLowerCase()} bookings will appear here.`}
          </Text>
          {activeTab === "upcoming" && (
            <Pressable onPress={() => router.push("/")} style={[styles.emptyBtn, { backgroundColor: colors.primary }]}>
              <Text style={styles.emptyBtnText}>Search Trips</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          {filtered.map((booking) => {
            const category = getBookingCategory(booking);
            const statusColor = STATUS_COLORS[category];
            return (
              <Pressable
                key={booking.id}
                onPress={() =>
                  router.push({
                    pathname: "/booking-detail",
                    params: {
                      id: String(booking.id),
                      tripId: String(booking.tripId),
                      tripStatus: booking.tripStatus,
                      driverId: String(booking.driverId ?? ""),
                    },
                  })
                }
                style={({ pressed }) => [
                  styles.bookingCard,
                  { backgroundColor: colors.card, opacity: pressed ? 0.95 : 1 },
                ]}
              >
                <View style={styles.bookingCardTop}>
                  <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                  <Text style={[styles.bookingRoute, { color: colors.foreground }]}>
                    {booking.fromCity} → {booking.toCity}
                  </Text>
                  <View style={[styles.statusChip, { backgroundColor: statusColor + "20" }]}>
                    <Text style={[styles.statusChipText, { color: statusColor }]}>
                      {category === "arrived" ? "Arrived · Rate Now" : TAB_LABELS[category]}
                    </Text>
                  </View>
                </View>

                <View style={styles.bookingMeta}>
                  <View style={styles.metaItem}>
                    <Feather name="clock" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{booking.departureTime}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="users" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{booking.seats} seat{booking.seats > 1 ? "s" : ""}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="dollar-sign" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>EGP {booking.totalPrice}</Text>
                  </View>
                </View>

                {category === "arrived" && (
                  <View style={[styles.rateNowBanner, { backgroundColor: "#dcfce7" }]}>
                    <Feather name="star" size={14} color="#16a34a" />
                    <Text style={{ color: "#166534", fontSize: 13, fontWeight: "700" }}>
                      Tap to rate your driver!
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, gap: 14 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5, marginTop: 8 },
  tabScroll: { marginHorizontal: -4 },
  tabRow: { flexDirection: "row", gap: 8, paddingHorizontal: 4 },
  tabBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    gap: 6,
  },
  tabLabel: { fontSize: 13, fontWeight: "700" },
  tabBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  tabBadgeText: { fontSize: 10, fontWeight: "700" },
  list: { padding: 16, gap: 12 },
  bookingCard: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bookingCardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  statusDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  bookingRoute: { flex: 1, fontSize: 15, fontWeight: "700" },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusChipText: { fontSize: 11, fontWeight: "700" },
  bookingMeta: { flexDirection: "row", gap: 16 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, fontWeight: "500" },
  rateNowBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 10 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyTitle: { fontSize: 20, fontWeight: "700" },
  emptyText: { fontSize: 14, fontWeight: "500", textAlign: "center" },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999 },
  emptyBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
