import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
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

import { BookingCard } from "@/components/BookingCard";
import { useBookings } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";

const TABS = ["active", "upcoming", "completed", "cancelled"] as const;
type TabType = typeof TABS[number];

const TAB_LABELS: Record<TabType, string> = {
  active: "Active",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
};

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 0;

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings } = useBookings();
  const [activeTab, setActiveTab] = useState<TabType>("active");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = TAB_BAR_HEIGHT + (Platform.OS === "web" ? 0 : insets.bottom || 34);

  const filtered = bookings.filter((b) => b.status === activeTab);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.primary }]}>My Bookings</Text>

        {/* Filter Tabs */}
        <View style={[styles.tabRow, { backgroundColor: colors.surfaceContainerLow }]}>
          {TABS.map((t) => (
            <Pressable
              key={t}
              onPress={() => setActiveTab(t)}
              style={[
                styles.tabBtn,
                activeTab === t && {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === t ? "#fff" : colors.mutedForeground },
                ]}
              >
                {TAB_LABELS[t]}
              </Text>
              {bookings.filter((b) => b.status === t).length > 0 && (
                <View
                  style={[
                    styles.tabBadge,
                    {
                      backgroundColor:
                        activeTab === t ? "rgba(255,255,255,0.3)" : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabBadgeText,
                      { color: activeTab === t ? "#fff" : colors.mutedForeground },
                    ]}
                  >
                    {bookings.filter((b) => b.status === t).length}
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="inbox" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No {TAB_LABELS[activeTab]} Bookings</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {activeTab === "active" || activeTab === "upcoming"
              ? "Search for trips and book your next journey."
              : `Your ${TAB_LABELS[activeTab].toLowerCase()} bookings will appear here.`}
          </Text>
          {(activeTab === "active" || activeTab === "upcoming") && (
            <Pressable
              onPress={() => router.push("/")}
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.emptyBtnText}>Search Trips</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          {filtered.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onPress={() =>
                router.push({
                  pathname: "/booking-detail",
                  params: { id: booking.id },
                })
              }
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: 8,
  },
  tabRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  tabBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  list: {
    padding: 16,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  emptyBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
